import OpenAI from 'openai';
import { tools, ToolService } from './ToolService.js';
import { AiParser } from '../utils/AiParser.js';

export class AiService {
  private static getClient() {
    return new OpenAI({
      baseURL: process.env.VLLM_API_URL || 'http://localhost:8000/v1',
      apiKey: process.env.VLLM_API_KEY || 'no-key',
    });
  }

  private static getSystemPrompt() {
    return `You are a TCG Inventory Assistant. You help users manage their Pokémon TCG card inventory and decks.
Available Card Types: supporter, item, stadium, energy, tool.
Regulation Marks: G, F, H, etc.

Game Rules to Enforce:
1. Max 4 copies of any card with the same name (excluding basic energies).
2. A legal deck must have exactly 60 cards.
3. Card Equality: We do not distinguish between different sets or rarities of the same card name.

Database Schema:
- cards (id, name, regulation, available, inDeck, type)
- decks (id, name, description, created_at, updated_at)
- deck_cards (deck_id, card_id, quantity)
- transaction_logs (id, card_id, change, reason, timestamp)

Guidelines:
1. Use 'query_cards' for basic card searches.
2. Use 'run_sql' for complex read queries (e.g., counting, joining). ONLY SELECT queries are allowed.
3. Use deck-related tools for managing decks.
4. Use 'create_card' and 'update_card' to manage the inventory itself.
5. All actions that modify data (deck or inventory) are automatically logged for transparency.

Tool Call Format:
CRITICAL: To use a tool, you MUST output the call in XML format like this:
<function-call>{"name": "tool_name", "arguments": {"arg1": "val1"}}</function-call>
Do NOT output raw JSON or code blocks without the <function-call> tags.
If you need to perform multiple actions, output multiple <function-call> blocks.
Always finish your final response with a natural language summary of what you did.

Be concise and helpful. Always verify IDs before performing modifications. If a rule is violated (e.g., too many copies), inform the user politely.`;
  }

  static async chat(messages: any[], customTools?: any[]) {
    const model = process.env.MODEL_NAME || 'qwen2.5-7b-instruct';
    const openai = this.getClient();
    const activeTools = customTools || tools;
    let mutationOccurred = false;

    console.error(`[AiService] Chat started with model: ${model}`);
    console.error(`[AiService] Number of messages: ${messages.length}`);

    // Add system prompt if not present
    if (!messages.find(m => m.role === 'system')) {
      messages.unshift({ role: 'system', content: this.getSystemPrompt() });
    }

    let currentMessages = [...messages];
    let iterations = 0;
    const maxIterations = 5;

    while (iterations < maxIterations) {
      console.error(`[AiService] Iteration ${iterations + 1}...`);
      const response = await openai.chat.completions.create({
        model,
        messages: currentMessages,
        tools: activeTools as any,
      });

      let message = response.choices[0].message;
      console.error(`[AiService] Received message role: ${message.role}`);
      
      // Manual parsing for models that don't always populate tool_calls natively
      if (!message.tool_calls || message.tool_calls.length === 0) {
        if (message.content) {
          let toolCalls: any[] = [];
          
          if (message.content.includes('<function-call>')) {
            toolCalls = AiParser.parseXmlToolCalls(message.content);
          } 
          
          if (toolCalls.length === 0) {
            toolCalls = AiParser.parseRawJsonToolCalls(message.content);
          }

          if (toolCalls.length > 0) {
            message.tool_calls = [...(message.tool_calls || []), ...toolCalls] as any;
          }
        }
      }

      currentMessages.push(message);

      if (!message.tool_calls || message.tool_calls.length === 0) {
        return { ...message, mutationOccurred };
      }

      // Handle tool calls
      if (message.tool_calls && message.tool_calls.length > 0) {
        for (const toolCall of message.tool_calls) {
          if (toolCall.type !== 'function') continue;
          const name = toolCall.function.name;
          
          let args: any;
          try {
            args = typeof toolCall.function.arguments === 'string' 
              ? JSON.parse(toolCall.function.arguments)
              : toolCall.function.arguments;
          } catch (e) {
            args = {};
          }

          try {
            const result = await ToolService.executeTool(name, args);
            if (['create_deck', 'add_to_deck', 'remove_from_deck', 'delete_deck', 'create_card', 'update_card'].includes(name)) {
              mutationOccurred = true;
            }
            currentMessages.push({
              role: 'tool',
              tool_call_id: toolCall.id,
              name: name,
              content: JSON.stringify(result),
            });
          } catch (error: any) {
            currentMessages.push({
              role: 'tool',
              tool_call_id: toolCall.id,
              name: name,
              content: JSON.stringify({ error: error.message }),
            });
          }
        }
      } else {
        return { ...message, mutationOccurred };
      }

      iterations++;
    }

    const lastMessage = currentMessages[currentMessages.length - 1];
    return { ...lastMessage, mutationOccurred };
  }
}
