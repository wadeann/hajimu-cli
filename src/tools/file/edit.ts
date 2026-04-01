import * as fs from 'fs/promises';
import { existsSync } from 'fs';
import { generateDiff } from './diff';

export interface EditOperation {
  file: string;
  type: 'create' | 'edit' | 'delete';
  content?: string;
  oldContent?: string;
  newContent?: string;
}

export interface EditBatch {
  operations: EditOperation[];
  preview: boolean; // Whether to only preview changes
}

export type EditResult = string; // Either a diff preview or a success message

export class FileEditor {
  private snapshots: Map<string, string> = new Map();

  /**
   * Performs batch edits on multiple files.
   */
  async batchEdit(batch: EditBatch): Promise<EditResult[]> {
    const results: EditResult[] = [];

    for (const op of batch.operations) {
      if (batch.preview) {
        results.push(await this.previewEdit(op));
      } else {
        results.push(await this.executeEdit(op));
      }
    }

    return results;
  }

  /**
   * Executes a single edit operation.
   */
  private async executeEdit(op: EditOperation): Promise<string> {
    try {
      // Save snapshot for undo (if not creating a new file)
      if (op.type !== 'create' && existsSync(op.file)) {
        this.snapshots.set(op.file, await fs.readFile(op.file, 'utf-8'));
      }

      switch (op.type) {
        case 'create':
          await fs.writeFile(op.file, op.content || '', 'utf-8');
          return `Successfully created ${op.file}`;
        
        case 'edit': {
          const content = await fs.readFile(op.file, 'utf-8');
          // Simple string replacement if oldContent/newContent provided
          if (op.oldContent !== undefined && op.newContent !== undefined) {
            if (!content.includes(op.oldContent)) {
              return `Error: Original content not found in ${op.file}`;
            }
            const updated = content.replace(op.oldContent, op.newContent);
            await fs.writeFile(op.file, updated, 'utf-8');
          } else if (op.content !== undefined) {
            // Full overwrite if content provided
            await fs.writeFile(op.file, op.content, 'utf-8');
          }
          return `Successfully edited ${op.file}`;
        }

        case 'delete':
          await fs.unlink(op.file);
          return `Successfully deleted ${op.file}`;

        default:
          return `Error: Unknown operation type ${op.type}`;
      }
    } catch (error: any) {
      return `Error executing ${op.type} on ${op.file}: ${error.message}`;
    }
  }

  /**
   * Generates a diff preview for an operation without applying it.
   */
  private async previewEdit(op: EditOperation): Promise<string> {
    try {
      switch (op.type) {
        case 'create':
          return generateDiff(op.file, '', op.content || '');
        
        case 'edit': {
          if (!existsSync(op.file)) return `Error: File ${op.file} not found for preview.`;
          const oldContent = await fs.readFile(op.file, 'utf-8');
          let newContent = oldContent;
          
          if (op.oldContent !== undefined && op.newContent !== undefined) {
            newContent = oldContent.replace(op.oldContent, op.newContent);
          } else if (op.content !== undefined) {
            newContent = op.content;
          }
          
          return generateDiff(op.file, oldContent, newContent);
        }

        case 'delete':
          if (!existsSync(op.file)) return `Error: File ${op.file} not found for preview.`;
          const content = await fs.readFile(op.file, 'utf-8');
          return generateDiff(op.file, content, '');

        default:
          return `Error: Unknown operation type ${op.type}`;
      }
    } catch (error: any) {
      return `Error generating preview for ${op.file}: ${error.message}`;
    }
  }

  /**
   * Undoes the last edit to a specific file.
   */
  async undo(file: string): Promise<boolean> {
    const snapshot = this.snapshots.get(file);
    if (snapshot === undefined) return false;

    await fs.writeFile(file, snapshot, 'utf-8');
    this.snapshots.delete(file);
    return true;
  }

  /**
   * Detects if the current file content differs from what's expected.
   */
  async detectConflict(file: string, expectedContent: string): Promise<boolean> {
    if (!existsSync(file)) return expectedContent !== '';
    const current = await fs.readFile(file, 'utf-8');
    return current !== expectedContent;
  }
}
