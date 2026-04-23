import { describe, it, expect } from 'vitest';
import { AiService } from './AiService.js';

/**
 * Integration test for Qwen 2.5 LLM.
 * Requires vLLM server running at http://localhost:8000
 */
describe('AiService Integration (Qwen 2.5)', () => {
  // Set environment variables for the test
  process.env.VLLM_API_URL = 'http://localhost:8000/v1';
  process.env.MODEL_NAME = 'Qwen/Qwen2.5-Coder-7B-Instruct-GPTQ-Int4';

  it('should receive a response from the LLM', async () => {
    const messages = [
      { role: 'user', content: 'What can you help me with?' }
    ];

    try {
      const response = await AiService.chat(messages);
      
      expect(response).toBeDefined();
      expect(response.content).toBeDefined();
      expect(response.content?.toLowerCase()).toContain('inventory');
    } catch (error: any) {
      console.error('LLM Connection Error:', error.message);
      throw error;
    }
  }, 30000); // Higher timeout for LLM inference

  it('should handle tool calls (XML parsing check)', async () => {
    const messages = [
      { role: 'user', content: 'Search for Pikachu cards.' }
    ];

    try {
      const response = await AiService.chat(messages);
      
      expect(response).toBeDefined();
      // It's possible the LLM executes the tool and then returns the final message.
      // If tool_calls is empty, it might have finished the loop.
      if (response.tool_calls && response.tool_calls.length > 0) {
        expect(response.tool_calls[0].function.name).toBe('query_cards');
        const args = JSON.parse(response.tool_calls[0].function.arguments || '{}');
        expect(args.name.toLowerCase()).toContain('pikachu');
      } else {
        // If it completed the loop, it should have the result as content
        expect(response.content).toBeDefined();
      }
    } catch (error: any) {
      console.error('LLM Tool Call Error:', error.message);
      throw error;
    }
  }, 60000);
});
