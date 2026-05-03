import { describe, it, expect } from 'vitest';
import { AiService } from './AiService.js';
import { CONFIG } from '../config.js';

/**
 * Integration test for OpenAI-compatible LLM.
 * Requires LLM server running at http://localhost:8000
 */
describe('AiService Integration (OpenAI-compatible)', () => {
  // Override CONFIG for the test to ensure it uses local host instead of docker host
  CONFIG.LLM_API_URL = 'http://localhost:8000/v1';
  CONFIG.LLM_API_KEY = 'no-key';
  CONFIG.MODEL_NAME = 'Qwen/Qwen2.5-Coder-7B-Instruct-GPTQ-Int4';

  console.log(`[AiService.int.test] Overriding CONFIG with URL: ${CONFIG.LLM_API_URL}`);

  it('should receive a response from the LLM', async () => {
    const messages = [
      { role: 'user', content: 'What can you help me with?' }
    ];

    try {
      const response = await AiService.chat(messages);
      
      expect(response).toBeDefined();
      expect(response.content).toBeDefined();
      // Allow for various polite responses
      const content = typeof response.content === 'string' ? response.content.toLowerCase() : '';
      const matched = content.includes('help') || content.includes('do') || content.includes('assist') || content.includes('inventory');
      expect(matched).toBe(true);
    } catch (error: any) {
      console.error('LLM Connection Error:', error.message);
      throw error;
    }
  }, 30000); // Higher timeout for LLM inference

  it('should handle tool calls indirectly via AgentService', async () => {
    const messages = [
      { role: 'user', content: 'Search for Pikachu cards.' }
    ];

    try {
      const response = await AiService.chat(messages);
      
      expect(response).toBeDefined();
      expect(response.content).toBeDefined();
      // With LangGraph, the final response should contain information about the search
      const content = typeof response.content === 'string' ? response.content.toLowerCase() : '';
      expect(content).toContain('pikachu');
    } catch (error: any) {
      console.error('LLM Tool Call Error:', error.message);
      throw error;
    }
  }, 30000);
});
