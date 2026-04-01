import { Message } from '../types/message';
import { Tool } from '../tools/base/tool';
import { HistoryManager } from './history';
import { AIConfig, callAI } from '../api/client';
import { MCPClient, loadMCPConfig } from '../mcp';
import { IDEBridge } from '../bridge';

const MAX_TOKENS = 100000;

export class QueryEngine {
  private history: HistoryManager;
  private tools: Map<string, Tool> = new Map();
  private config: AIConfig;
  private mcpClient: MCPClient;
  private bridge: IDEBridge;

  constructor(config: AIConfig, history?: HistoryManager) {
    this.config = config;
    this.history = history || new HistoryManager();
    this.mcpClient = new MCPClient();
    this.bridge = new IDEBridge();
  }

  getBridge(): IDEBridge {
    return this.bridge;
  }

  registerTool(tool: Tool) {
    this.tools.set(tool.name, tool);
  }

  async loadMCPPlugins(): Promise<void> {
    const mcpConfig = loadMCPConfig();
    
    for (const [name, server] of Object.entries(mcpConfig.servers)) {
      try {
        await this.mcpClient.connect({ ...server, name });
        const discoveredTools = await this.mcpClient.discoverTools(name);
        
        for (const tool of discoveredTools) {
          this.registerTool(tool);
          console.log(`[MCP] Registered tool: ${tool.name}`);
        }
      } catch (error: any) {
        console.error(`[MCP] Failed to connect to server ${name}: ${error.message}`);
      }
    }
  }

  async sendMessage(content: string): Promise<string> {
    // 检查 token 预算
    const currentTokens = this.history.estimateTokens();
    if (currentTokens > MAX_TOKENS * 0.8) {
      this.history.compact();
    }

    this.history.addMessage({ role: 'user', content });
    
    let assistantMessage = await this.performChat();
    
    // ReAct loop: handle tool calls
    while (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      this.history.addMessage(assistantMessage);
      
      for (const toolCall of assistantMessage.tool_calls) {
        const tool = this.tools.get(toolCall.function.name);
        if (!tool) {
          this.history.addMessage({
            role: 'tool',
            tool_call_id: toolCall.id,
            name: toolCall.function.name,
            content: `Error: Tool ${toolCall.function.name} not found.`,
          });
          continue;
        }

        try {
          const args = JSON.parse(toolCall.function.arguments);
          // Zod validation
          const validatedArgs = tool.parameters.parse(args);
          const result = await tool.execute(validatedArgs);
          this.history.addMessage({
            role: 'tool',
            tool_call_id: toolCall.id,
            name: toolCall.function.name,
            content: result,
          });
        } catch (error: any) {
          let errorMessage = error.message;
          if (error.name === 'ZodError') {
            errorMessage = `Invalid parameters for tool ${toolCall.function.name}: ${JSON.stringify(error.errors)}`;
          }
          this.history.addMessage({
            role: 'tool',
            tool_call_id: toolCall.id,
            name: toolCall.function.name,
            content: `Error: ${errorMessage}`,
          });
        }
      }
      
      assistantMessage = await this.performChat();
    }
    
    this.history.addMessage(assistantMessage);
    return assistantMessage.content;
  }

  private async performChat(): Promise<Message> {
    return await callAI(
      this.history.getMessages(),
      Array.from(this.tools.values()),
      this.config
    );
  }

  getHistory(): Message[] {
    return this.history.getMessages();
  }

  compactHistory(): void {
    this.history.compact();
  }

  async disconnectMCP(): Promise<void> {
    await this.mcpClient.disconnectAll();
  }
}
