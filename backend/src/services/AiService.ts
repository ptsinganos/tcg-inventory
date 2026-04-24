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
CRITICAL: To use a tool, you MUST output the call in XML format like this:
<function-call>{"name": "tool_name", "arguments": {"arg1": "val1"}}</function-call>
Do NOT output raw JSON or code blocks without the <function-call> tags.
If you need to perform multiple actions, output multiple <function-call> blocks.
Always finish your final response with a natural language summary of what you did or providing the requested information.

Be concise and helpful. Always verify IDs before performing modifications.`;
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
      if (message.content) {
        console.error(`[AiService] Received message content (first 100 chars): ${message.content.substring(0, 100)}`);
      }

      // Manual parsing for Qwen if tool_calls are not populated
      if (!message.tool_calls || message.tool_calls.length === 0) {
        console.error(`[AiService] No native tool_calls found in response from model: ${process.env.MODEL_NAME}`);
        if (message.content) {
          console.error(`[AiService] Content to parse: "${message.content.substring(0, 500)}${message.content.length > 500 ? '...' : ''}"`);
          let toolCalls: any[] = [];
          
          // 1. Try XML parsing
          if (message.content.includes('<function-call>')) {
            console.error(`[AiService] Detected <function-call> tags. Using XML parser...`);
            toolCalls = this.parseXmlToolCalls(message.content);
          } 
          
          // 2. Try raw JSON/Markdown fallback if still no tool calls
          if (toolCalls.length === 0) {
            console.error(`[AiService] Trying raw JSON/Markdown fallback parser...`);
            toolCalls = this.parseRawJsonToolCalls(message.content);
          }

          if (toolCalls.length > 0) {
            console.error(`[AiService] Manually extracted ${toolCalls.length} tool calls.`);
            message.tool_calls = [...(message.tool_calls || []), ...toolCalls] as any;
          } else {
            console.error(`[AiService] No tool calls could be extracted from content.`);
          }
        } else {
          console.error(`[AiService] Message content is empty, cannot parse manually.`);
        }
      } else {
        console.error(`[AiService] Native tool_calls found: ${message.tool_calls.length}`);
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
            console.error(`[AiService] Failed to parse tool arguments: ${toolCall.function.arguments}`);
            args = {};
          }

          try {
            const result = await ToolService.executeTool(name, args);
            // If it's a modification tool, flag it
            if (['create_deck', 'add_to_deck', 'remove_from_deck', 'delete_deck'].includes(name)) {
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
        // If no tool calls were generated and we are in a loop, return the assistant's message.
        return { ...message, mutationOccurred };
      }

      iterations++;
    }

    const lastMessage = currentMessages[currentMessages.length - 1];
    return { ...lastMessage, mutationOccurred };
  }

  private static tryParseJson(jsonStr: string): any {
    let cleaned = jsonStr.trim();
    if (!cleaned) return null;

    // Remove markdown markers
    cleaned = cleaned.replace(/^```(?:json)?|```$/g, '').trim();

    // Strategy 1: Direct parse
    try {
      return JSON.parse(cleaned);
    } catch (e) {
      // Strategy 2: Find bounds and try parsing progressively from the end
      // (Handles extra closing braces or trailing garbage)
      const startObj = cleaned.indexOf('{');
      const startArr = cleaned.indexOf('[');
      const startIdx = (startObj !== -1 && startArr !== -1) 
        ? Math.min(startObj, startArr) 
        : (startObj !== -1 ? startObj : startArr);

      if (startIdx === -1) return null;

      const endChar = cleaned.startsWith('[') ? ']' : '}';
      let lastIdx = cleaned.lastIndexOf(endChar);

      while (lastIdx > startIdx) {
        const candidate = cleaned.substring(startIdx, lastIdx + 1);
        try {
          return JSON.parse(candidate);
        } catch (err) {
          lastIdx = cleaned.lastIndexOf(endChar, lastIdx - 1);
        }
      }

      // Strategy 3: Basic repairs for common LLM issues
      try {
        const repaired = cleaned
          .replace(/'/g, '"') // single to double quotes
          .replace(/(\b\w+\b)(?=\s*:)/g, '"$1"'); // unquoted keys
        return JSON.parse(repaired);
      } catch (err) {
        return null;
      }
    }
  }

  private static parseXmlToolCalls(content: string) {
    const toolCalls: any[] = [];
    const regex = /<function-call>([\s\S]*?)<\/function-call>/g;
    let match;

    while ((match = regex.exec(content)) !== null) {
      const call = this.tryParseJson(match[1]);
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
        console.error(`[AiService] Extracted XML tool call: ${call.name}`);
      }
    }

    return toolCalls;
  }

  private static parseRawJsonToolCalls(content: string) {
    const toolCalls: any[] = [];
    console.error(`[AiService] parseRawJsonToolCalls searching in content...`);
    
    const candidateStrings: string[] = [];

    // 1. Try markdown blocks first
    const jsonBlockRegex = /```(?:json)?\s*([\s\S]*?)\s*```/g;
    let blockMatch;
    while ((blockMatch = jsonBlockRegex.exec(content)) !== null) {
      candidateStrings.push(blockMatch[1]);
    }

    // 2. If no blocks, try looking for objects or arrays
    if (candidateStrings.length === 0) {
      const objMatch = content.match(/(\{[\s\S]*?\})(?=\s|$|[^{}]*\{)/g);
      if (objMatch) objMatch.forEach(m => candidateStrings.push(m));
      
      const arrMatch = content.match(/(\[[\s\S]*?\])(?=\s|$|[^[\]]*\[)/g);
      if (arrMatch) arrMatch.forEach(m => candidateStrings.push(m));
    }

    // 3. Last resort: the whole content
    if (candidateStrings.length === 0) {
      candidateStrings.push(content);
    }

    for (const jsonStr of candidateStrings) {
      const parsed = this.tryParseJson(jsonStr);
      if (!parsed) continue;

      const calls = Array.isArray(parsed) ? parsed : [parsed];
      for (const call of calls) {
        if (call && typeof call === 'object' && call.name) {
          console.error(`[AiService] Successfully extracted tool call: ${call.name}`);
          toolCalls.push({
            id: `call_raw_${Math.random().toString(36).substr(2, 9)}`,
            type: 'function',
            function: {
              name: call.name,
              arguments: typeof call.arguments === 'string' 
                ? call.arguments 
                : JSON.stringify(call.arguments || {}),
            },
          });
        }
      }
    }

    return toolCalls;
  }
}
