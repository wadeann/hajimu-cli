import { parse } from 'shell-quote';

export type RiskLevel = 'safe' | 'unsafe' | 'dangerous';

export interface AuditResult {
  level: RiskLevel;
  reason?: string;
  requiresConfirmation: boolean;
}

// 危险命令黑名单
const DANGEROUS_PATTERNS = [
  /rm\s+-rf\s+\//,           // rm -rf /
  /mkfs/,                     // 格式化
  /fdisk/,                    // 分区操作
  /dd\s+.*of=\/dev/,          // dd 写设备
  />\s*\/dev\/sd/,            // 写设备
  /chmod\s+(-R\s+)?777\s+\//, // 危险权限
  /:(){ :|:& };:/,            // Fork bomb
];

// 需要确认的命令
const UNSAFE_PATTERNS = [
  /rm\s+/,                    // 删除
  /mv\s+.*\s+\/\//,           // 移动到根
  /chmod/,                    // 权限修改
  /chown/,                    // 所有权修改
  /kill\s+-9/,                // 强制杀进程
  /pkill/,                    // 批量杀进程
];

export function auditCommand(command: string): AuditResult {
  // 1. 解析命令
  const parsed = parse(command);
  
  // 2. 检查危险模式
  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(command)) {
      return {
        level: 'dangerous',
        reason: `检测到危险命令模式: ${pattern.source}`,
        requiresConfirmation: false, // 直接拒绝
      };
    }
  }
  
  // 3. 检查需要确认的命令
  for (const pattern of UNSAFE_PATTERNS) {
    if (pattern.test(command)) {
      return {
        level: 'unsafe',
        reason: `需要确认: ${pattern.source}`,
        requiresConfirmation: true,
      };
    }
  }
  
  // 4. 安全命令
  return {
    level: 'safe',
    requiresConfirmation: false,
  };
}
