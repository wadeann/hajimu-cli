import * as fs from 'fs';
import * as path from 'path';
import { MCPServer } from './client';

export interface MCPConfig {
  servers: Record<string, MCPServer>;
}

const CONFIG_FILE = '.hajimu_mcp.json';

export function loadMCPConfig(workDir: string = process.cwd()): MCPConfig {
  const configPath = path.join(workDir, CONFIG_FILE);
  
  if (fs.existsSync(configPath)) {
    try {
      const data = fs.readFileSync(configPath, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Failed to parse MCP config:', error);
    }
  }
  
  return { servers: {} };
}

export function saveMCPConfig(config: MCPConfig, workDir: string = process.cwd()): void {
  const configPath = path.join(workDir, CONFIG_FILE);
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}
