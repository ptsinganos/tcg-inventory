import { describe, it, expect, vi } from 'vitest';
import { AiParser } from '../utils/AiParser.js';
import { AiService } from './AiService.js';
import { AgentService } from './AgentService.js';

vi.mock('./AgentService.js', () => ({
  AgentService: {
    chat: vi.fn().mockResolvedValue({ role: 'assistant', content: 'Delegated response', mutationOccurred: false })
  }
}));

describe('AiService', () => {
  it('should delegate chat to AgentService', async () => {
    const messages = [{ role: 'user', content: 'Hello' }];
    const response = await AiService.chat(messages);

    expect(response.content).toBe('Delegated response');
    expect(AgentService.chat).toHaveBeenCalled();
  });

  it('should ensure system prompt is present', async () => {
    const messages = [{ role: 'user', content: 'Hello' }];
    await AiService.chat(messages);

    const callArgs = (AgentService.chat as any).mock.calls[0][0];
    expect(callArgs[0].role).toBe('system');
    expect(callArgs[0].content).toContain('TCG Inventory Assistant');
  });
});

describe('AiService Tool Parsing (via AiParser)', () => {
  it('should parse XML tool calls correctly', () => {
    const content = 'I will help you with that. <function-call>{"name": "get_cards", "arguments": {"name": "Pikachu"}}</function-call>';
    const toolCalls = AiParser.parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(1);
    expect(toolCalls[0].function.name).toBe('get_cards');
    expect(JSON.parse(toolCalls[0].function.arguments).name).toBe('Pikachu');
  });

  it('should handle multiple XML tool calls', () => {
    const content = '<function-call>{"name": "call1"}</function-call> and <function-call>{"name": "call2"}</function-call>';
    const toolCalls = AiParser.parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(2);
    expect(toolCalls[0].function.name).toBe('call1');
    expect(toolCalls[1].function.name).toBe('call2');
  });

  it('should repair JSON with single quotes', () => {
    const content = "<function-call>{'name': 'get_cards', 'arguments': {'name': 'Pikachu'}}</function-call>";
    const toolCalls = AiParser.parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(1);
    expect(toolCalls[0].function.name).toBe('get_cards');
  });

  it('should repair JSON with unquoted keys', () => {
    const content = "<function-call>{name: \"get_cards\", arguments: {name: \"Pikachu\"}}</function-call>";
    const toolCalls = AiParser.parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(1);
    expect(toolCalls[0].function.name).toBe('get_cards');
  });

  it('should handle trailing content inside XML tags', () => {
    const content = '<function-call>{"name": "get_cards"} some extra stuff</function-call>';
    const toolCalls = AiParser.parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(1);
    expect(toolCalls[0].function.name).toBe('get_cards');
  });

  it('should return empty array if no XML tool calls found', () => {
    const content = 'No tool calls here.';
    const toolCalls = AiParser.parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(0);
  });
});

