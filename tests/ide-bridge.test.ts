import { describe, test, expect, beforeAll, afterAll } from 'bun:test';
import { IDEBridge } from '../src/bridge/server';
import { createIDETools } from '../src/tools/ide/lsp';
import * as net from 'net';

describe('IDE Bridge', () => {
  let bridge: IDEBridge;
  const PORT = 5566;

  beforeAll(async () => {
    bridge = new IDEBridge(PORT);
    await bridge.start();
  });

  afterAll(() => {
    bridge.stop();
  });

  test('should exchange messages with mock IDE', async () => {
    const mockIDE = net.createConnection({ port: PORT }, () => {
      // IDE connected
    });

    mockIDE.on('data', (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.method === 'lsp/getDiagnostics') {
        const response = {
          id: msg.id,
          result: [
            { severity: 'error', message: 'Syntax error', range: { start: { line: 0, character: 0 }, end: { line: 0, character: 5 } } }
          ]
        };
        mockIDE.write(JSON.stringify(response) + '\n');
      }
    });

    // Wait for connection to be registered in bridge
    await new Promise(resolve => setTimeout(resolve, 100));

    const ideTools = createIDETools(bridge);
    const getDiagnostics = ideTools.find(t => t.name === 'get_diagnostics');

    expect(getDiagnostics).toBeDefined();
    const result = await getDiagnostics!.execute({ path: '/test/file.ts' });
    
    const parsed = JSON.parse(result);
    expect(parsed[0].message).toBe('Syntax error');

    mockIDE.destroy();
  });

  test('should handle disconnection', async () => {
    const mockIDE = net.createConnection({ port: PORT });
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(bridge.isConnected()).toBe(true);

    mockIDE.destroy();
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(bridge.isConnected()).toBe(false);
  });
});
