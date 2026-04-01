import React, { useState, useEffect } from 'react';
import { Box, Text, useInput, useApp } from 'ink';
import TextInput from 'ink-text-input';
import { QueryEngine } from '../query-engine/engine';
import { Message } from '../types/message';

interface Props {
  engine: QueryEngine;
}

export const App: React.FC<Props> = ({ engine }) => {
  const { exit } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    setMessages(engine.getHistory());
  }, []);

  const handleSubmit = async () => {
    if (!input.trim()) return;

    if (input.trim() === '/compact') {
      engine.compactHistory();
      setMessages([...engine.getHistory()]);
      setInput('');
      return;
    }
    
    const userMsg = input;
    setInput('');
    setIsTyping(true);
    
    try {
      await engine.sendMessage(userMsg);
      setMessages([...engine.getHistory()]);
    } catch (error: any) {
      console.error(error);
    } finally {
      setIsTyping(false);
    }
  };

  useInput((input, key) => {
    if (key.escape || (key.ctrl && input === 'c')) {
      exit();
    }
  });

  return (
    <Box flexDirection="column" padding={1}>
      <Box marginBottom={1}>
        <Text bold color="cyan">--- Hajimu CLI Agent ---</Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        {messages.filter(m => m.role !== 'system').map((msg, i) => (
          <Box key={i} marginBottom={0}>
            <Text bold color={msg.role === 'user' ? 'green' : 'blue'}>
              {msg.role === 'user' ? 'You: ' : 'AI: '}
            </Text>
            <Text>{msg.content || (msg.tool_calls ? '[Tool Calling...]' : '')}</Text>
          </Box>
        ))}
      </Box>

      {isTyping && (
        <Box marginBottom={1}>
          <Text italic color="gray">AI is thinking...</Text>
        </Box>
      )}

      <Box>
        <Text bold color="green">{'> '}</Text>
        <TextInput
          value={input}
          onChange={setInput}
          onSubmit={handleSubmit}
        />
      </Box>
      
      <Box marginTop={1}>
        <Text dimColor>Press Ctrl+C or Esc to exit</Text>
      </Box>
    </Box>
  );
};
