import { describe, test, expect, beforeEach, afterEach } from 'bun:test';
import { FileEditor } from '../src/tools/file/edit';
import * as fs from 'fs';
import * as path from 'path';

describe('File Editor', () => {
  let editor: FileEditor;
  const testDir = '/tmp/hajimu-edit-test';

  beforeEach(() => {
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
    fs.mkdirSync(testDir, { recursive: true });
    editor = new FileEditor();
  });

  afterEach(() => {
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  test('should batch edit multiple files', async () => {
    const aPath = path.join(testDir, 'a.txt');
    const bPath = path.join(testDir, 'b.txt');
    const batch = {
      operations: [
        { file: aPath, type: 'create' as const, content: 'Hello' },
        { file: bPath, type: 'create' as const, content: 'World' },
      ],
      preview: false,
    };
    
    const results = await editor.batchEdit(batch);
    expect(results.length).toBe(2);
    expect(fs.existsSync(aPath)).toBe(true);
    expect(fs.existsSync(bPath)).toBe(true);
    expect(fs.readFileSync(aPath, 'utf-8')).toBe('Hello');
  });

  test('should preview edits without applying', async () => {
    const testPath = path.join(testDir, 'test.txt');
    fs.writeFileSync(testPath, 'Old content');
    
    const batch = {
      operations: [
        { file: testPath, type: 'edit' as const, oldContent: 'Old', newContent: 'New' },
      ],
      preview: true,
    };
    
    const results = await editor.batchEdit(batch);
    expect(results[0]).toContain('---');
    expect(results[0]).toContain('+++');
    expect(results[0]).toContain('-Old content');
    expect(results[0]).toContain('+New content');
    // File content should not change
    expect(fs.readFileSync(testPath, 'utf-8')).toBe('Old content');
  });

  test('should undo last edit', async () => {
    const testPath = path.join(testDir, 'undo.txt');
    fs.writeFileSync(testPath, 'Original');
    
    await editor.batchEdit({
      operations: [
        { file: testPath, type: 'edit' as const, oldContent: 'Original', newContent: 'Modified' },
      ],
      preview: false,
    });
    
    expect(fs.readFileSync(testPath, 'utf-8')).toBe('Modified');

    const undone = await editor.undo(testPath);
    expect(undone).toBe(true);
    expect(fs.readFileSync(testPath, 'utf-8')).toBe('Original');
  });

  test('should detect conflicts', async () => {
    const testPath = path.join(testDir, 'conflict.txt');
    fs.writeFileSync(testPath, 'Current');
    
    const conflict = await editor.detectConflict(testPath, 'Expected');
    expect(conflict).toBe(true);

    const noConflict = await editor.detectConflict(testPath, 'Current');
    expect(noConflict).toBe(false);
  });
});
