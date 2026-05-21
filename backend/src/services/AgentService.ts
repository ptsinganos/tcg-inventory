import { ChatOpenAI } from "@langchain/openai";
import { StateGraph, START, END } from "@langchain/langgraph";
import { Annotation } from "@langchain/langgraph";
import { BaseMessage, HumanMessage, AIMessage, SystemMessage, ToolMessage, ToolCall } from "@langchain/core/messages";
import { ToolService, tools } from "./ToolService.js";
import { AiParser } from "../utils/AiParser.js";
import { CONFIG } from "../config.js";

// Ensure LangChain can find the API key if it's set in our custom env var
if (!process.env.OPENAI_API_KEY && CONFIG.LLM_API_KEY) {
  process.env.OPENAI_API_KEY = CONFIG.LLM_API_KEY;
}

/**
 * State schema for the LangGraph agent.
 */
export const AgentState = Annotation.Root({
  /**
   * The collection of messages in the conversation.
   */
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),
  }),
  /**
   * The next node to transition to.
   */
  nextStep: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "planner",
  }),
  /**
   * Flag indicating if any tool execution resulted in a database mutation.
   */
  mutationOccurred: Annotation<boolean>({
    reducer: (x, y) => x || y,
    default: () => false,
  })
});

export type AgentStateType = typeof AgentState.State;

/**
 * Service providing agentic AI capabilities using LangGraph.
 * Implements a Planner-Executor-Responder pattern.
 */
export class AgentService {
  private static model: ChatOpenAI | null = null;
  private static compiledApp: any = null;

  /**
   * Returns a singleton instance of the ChatOpenAI model.
   */
  private static getModel() {
    if (!this.model) {
      this.model = new ChatOpenAI({
        model: CONFIG.MODEL_NAME,
        temperature: 0,
        configuration: {
          baseURL: CONFIG.LLM_API_URL,
          apiKey: CONFIG.LLM_API_KEY,
        },
      });
    }
    return this.model;
  }

  /**
   * Returns the compiled LangGraph application, initializing it if necessary.
   */
  private static getApp() {
    if (!this.compiledApp) {
      const workflow = new StateGraph(AgentState)
        .addNode("planner", (state) => this.planner(state))
        .addNode("executor", (state) => this.executor(state))
        .addNode("responder", (state) => this.responder(state))
        .addEdge(START, "planner")
        .addConditionalEdges("planner", (state) => state.nextStep)
        .addConditionalEdges("executor", (state) => state.nextStep)
        .addEdge("responder", END);

      this.compiledApp = workflow.compile();
    }
    return this.compiledApp;
  }

  private static filterMessages(messages: BaseMessage[]): BaseMessage[] {
    return messages.map(msg => {
      // Some models (like Qwen via vLLM) are picky about AIMessages with only tool_calls 
      // especially if we generated the IDs ourselves and they don't match exactly what the model expects.
      if (msg instanceof AIMessage && msg.tool_calls && msg.tool_calls.length > 0) {
        // We MUST preserve tool_calls so that ToolMessages can be linked to them in the conversation history.
        // However, we ensure content is not empty as some models require it.
        return new AIMessage({ 
          content: msg.content || "I am performing some actions...",
          tool_calls: msg.tool_calls 
        });
      }
      return msg;
    });
  }

  /**
   * Planner Node: Analyzes user intent and decides whether to call tools or respond directly.
   * Enforced loop detection prevents redundant tool calls.
   */
  private static async planner(state: AgentStateType) {
    const model = this.getModel();
    
    // We want to give the planner a specific prompt to check for missing IDs
    const systemPrompt = `You are a TCG Inventory Planner.
Analyze the user's request and decide which tool(s) to call.

OPERATIONAL RULES:
1. ONLY use the tools provided in the JSON schema below.
2. RESEARCH FIRST: If a user mentions a card or deck by NAME, you MUST search for its ID using 'query_cards' or 'run_sql' before attempting any modification (update, delete, add to deck).
3. NO PLACEHOLDERS: NEVER use placeholders like '{{id}}' or 'card_id'. If you don't have an ID, search for it first.
4. SEQUENTIAL LOGIC: If a task requires information from a tool output (like an ID), ONLY output that search tool call. Wait for the result before issuing the next dependent call.
5. MINIMAL FILTERS: In 'query_cards', ONLY use filters explicitly mentioned by the user. Do NOT use 'type' or 'regulation' unless the user specifically included them in their request. 
   - Example: If the user says "Search for Pikachu", use { "name": "Pikachu" }. Do NOT use { "name": "Pikachu", "regulation": "G" }.
   - Hallucinating filters causes search failures. Only filter by 'name' for name-based searches.
6. MODIFICATIONS: 
   - Use 'update_card' with negative 'change' to remove from inventory.
   - Use 'remove_from_deck' to remove from a deck.
   - All ID-based tools require verified IDs from previous steps.
7. INVENTORY VS DECKS: 'total_owned' in 'cards' is your total physical pool. Adding a card to a deck DOES NOT decrease 'total_owned'. The system calculates sufficiency automatically based on 'total_owned' and deck assignments. Do NOT attempt to manually 'sync' inventory when managing decks.

AVAILABLE TOOLS (JSON Schema):
${JSON.stringify(tools, null, 2)}

FORMATTING:
Output your tool calls in XML format:
<function-call>{"name": "tool_name", "arguments": {...}}</function-call>
Do NOT use markdown code blocks for tool calls. If a task is complete, respond with natural language.`;

    const messages = [
      new SystemMessage(systemPrompt),
      ...this.filterMessages(state.messages)
    ];

    let response;
    try {
      response = await model.invoke(messages);
    } catch (err: any) {
      console.error(`[AgentService] Model invoke error in planner:`, err);
      throw err;
    }
    
    // Parse tool calls from response
    const content = response.content as string;
    console.log("Response content: ", content)
    let toolCalls: ToolCall[] = [];
    
    if (content.includes('<function-call>')) {
      toolCalls = AiParser.parseXmlToolCalls(content);
    } else {
      // Avoid raw JSON parsing if it's just natural language
      if (content.trim().startsWith('{') || content.trim().includes('"name":')) {
        toolCalls = AiParser.parseRawJsonToolCalls(content);
      }
    }

    if (toolCalls.length > 0) {
      // Check for exact duplicate tool calls to prevent infinite loops
      // We only flag a loop if the SAME tool call is issued twice in a row without any intervening tool calls of a different type
      const previousAiMessages = state.messages.filter(m => m instanceof AIMessage) as AIMessage[];
      const lastAiMessage = previousAiMessages[previousAiMessages.length - 1];
      
      const isLoop = lastAiMessage && toolCalls.every(tc => 
        lastAiMessage.tool_calls?.some(prevTc => 
          prevTc.name === tc.name && 
          JSON.stringify(prevTc.args) === JSON.stringify(tc.args)
        )
      );

      if (isLoop) {
        return {
          nextStep: "responder"
        };
      }

      return {
        messages: [new AIMessage({ content: content, tool_calls: toolCalls })],
        nextStep: "executor"
      };
    }

    return {
      messages: [response],
      nextStep: "responder"
    };
  }

  /**
   * Executor Node: Iterates through requested tool calls and executes them via ToolService.
   */
  private static async executor(state: AgentStateType) {
    const lastMessage = state.messages[state.messages.length - 1] as AIMessage;
    const toolCalls = lastMessage.tool_calls;
    
    if (!toolCalls || toolCalls.length === 0) {
      return { nextStep: "responder" };
    }

    const toolOutputs: ToolMessage[] = [];
    let mutationOccurred = false;

    for (const tc of toolCalls) {
      const name = tc.name;
      const args = tc.args;
      
      // Safety check: if any argument looks like a placeholder, abort this call
      const hasPlaceholder = Object.values(args).some(val => 
        typeof val === 'string' && (val.includes('{{') || /^[a-z_]+_id$/i.test(val))
      );

      if (hasPlaceholder) {
        toolOutputs.push(new ToolMessage({
          tool_call_id: tc.id!,
          content: JSON.stringify({ error: `Tool call aborted: placeholder detected in arguments. Please search for the correct ID first.` }),
        }));
        continue;
      }

      try {
        const result = await ToolService.executeTool(name, args);
        if (['create_deck', 'add_to_deck', 'remove_from_deck', 'delete_deck', 'create_card', 'update_card'].includes(name)) {
          mutationOccurred = true;
        }
        toolOutputs.push(new ToolMessage({
          tool_call_id: tc.id!,
          content: JSON.stringify(result),
        }));
      } catch (error: any) {
        toolOutputs.push(new ToolMessage({
          tool_call_id: tc.id!,
          content: JSON.stringify({ error: error.message }),
        }));
      }
    }

    // After execution, go back to planner to see if more steps are needed
    return {
      messages: toolOutputs,
      nextStep: "planner",
      mutationOccurred
    };
  }

  /**
   * Responder Node: Generates the final natural language response to the user.
   */
  private static async responder(state: AgentStateType) {
    const model = this.getModel();
    const systemPrompt = `You are a TCG Inventory Assistant. 
Provide a final helpful response to the user based on the actions taken.

IMPORTANT:
1. If a search was performed (e.g., query_cards, run_sql), you MUST display the results clearly (e.g., a list of cards with their details). Do NOT just say "I found them".
2. If an update or creation was performed, confirm the specific details.
3. Be concise but complete.`;

    const messages = [
      new SystemMessage(systemPrompt),
      ...this.filterMessages(state.messages)
    ];

    const response = await model.invoke(messages);
    return {
      messages: [response],
      nextStep: END
    };
  }

  /**
   * Main entry point for starting a chat session with the agent.
   * Runs the LangGraph workflow.
   */
  static async chat(messages: any[]) {
    console.error(`[AgentService] Starting chat session with model: ${CONFIG.MODEL_NAME}`);
    // Convert generic messages to LangChain messages
    const langchainMessages: BaseMessage[] = messages.map(m => {
      if (m.role === 'user') return new HumanMessage(m.content);
      if (m.role === 'assistant') return new AIMessage(m.content);
      if (m.role === 'system') return new SystemMessage(m.content);
      if (m.role === 'tool') return new ToolMessage({ content: m.content, tool_call_id: m.tool_call_id });
      return new HumanMessage(m.content);
    });

    const app = this.getApp();
    
    try {
      const result = await app.invoke({
        messages: langchainMessages,
      });

      const lastMessage = result.messages[result.messages.length - 1];
      return {
        role: 'assistant',
        content: lastMessage.content,
        mutationOccurred: result.mutationOccurred
      };
    } catch (error: any) {
      console.error(`[AgentService] Graph execution error:`, error);
      throw error;
    }
  }
}
