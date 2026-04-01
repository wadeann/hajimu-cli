import { z } from 'zod';
import { Tool } from '../base/tool';
import { IDEBridge } from '../../bridge/server';

/**
 * Creates tools that interact with the IDE via the Bridge.
 */
export function createIDETools(bridge: IDEBridge): Tool[] {
  const getDiagnosticsTool: Tool = {
    name: 'get_diagnostics',
    description: 'Get real-time LSP diagnostics (errors, warnings) for a specific file from the IDE.',
    parameters: z.object({
      path: z.string().describe('The absolute path to the file.'),
    }),
    execute: async ({ path }) => {
      if (!bridge.isConnected()) {
        return 'Error: IDE is not connected via Bridge. Ensure Hajimu VS Code extension is active.';
      }
      try {
        const diagnostics = await bridge.request('lsp/getDiagnostics', { path });
        return JSON.stringify(diagnostics, null, 2);
      } catch (error: any) {
        return `Error fetching diagnostics: ${error.message}`;
      }
    },
  };

  const applyEditsTool: Tool = {
    name: 'apply_edits',
    description: 'Directly apply content changes to a file in the IDE editor.',
    parameters: z.object({
      path: z.string().describe('The path to the file to edit.'),
      edits: z.array(z.object({
        range: z.object({
          start: z.object({ line: z.number(), character: z.number() }),
          end: z.object({ line: z.number(), character: z.number() }),
        }),
        newText: z.string(),
      })).describe('List of LSP text edits to apply.'),
    }),
    execute: async ({ path, edits }) => {
      if (!bridge.isConnected()) {
        return 'Error: IDE is not connected via Bridge.';
      }
      try {
        const result = await bridge.request('lsp/applyEdits', { path, edits });
        return result.success ? `Successfully applied edits to ${path}` : `Failed to apply edits: ${result.message}`;
      } catch (error: any) {
        return `Error applying edits: ${error.message}`;
      }
    },
  };

  return [getDiagnosticsTool, applyEditsTool];
}
