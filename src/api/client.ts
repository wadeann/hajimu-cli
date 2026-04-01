import { Message } from '../types/message';
import { Tool } from '../tools/base/tool';
import { zodToJsonSchema } from 'zod-to-json-schema';

export interface AIConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

export async function callAI(
  messages: Message[],
  tools: Tool[],
  config: AIConfig
): Promise<Message> {
  const toolsPayload = tools.length > 0 ? tools.map(tool => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: zodToJsonSchema(tool.parameters),
    },
  })) : undefined;

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
      'HTTP-Referer': 'https://github.com/hajimu-cli',
      'X-Title': 'Hajimu CLI',
    },
    body: JSON.stringify({
      model: config.model,
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
        tool_calls: m.tool_calls,
        tool_call_id: m.tool_call_id,
        name: m.name,
      })),
      tools: toolsPayload,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`API Error: ${response.status} ${response.statusText} - ${errorBody}`);
  }

  const data = await response.json();
  const choice = data.choices[0].message;

  return {
    role: choice.role,
    content: choice.content || '',
    tool_calls: choice.tool_calls,
  };
}
