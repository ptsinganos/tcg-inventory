import { ChatOpenAI } from "@langchain/openai";
import { StateGraph, START, END } from "@langchain/langgraph";
import { Annotation } from "@langchain/langgraph";
import { BaseMessage, HumanMessage, AIMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import { ToolService, tools } from "./ToolService.js";
import { AiParser } from "../utils/AiParser.js";
import { CONFIG } from "../config.js";

// Ensure LangChain can find the API key if it's set in our custom env var
if (!process.env.OPENAI_API_KEY && CONFIG.VLLM_API_KEY) {
  process.env.OPENAI_API_KEY = CONFIG.VLLM_API_KEY;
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
  /**
   * Configures and returns the LangChain ChatOpenAI model.
   */
  private static getModel() {
    console.error(`[AgentService] Creating model: ${CONFIG.MODEL_NAME} at ${CONFIG.VLLM_API_URL}`);
    return new ChatOpenAI({
      model: CONFIG.MODEL_NAME,
      temperature: 0,
      configuration: {
        baseURL: CONFIG.VLLM_API_URL,
        apiKey: CONFIG.VLLM_API_KEY,
      },
    });
  }

  private static filterMessages(messages: BaseMessage[]): BaseMessage[] {
    return messages.map(msg => {
      // Some models (like Qwen via vLLM) are picky about AIMessages with only tool_calls 
      // especially if we generated the IDs ourselves and they don't match exactly what the model expects.
      if (msg instanceof AIMessage && msg.tool_calls && msg.tool_calls.length > 0) {
        return new AIMessage({ content: msg.content || "I am performing some actions..." });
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
Analyze the user's request and the current conversation.
Your goal is to decide if you have enough information to fulfill the request.
CRITICAL: If the user wants to update or add to a deck, you MUST have the card ID. 
If you don't have the card ID, you MUST search for it first using 'query_cards' or 'run_sql'.

If you have all info, decide which tool(s) to call.
If you need info, call searching tools.

If tools have already been executed and you have the results, and the task is complete, do NOT call more tools. 
Instead, let the responder finalize.

Output your tool calls in XML format:
<function-call>{"name": "tool_name", "arguments": {...}}</function-call>`;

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
    let content = response.content as string;
    let toolCalls: any[] = [];
    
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
      const previousAiMessages = state.messages.filter(m => m instanceof AIMessage) as AIMessage[];
      const isDuplicate = toolCalls.every(tc => 
        previousAiMessages.some(prev => 
          prev.tool_calls?.some(prevTc => 
            prevTc.function.name === tc.function.name && 
            (prevTc.function.arguments === (typeof tc.function.arguments === 'string' ? tc.function.arguments : JSON.stringify(tc.function.arguments)))
          )
        )
      );

      if (isDuplicate) {
        return {
          nextStep: "responder"
        };
      }

      // Ensure the format is exactly what LangChain expects for ChatOpenAI
      const formattedToolCalls = toolCalls.map(tc => ({
        id: tc.id || `call_${Math.random().toString(36).substring(7)}`,
        type: "function",
        function: {
          name: tc.function.name,
          arguments: typeof tc.function.arguments === 'string' 
            ? tc.function.arguments 
            : JSON.stringify(tc.function.arguments)
        }
      }));
      
      return {
        messages: [new AIMessage({ content: content, tool_calls: formattedToolCalls as any })],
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
      const name = tc.function.name;
      const args = typeof tc.function.arguments === 'string' 
        ? JSON.parse(tc.function.arguments)
        : tc.function.arguments;
      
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
Summarize the actions taken and provide a final helpful response to the user.
If a search was performed, use that info to confirm details.`;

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
    // Convert generic messages to LangChain messages
    const langchainMessages: BaseMessage[] = messages.map(m => {
      if (m.role === 'user') return new HumanMessage(m.content);
      if (m.role === 'assistant') return new AIMessage(m.content);
      if (m.role === 'system') return new SystemMessage(m.content);
      if (m.role === 'tool') return new ToolMessage({ content: m.content, tool_call_id: m.tool_call_id });
      return new HumanMessage(m.content);
    });

    const workflow = new StateGraph(AgentState)
      .addNode("planner", (state) => this.planner(state))
      .addNode("executor", (state) => this.executor(state))
      .addNode("responder", (state) => this.responder(state))
      .addEdge(START, "planner")
      .addConditionalEdges("planner", (state) => state.nextStep)
      .addConditionalEdges("executor", (state) => state.nextStep)
      .addEdge("responder", END);

    const app = workflow.compile();
    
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
