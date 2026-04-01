import { z } from 'zod';
import { Tool } from '../base/tool';
import { readFile, writeFile, readdir, stat } from 'fs/promises';
import { join } from 'path';

export const readFileTool: Tool = {
  name: 'read_file',
  description: 'Read the content of a file.',
  parameters: z.object({
    path: z.string().describe('The path to the file to read.'),
  }),
  execute: async ({ path }) => {
    try {
      return await readFile(path, 'utf-8');
    } catch (error: any) {
      return `Error reading file: ${error.message}`;
    }
  },
};

export const writeFileTool: Tool = {
  name: 'write_file',
  description: 'Write content to a file (creates or overwrites).',
  parameters: z.object({
    path: z.string().describe('The path to the file to write.'),
    content: z.string().describe('The content to write.'),
  }),
  execute: async ({ path, content }) => {
    try {
      await writeFile(path, content, 'utf-8');
      return `Successfully wrote to ${path}`;
    } catch (error: any) {
      return `Error writing file: ${error.message}`;
    }
  },
};

export const listDirectoryTool: Tool = {
  name: 'list_directory',
  description: 'List files and directories in a given path.',
  parameters: z.object({
    path: z.string().describe('The directory path to list.'),
  }),
  execute: async ({ path }) => {
    try {
      const entries = await readdir(path, { withFileTypes: true });
      return entries.map(e => `${e.isDirectory() ? '[DIR] ' : ''}${e.name}`).join('\n');
    } catch (error: any) {
      return `Error listing directory: ${error.message}`;
    }
  },
};

export const editFileTool: Tool = {
  name: 'edit_file',
  description: 'Surgically replace a string in a file with a new string.',
  parameters: z.object({
    path: z.string().describe('The path to the file to edit.'),
    oldString: z.string().describe('The exact string to replace.'),
    newString: z.string().describe('The new string to insert.'),
  }),
  execute: async ({ path, oldString, newString }) => {
    try {
      const content = await readFile(path, 'utf-8');
      if (!content.includes(oldString)) {
          return `Error: String "${oldString}" not found in file ${path}.`;
      }
      const newContent = content.replace(oldString, newString);
      await writeFile(path, newContent, 'utf-8');
      return `Successfully updated ${path}`;
    } catch (error: any) {
      return `Error editing file: ${error.message}`;
    }
  },
};
