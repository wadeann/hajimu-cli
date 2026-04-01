import { Message } from '../types/message';
import * as fs from 'fs';
import * as path from 'path';

const HISTORY_FILE = '.hajimu_history.json';

export class HistoryManager {
  private messages: Message[] = [];
  private filePath: string | null;

  constructor(workDir: string | null = process.cwd(), fileName: string = HISTORY_FILE) {
    this.filePath = workDir ? path.join(workDir, fileName) : null;
    this.load();
  }

  addMessage(message: Message) {
    this.messages.push(message);
    if (this.filePath) this.save();
  }

  getMessages(): Message[] {
    return this.messages;
  }

  clear() {
    this.messages = [];
    if (this.filePath) this.save();
  }

  // 保存到文件
  save(): void {
    if (!this.filePath) return;
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.messages, null, 2));
    } catch (error) {
      console.error('Failed to save history:', error);
    }
  }

  // 从文件加载
  load(): void {
    if (this.filePath && fs.existsSync(this.filePath)) {
      try {
        const data = fs.readFileSync(this.filePath, 'utf-8');
        this.messages = JSON.parse(data);
      } catch (error) {
        console.error('Failed to load history:', error);
        this.messages = [];
      }
    }
  }

  // 压缩历史（保留最近 N 轮）
  compact(keepLast: number = 10): void {
    if (this.messages.length > keepLast * 2) {
      // 保留 system 消息
      const systemMessages = this.messages.filter(m => m.role === 'system');
      // 保留最近 N 轮
      const recentMessages = this.messages.slice(-keepLast * 2);
      this.messages = [...systemMessages, ...recentMessages];
      if (this.filePath) this.save();
    }
  }

  // Token 计数（简单估算）
  estimateTokens(): number {
    return this.messages.reduce((sum, m) => sum + (m.content?.length || 0) / 4, 0);
  }
}
