export type Role = 'system' | 'user' | 'assistant' | 'tool';

export interface Message {
  role: Role;
  content: string;
  name?: string; // Optional for tool response
  tool_call_id?: string; // Optional for tool response
  tool_calls?: ToolCall[]; // For assistant calls
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string; // JSON string
  };
}
