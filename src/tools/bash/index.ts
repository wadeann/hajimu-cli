import { z } from 'zod';
import { Tool } from '../base/tool';
import { exec } from 'child_process';
import { promisify } from 'util';

import { auditCommand } from './security';

const execPromise = promisify(exec);

export const bashTool: Tool = {
  name: 'bash',
  description: 'Execute a bash command and return stdout/stderr.',
  parameters: z.object({
    command: z.string().describe('The command to execute.'),
  }),
  execute: async ({ command }) => {
    // 安全审计
    const audit = auditCommand(command);
    
    if (audit.level === 'dangerous') {
      return `Error: 命令被拒绝: ${audit.reason}`;
    }
    
    if (audit.requiresConfirmation) {
      // 在 UI 中提示用户确认
      // 这里先返回需要确认的信息（ReAct 循环会将其视为工具输出返回给模型）
      return `[需要确认] ${audit.reason}. 为了安全，本系统目前自动拒绝了需要交互确认的操作。`;
    }

    try {
      // 30 second timeout
      const { stdout, stderr } = await execPromise(command, { timeout: 30000 });
      let result = stdout;
      if (stderr) {
        result += `\n[STDERR]\n${stderr}`;
      }
      return result || '(No output)';
    } catch (error: any) {
      let msg = `Error executing command: ${error.message}`;
      if (error.stdout) msg += `\n[STDOUT]\n${error.stdout}`;
      if (error.stderr) msg += `\n[STDERR]\n${error.stderr}`;
      return msg;
    }
  },
};
