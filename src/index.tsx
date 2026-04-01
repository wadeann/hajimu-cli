import React from 'react';
import { render } from 'ink';
import { App } from './ui/App';
import { QueryEngine } from './query-engine/engine';
import { readFileTool, writeFileTool, listDirectoryTool, editFileTool } from './tools/fs';
import { bashTool } from './tools/bash';
import * as dotenv from 'dotenv';

dotenv.config();

const config = {
  apiKey: process.env.HAJIMU_API_KEY || '',
  baseUrl: process.env.HAJIMU_API_BASE_URL || 'https://openrouter.ai/api/v1',
  model: process.env.HAJIMU_MODEL || 'google/gemini-pro',
};

if (!config.apiKey) {
  console.error('Error: HAJIMU_API_KEY not found in environment variables.');
  process.exit(1);
}

const engine = new QueryEngine(config);

// Register all tools
engine.registerTool(readFileTool);
engine.registerTool(writeFileTool);
engine.registerTool(listDirectoryTool);
engine.registerTool(editFileTool);
engine.registerTool(bashTool);
engine.registerTool(createAgentTool(config, QueryEngine));

// Start IDE Bridge in background
void engine.getBridge().start().catch(err => console.error('[Bridge] Failed to start:', err));

// Register IDE tools
createIDETools(engine.getBridge()).forEach(tool => engine.registerTool(tool));

// Load MCP plugins
await engine.loadMCPPlugins();

const restoredCount = engine.getHistory().length;
if (restoredCount > 0) {
  console.log(`[INFO] Restored ${restoredCount} messages from history.`);
}

render(<App engine={engine} />);
