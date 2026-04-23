import OpenAI from 'openai';
import { tools, ToolService } from './ToolService.js';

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

Database Schema:
- cards (id, name, regulation, available, inDeck, type)
- decks (id, name, description, created_at, updated_at)
- deck_cards (deck_id, card_id, quantity)
- transaction_logs (id, card_id, change, reason, timestamp)

Guidelines:
1. Use 'query_cards' for basic card searches.
2. Use 'run_sql' for complex read queries (e.g., counting, joining) using the schema above. ONLY SELECT queries are allowed.
3. Use deck-related tools for managing decks.
4. When adding a card to a deck, you need both deckId and cardId. If you don't have them, query for them first.
5. If a user wants to "add" a card to their total inventory (not a deck), you should inform them that this feature is best handled by the CSV import or manual entry.

Tool Call Format:
To use a tool, you MUST output the call in XML format like this:
<function-call>{"name": "tool_name", "arguments": {"arg1": "val1"}}</function-call>

Be concise and helpful. Always verify IDs before performing modifications.`;
  }

  static async chat(messages: any[], customTools?: any[]) {
    const model = process.env.MODEL_NAME || 'qwen2.5-7b-instruct';
    const openai = this.getClient();
    const activeTools = customTools || tools;

    // Add system prompt if not present
    if (!messages.find(m => m.role === 'system')) {
      messages.unshift({ role: 'system', content: this.getSystemPrompt() });
    }

    let currentMessages = [...messages];
    let iterations = 0;
    const maxIterations = 5;

    while (iterations < maxIterations) {
      const response = await openai.chat.completions.create({
        model,
        messages: currentMessages,
        tools: activeTools as any,
      });

      let message = response.choices[0].message;

      // Manual XML parsing for Qwen if tool_calls are not populated but content has XML
      if (message.content && message.content.includes('<function-call>')) {
        const toolCalls = this.parseXmlToolCalls(message.content);
        if (toolCalls.length > 0) {
          message.tool_calls = [...(message.tool_calls || []), ...toolCalls] as any;
        }
      }

      currentMessages.push(message);

      if (!message.tool_calls || message.tool_calls.length === 0) {
        return message;
      }

      // Handle tool calls
      if (message.tool_calls && message.tool_calls.length > 0) {
        for (const toolCall of message.tool_calls) {
          if (toolCall.type !== 'function') continue;
          const name = toolCall.function.name;
          const args = JSON.parse(toolCall.function.arguments);
          try {
            const result = await ToolService.executeTool(name, args);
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
        // If no tool calls were generated and we are in a loop, return the assistant's message.
        return message;
      }

      iterations++;
    }

    return currentMessages[currentMessages.length - 1];
  }

  private static parseXmlToolCalls(content: string) {
    const toolCalls: any[] = [];
    const regex = /<function-call>([\s\S]*?)(?:<\/function-call>|$)/g;
    let match;

    while ((match = regex.exec(content)) !== null) {
      try {
        let jsonStr = match[1].trim();
        let call;
        
        // Try parsing directly
        try {
          call = JSON.parse(jsonStr);
        } catch (e) {
          // Attempt to fix common LLM JSON syntax issues
          
          // 1. Handle trailing garbage: find the last closing brace
          const lastBrace = jsonStr.lastIndexOf('}');
          if (lastBrace !== -1) {
            jsonStr = jsonStr.substring(0, lastBrace + 1);
          }

          try {
            call = JSON.parse(jsonStr);
          } catch (e2) {
            // 2. Repair common formatting issues
            const repaired = jsonStr
                .replace(/'/g, '"') // single quotes to double
                .replace(/(\b\w+\b)(?=\s*:)/g, '"$1"'); // unquoted keys
            
            try {
              call = JSON.parse(repaired);
            } catch (e3) {
              console.error('Failed to repair JSON:', repaired);
            }
          }
        }

        if (call && call.name) {
          toolCalls.push({
            id: `call_${Math.random().toString(36).substr(2, 9)}`,
            type: 'function',
            function: {
              name: call.name,
              arguments: typeof call.arguments === 'string' 
                ? call.arguments 
                : JSON.stringify(call.arguments || {}),
            },
          });
        }
      } catch (e) {
        console.error('Failed to parse tool call JSON:', e, 'Raw string:', match[1]);
      }
    }

    return toolCalls;
  }
}
