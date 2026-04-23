import { describe, it, expect, vi } from 'vitest';
import { AiService } from './AiService.js';

describe('AiService', () => {
  it('should parse XML tool calls correctly', () => {
    const content = 'I will help you with that. <function-call>{"name": "get_cards", "arguments": {"name": "Pikachu"}}</function-call>';
    const toolCalls = (AiService as any).parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(1);
    expect(toolCalls[0].function.name).toBe('get_cards');
    expect(JSON.parse(toolCalls[0].function.arguments)).toEqual({ name: 'Pikachu' });
  });

  it('should handle multiple XML tool calls', () => {
    const content = '<function-call>{"name": "call1"}</function-call> and <function-call>{"name": "call2"}</function-call>';
    const toolCalls = (AiService as any).parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(2);
    expect(toolCalls[0].function.name).toBe('call1');
    expect(toolCalls[1].function.name).toBe('call2');
  });

  it('should repair JSON with single quotes', () => {
    const content = "<function-call>{'name': 'get_cards', 'arguments': {'name': 'Pikachu'}}</function-call>";
    const toolCalls = (AiService as any).parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(1);
    expect(toolCalls[0].function.name).toBe('get_cards');
  });

  it('should repair JSON with unquoted keys', () => {
    const content = "<function-call>{name: \"get_cards\", arguments: {name: \"Pikachu\"}}</function-call>";
    const toolCalls = (AiService as any).parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(1);
    expect(toolCalls[0].function.name).toBe('get_cards');
  });

  it('should handle trailing content inside XML tags', () => {
    const content = '<function-call>{"name": "get_cards"} some extra stuff</function-call>';
    const toolCalls = (AiService as any).parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(1);
    expect(toolCalls[0].function.name).toBe('get_cards');
  });

  it('should return empty array if no XML tool calls found', () => {
    const content = 'No tool calls here.';
    const toolCalls = (AiService as any).parseXmlToolCalls(content);

    expect(toolCalls).toHaveLength(0);
  });
});
