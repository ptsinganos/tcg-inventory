import { describe, it, expect } from 'vitest';
import { AiParser } from './AiParser.js';

describe('AiParser', () => {
  describe('tryParseJson', () => {
    it('should parse valid JSON', () => {
      const input = '{"name": "test", "arguments": {"a": 1}}';
      const result = AiParser.tryParseJson(input);
      expect(result).toEqual({ name: 'test', arguments: { a: 1 } });
    });

    it('should parse JSON within markdown blocks', () => {
      const input = '```json\n{"name": "test"}\n```';
      const result = AiParser.tryParseJson(input);
      expect(result).toEqual({ name: 'test' });
    });

    it('should handle trailing garbage', () => {
      const input = '{"name": "test"} some garbage';
      const result = AiParser.tryParseJson(input);
      expect(result).toEqual({ name: 'test' });
    });
  });

  describe('parseXmlToolCalls', () => {
    it('should extract tool calls from XML tags', () => {
      const input = '<function-call>{"name": "tool1", "arguments": {"x": 1}}</function-call><function-call>{"name": "tool2"}</function-call>';
      const result = AiParser.parseXmlToolCalls(input);
      expect(result).toHaveLength(2);
      expect(result[0].function.name).toBe('tool1');
      expect(result[1].function.name).toBe('tool2');
    });
  });

  describe('parseRawJsonToolCalls', () => {
    it('should extract tool calls from raw JSON objects', () => {
      const input = 'Here is a tool call: {"name": "tool1", "arguments": {}}';
      const result = AiParser.parseRawJsonToolCalls(input);
      expect(result).toHaveLength(1);
      expect(result[0].function.name).toBe('tool1');
    });
  });
});
