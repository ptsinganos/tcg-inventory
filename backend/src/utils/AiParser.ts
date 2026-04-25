export class AiParser {
  static tryParseJson(jsonStr: string): any {
    let cleaned = jsonStr.trim();
    if (!cleaned) return null;

    // Remove markdown markers
    cleaned = cleaned.replace(/^```(?:json)?|```$/g, '').trim();

    // Strategy 1: Direct parse
    try {
      return JSON.parse(cleaned);
    } catch (e) {
      // Strategy 2: Find bounds and try parsing progressively from the end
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

      // Strategy 3: Basic repairs
      try {
        const repaired = cleaned
          .replace(/'/g, '"')
          .replace(/(\b\w+\b)(?=\s*:)/g, '"$1"');
        return JSON.parse(repaired);
      } catch (err) {
        return null;
      }
    }
  }

  static parseXmlToolCalls(content: string) {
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
      }
    }

    return toolCalls;
  }

  static parseRawJsonToolCalls(content: string) {
    const toolCalls: any[] = [];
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
