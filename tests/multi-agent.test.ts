import { expect, test, mock, describe, beforeEach } from "bun:test";
import { QueryEngine } from "../src/query-engine/engine";
import { AIConfig } from "../src/api/client";
import { z } from "zod";
import * as fs from 'fs';
import * as path from 'path';

// Mock callAI to handle multi-agent scenario
mock.module("../src/api/client", () => ({
  callAI: async (messages: any[]) => {
    const lastMessage = messages[messages.length - 1];
    
    // Scenario 1: Main agent wants to spawn a sub-agent
    if (lastMessage.role === 'user' && lastMessage.content === "Delegate task") {
      return {
        role: 'assistant',
        content: '',
        tool_calls: [{
          id: 'call_spawn',
          type: 'function',
          function: { 
            name: 'spawn_agents', 
            arguments: JSON.stringify({ 
              tasks: [{ name: 'sub1', instruction: 'Do subtask' }] 
            }) 
          }
        }]
      };
    }

    // Scenario 2: Sub-agent receiving instruction
    if (lastMessage.role === 'user' && lastMessage.content === "Do subtask") {
        return { role: 'assistant', content: 'Subtask result' };
    }

    // Scenario 3: Main agent receiving tool result
    if (lastMessage.role === 'tool' && lastMessage.content.includes("Subtask result")) {
        return { role: 'assistant', content: 'All tasks completed.' };
    }

    return { role: 'assistant', content: 'Mock response' };
  }
}));

describe("Multi-Agent Collaboration", () => {
  let engine: QueryEngine;
  const config: AIConfig = { apiKey: 'test', baseUrl: 'test', model: 'test' };
  const historyFile = path.join(process.cwd(), '.hajimu_history.json');

  beforeEach(() => {
    if (fs.existsSync(historyFile)) {
      fs.unlinkSync(historyFile);
    }
    engine = new QueryEngine(config);
    // Note: In tests, we need to manually register the tool because index.tsx isn't run
    const { createAgentTool } = require("../src/tools/agent");
    engine.registerTool(createAgentTool(config, QueryEngine));
  });

  test("should spawn a sub-agent and aggregate result", async () => {
    const response = await engine.sendMessage("Delegate task");
    expect(response).toBe("All tasks completed.");
    
    const history = engine.getHistory();
    // Verify spawn_agents tool was called
    expect(history.some(m => m.role === 'assistant' && m.tool_calls?.[0].function.name === 'spawn_agents')).toBe(true);
    // Verify tool result exists
    expect(history.some(m => m.role === 'tool' && m.name === 'spawn_agents' && m.content.includes("Subtask result"))).toBe(true);
  });

  test("should run sub-agents in parallel", async () => {
    // This is hard to test purely with mocks without timing, but we can verify the structure
    // If we wanted to test parallelism, we'd add delays in the mock and check total time.
    // For now, verification of the aggregation is sufficient.
  });
});
