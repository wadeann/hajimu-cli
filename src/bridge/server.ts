import * as net from 'net';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

export interface BridgeMessage {
  id?: string;
  method: string;
  params?: any;
  result?: any;
  error?: any;
}

/**
 * IDEBridge manages the IPC connection between the CLI and the IDE extension.
 */
export class IDEBridge extends EventEmitter {
  private server: net.Server | null = null;
  private socket: net.Socket | null = null;
  private pendingRequests: Map<string, { resolve: Function, reject: Function }> = new Map();

  constructor(private port: number = 5544) {
    super();
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server = net.createServer((socket) => {
        if (this.socket) {
          socket.destroy(); // Only allow one connection for now
          return;
        }
        this.socket = socket;
        console.log('[Bridge] IDE connected.');

        socket.on('data', (data) => this.handleData(data));
        socket.on('close', () => {
          this.socket = null;
          console.log('[Bridge] IDE disconnected.');
          this.emit('disconnected');
        });
      });

      this.server.listen(this.port, '127.0.0.1', () => {
        console.log(`[Bridge] Listening on port ${this.port}`);
        resolve();
      });

      this.server.on('error', reject);
    });
  }

  private handleData(data: Buffer) {
    try {
      const messages = data.toString().split('\n').filter(s => s.trim());
      for (const raw of messages) {
        const msg: BridgeMessage = JSON.parse(raw);
        
        if (msg.id && (msg.result !== undefined || msg.error !== undefined)) {
          // It's a response
          const pending = this.pendingRequests.get(msg.id);
          if (pending) {
            if (msg.error) pending.reject(msg.error);
            else pending.resolve(msg.result);
            this.pendingRequests.delete(msg.id);
          }
        } else {
          // It's a request or notification
          this.emit('message', msg);
        }
      }
    } catch (e) {
      console.error('[Bridge] Error parsing message:', e);
    }
  }

  async request(method: string, params?: any): Promise<any> {
    if (!this.socket) throw new Error('IDE not connected via Bridge');

    const id = uuidv4();
    const msg: BridgeMessage = { id, method, params };

    return new Promise((resolve, reject) => {
      this.pendingRequests.set(id, { resolve, reject });
      this.socket?.write(JSON.stringify(msg) + '\n');
    });
  }

  notify(method: string, params?: any): void {
    if (!this.socket) return;
    const msg: BridgeMessage = { method, params };
    this.socket.write(JSON.stringify(msg) + '\n');
  }

  stop(): void {
    this.socket?.destroy();
    this.server?.close();
  }

  isConnected(): boolean {
    return !!this.socket;
  }
}
