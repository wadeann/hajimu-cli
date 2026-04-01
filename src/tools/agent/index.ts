import { z } from 'zod';
import { Tool } from '../base/tool';
import { AIConfig } from '../../api/client';
import { HistoryManager } from '../../query-engine/history';

export interface SubAgentTask {
  name: string;
  systemPrompt?: string;
  instruction: string;
}

/**
 * AgentTool allows the AI to spawn sub-agents to handle specific sub-tasks.
 */
export function createAgentTool(
  config: AIConfig,
  QueryEngineClass: any // Passing class to avoid circular dependency issues
): Tool {
  return {
    name: 'spawn_agents',
    description: 'Spawn one or more sub-agents to perform specific tasks in parallel or sequence. Returns the aggregated results.',
    parameters: z.object({
      tasks: z.array(z.object({
        name: z.string().describe('Name of the sub-agent/task'),
        systemPrompt: z.string().optional().describe('Specialized instructions for this sub-agent'),
        instruction: z.string().describe('The task instruction for the sub-agent'),
      })).min(1).describe('List of tasks to be performed by sub-agents'),
      parallel: z.boolean().optional().default(true).describe('Whether to run tasks in parallel'),
    }),
    execute: async ({ tasks, parallel }) => {
      const runTask = async (task: SubAgentTask) => {
        // Create a new QueryEngine for the sub-task with in-memory history
        const engine = new QueryEngineClass(config, new HistoryManager(null));
        
        let prompt = task.instruction;
        if (task.systemPrompt) {
          prompt = `System Role: ${task.systemPrompt}\n\nTask: ${task.instruction}`;
        }

        try {
          const result = await engine.sendMessage(prompt);
          return { name: task.name, status: 'success', result };
        } catch (error: any) {
          return { name: task.name, status: 'error', result: error.message };
        }
      };

      if (parallel) {
        const results = await Promise.all(tasks.map(runTask));
        return JSON.stringify(results, null, 2);
      } else {
        const results = [];
        for (const task of tasks) {
          results.push(await runTask(task));
        }
        return JSON.stringify(results, null, 2);
      }
    },
  };
}
