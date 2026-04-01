import { expect, test, mock, describe, beforeEach } from "bun:test";
import { QueryEngine } from "../src/query-engine/engine";
import { AIConfig } from "../src/api/client";
import { z } from "zod";

// Mock callAI
mock.module("../src/api/client", () => ({
  callAI: async (messages: any[]) => {
    const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
    
    if (lastUserMessage?.content.includes("Hello")) {
      return { role: 'assistant', content: 'Hi there! How can I help you today?' };
    }
    
    if (lastUserMessage?.content.includes("What is 2+2?")) {
      return {
        role: 'assistant',
        content: '',
        tool_calls: [{
          id: 'call_123',
          type: 'function',
          function: { name: 'calculator', arguments: JSON.stringify({ expression: '2+2' }) }
        }]
      };
    }

    if (messages.some(m => m.role === 'tool' && m.content === '4')) {
        return { role: 'assistant', content: 'The answer is 4.' };
    }

    return { role: 'assistant', content: 'I am a mock AI.' };
  }
}));

import * as fs from 'fs';
import * as path from 'path';

describe("QueryEngine", () => {
  let engine: QueryEngine;
  const config: AIConfig = { apiKey: 'test', baseUrl: 'test', model: 'test' };
  const historyFile = path.join(process.cwd(), '.hajimu_history.json');

  beforeEach(() => {
    if (fs.existsSync(historyFile)) {
      fs.unlinkSync(historyFile);
    }
    engine = new QueryEngine(config);
  });

  test("should handle basic message exchange", async () => {
    const response = await engine.sendMessage("Hello");
    expect(response).toBe("Hi there! How can I help you today?");
    expect(engine.getHistory().length).toBe(2);
  });

  test("should maintain context in multi-turn conversation", async () => {
    await engine.sendMessage("Hello");
    const response = await engine.sendMessage("What is your name?");
    expect(engine.getHistory().length).toBe(4);
  });

  test("should handle tool calls (ReAct loop)", async () => {
    const mockTool = {
      name: 'calculator',
      description: 'Calculates expressions',
      parameters: z.object({ expression: z.string() }),
      execute: async (params: { expression: string }) => {
        if (params.expression === '2+2') return '4';
        return 'unknown';
      }
    };
    
    engine.registerTool(mockTool);
    const response = await engine.sendMessage("What is 2+2?");
    
    expect(response).toBe("The answer is 4.");
    const history = engine.getHistory();
    expect(history.some(m => m.role === 'tool' && m.content === '4')).toBe(true);
  });
});
