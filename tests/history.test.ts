import { describe, test, expect, beforeEach, afterEach } from 'bun:test';
import { HistoryManager } from '../src/query-engine/history';
import * as fs from 'fs';
import * as path from 'path';

describe('History Management', () => {
  const TEST_FILE = '.test_history.json';

  beforeEach(() => {
    if (fs.existsSync(TEST_FILE)) {
      fs.unlinkSync(TEST_FILE);
    }
  });

  afterEach(() => {
    if (fs.existsSync(TEST_FILE)) {
      fs.unlinkSync(TEST_FILE);
    }
  });

  test('should save and load messages', () => {
    const history = new HistoryManager(process.cwd(), TEST_FILE);
    history.addMessage({ role: 'user', content: 'Hello' });
    // addMessage already calls save()
    
    const newHistory = new HistoryManager(process.cwd(), TEST_FILE);
    expect(newHistory.getMessages().length).toBe(1);
    expect(newHistory.getMessages()[0].content).toBe('Hello');
  });

  test('should compact history', () => {
    const history = new HistoryManager(process.cwd(), TEST_FILE);
    // Add system message
    history.addMessage({ role: 'system', content: 'System prompt' });
    
    // Add 30 rounds of conversation
    for (let i = 0; i < 30; i++) {
      history.addMessage({ role: 'user', content: `Message ${i}` });
      history.addMessage({ role: 'assistant', content: `Response ${i}` });
    }
    
    expect(history.getMessages().length).toBe(61);
    
    history.compact(10);
    const messages = history.getMessages();
    // System message + 20 most recent messages = 21
    expect(messages.length).toBe(21);
    expect(messages[0].role).toBe('system');
    expect(messages[messages.length - 1].content).toBe('Response 29');
  });

  test('should estimate tokens', () => {
    const history = new HistoryManager(process.cwd(), TEST_FILE);
    history.addMessage({ role: 'user', content: 'a'.repeat(100) });
    const tokens = history.estimateTokens();
    expect(tokens).toBe(25); // 100 / 4
  });
});
