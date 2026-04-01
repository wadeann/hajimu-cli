import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { Tool } from '../tools/base/tool';
import { z } from 'zod';

export interface MCPServer {
  name: string;
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

export interface Resource {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
}

export class MCPClient {
  private clients: Map<string, Client> = new Map();
  
  /**
   * Connects to an MCP server via Stdio transport.
   */
  async connect(server: MCPServer): Promise<void> {
    const transport = new StdioClientTransport({
      command: server.command,
      args: server.args || [],
      env: server.env,
    });
    
    const client = new Client({
      name: 'hajimu-cli',
      version: '1.0.0',
    }, {
      capabilities: {
        tools: {},
        resources: {},
      },
    });
    
    await client.connect(transport);
    this.clients.set(server.name, client);
  }
  
  /**
   * Discovers tools from a connected server and maps them to Hajimu Tool interface.
   */
  async discoverTools(serverName: string): Promise<Tool[]> {
    const client = this.clients.get(serverName);
    if (!client) throw new Error(`Server ${serverName} not connected`);
    
    const response = await client.listTools();
    return response.tools.map(t => ({
      name: `${serverName}:${t.name}`,
      description: t.description || '',
      // Since MCP tools provide JSON Schema, we use z.any() here.
      // In a more advanced implementation, we could convert JSON Schema to Zod.
      parameters: z.any().describe(JSON.stringify(t.inputSchema)),
      execute: async (params: any) => {
        const result = await client.callTool({
          name: t.name,
          arguments: params,
        });
        return JSON.stringify(result.content);
      },
    }));
  }
  
  /**
   * Lists resources from a connected server.
   */
  async listResources(serverName: string): Promise<Resource[]> {
    const client = this.clients.get(serverName);
    if (!client) throw new Error(`Server ${serverName} not connected`);
    
    const response = await client.listResources();
    return response.resources;
  }
  
  /**
   * Reads a resource content.
   */
  async readResource(serverName: string, uri: string): Promise<string> {
    const client = this.clients.get(serverName);
    if (!client) throw new Error(`Server ${serverName} not connected`);
    
    const response = await client.readResource({ uri });
    return response.contents[0].text || '';
  }
  
  /**
   * Disconnects a specific server.
   */
  async disconnect(serverName: string): Promise<void> {
    const client = this.clients.get(serverName);
    if (client) {
      await client.close();
      this.clients.delete(serverName);
    }
  }

  /**
   * Disconnects all servers.
   */
  async disconnectAll(): Promise<void> {
    for (const name of this.clients.keys()) {
      await this.disconnect(name);
    }
  }
}
