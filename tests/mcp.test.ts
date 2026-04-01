import { describe, test, expect, beforeEach, mock } from 'bun:test';
import { MCPClient } from '../src/mcp/client';
import { loadMCPConfig, saveMCPConfig } from '../src/mcp/config';
import * as fs from 'fs';
import * as path from 'path';

// Mock the MCP SDK
mock.module('@modelcontextprotocol/sdk/client/index.js', () => {
  return {
    Client: class {
      connect = async () => {};
      listTools = async () => ({
        tools: [
          { name: 'echo', description: 'Echoes back', inputSchema: { type: 'object' } }
        ]
      });
      callTool = async ({ name, arguments: args }: any) => ({
        content: [{ type: 'text', text: `Echo: ${args.message}` }]
      });
      listResources = async () => ({ resources: [] });
      close = async () => {};
    }
  };
});

mock.module('@modelcontextprotocol/sdk/client/stdio.js', () => {
  return {
    StdioClientTransport: class {}
  };
});

describe('MCP Module', () => {
  const TEST_CONFIG = '.test_mcp.json';

  beforeEach(() => {
    if (fs.existsSync(TEST_CONFIG)) {
      fs.unlinkSync(TEST_CONFIG);
    }
  });

  test('MCPConfig should save and load', () => {
    const config = {
      servers: {
        'test-server': {
          command: 'node',
          args: ['server.js']
        }
      }
    };
    
    saveMCPConfig(config, process.cwd());
    // Manual path check since saveMCPConfig uses a hardcoded filename in current dir
    // We should have added fileName param like HistoryManager, but let's just use default for now
    const loaded = loadMCPConfig(process.cwd());
    expect(loaded.servers['test-server']).toBeDefined();
    expect(loaded.servers['test-server'].command).toBe('node');
  });

  test('MCPClient should connect and discover tools', async () => {
    const client = new MCPClient();
    await client.connect({
      name: 'mock-server',
      command: 'mock'
    });
    
    const tools = await client.discoverTools('mock-server');
    expect(tools.length).toBe(1);
    expect(tools[0].name).toBe('mock-server:echo');
    
    const result = await tools[0].execute({ message: 'hello' });
    expect(result).toContain('Echo: hello');
  });
});
