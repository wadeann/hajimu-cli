import { expect, test, mock, describe, beforeEach } from "bun:test";
import { QueryEngine } from "../src/query-engine/engine";
import { AIConfig } from "../src/api/client";
import { z } from "zod";

// Mock callAI to simulate tool usage
let callCount = 0;
mock.module("../src/api/client", () => ({
  callAI: async (messages: any[]) => {
    callCount++;
    const lastMessage = messages[messages.length - 1];

    if (lastMessage.role === 'user' && lastMessage.content === "Greet me") {
      return {
        role: 'assistant',
        content: '',
        tool_calls: [{
          id: 'call_greet',
          type: 'function',
          function: { name: 'greeter', arguments: JSON.stringify({ name: 'Hajimu' }) }
        }]
      };
    }

    if (lastMessage.role === 'user' && lastMessage.content === "Greet me badly") {
        return {
          role: 'assistant',
          content: '',
          tool_calls: [{
            id: 'call_greet_bad',
            type: 'function',
            function: { name: 'greeter', arguments: JSON.stringify({ name: 123 }) } // Wrong type
          }]
        };
      }

    if (lastMessage.role === 'tool') {
        if (lastMessage.content.includes("Hello Hajimu")) {
            return { role: 'assistant', content: 'Greeting sent.' };
        }
        if (lastMessage.content.includes("Invalid parameters")) {
            return { role: 'assistant', content: 'Failed to greet.' };
        }
    }

    return { role: 'assistant', content: 'Mock response' };
  }
}));

describe("Tool System", () => {
  let engine: QueryEngine;
  const config: AIConfig = { apiKey: 'test', baseUrl: 'test', model: 'test' };

  beforeEach(() => {
    engine = new QueryEngine(config);
    callCount = 0;
  });

  test("should register and execute a tool successfully", async () => {
    const greeterTool = {
      name: 'greeter',
      description: 'Greets a person',
      parameters: z.object({ name: z.string() }),
      execute: async (params: { name: string }) => `Hello ${params.name}!`,
    };

    engine.registerTool(greeterTool);
    const response = await engine.sendMessage("Greet me");

    expect(response).toBe("Greeting sent.");
    const history = engine.getHistory();
    expect(history.some(m => m.role === 'tool' && m.content === "Hello Hajimu!")).toBe(true);
  });

  test("should handle Zod validation errors", async () => {
    const greeterTool = {
      name: 'greeter',
      description: 'Greets a person',
      parameters: z.object({ name: z.string() }),
      execute: async (params: { name: string }) => `Hello ${params.name}!`,
    };

    engine.registerTool(greeterTool);
    const response = await engine.sendMessage("Greet me badly");

    expect(response).toBe("Failed to greet.");
    const history = engine.getHistory();
    expect(history.some(m => m.role === 'tool' && m.content.includes("Invalid parameters"))).toBe(true);
  });
});
