import * as diff from 'diff';

/**
 * Generates a unified diff patch between old and new content.
 */
export function generateDiff(fileName: string, oldContent: string, newContent: string): string {
  const patch = diff.createPatch(fileName, oldContent, newContent);
  return patch;
}

/**
 * Formats a patch string with ANSI colors for terminal output.
 */
export function formatDiff(patch: string): string {
  return patch
    .split('\n')
    .map(line => {
      if (line.startsWith('+') && !line.startsWith('+++')) return `\x1b[32m${line}\x1b[0m`; // Green for additions
      if (line.startsWith('-') && !line.startsWith('---')) return `\x1b[31m${line}\x1b[0m`; // Red for deletions
      if (line.startsWith('@@')) return `\x1b[36m${line}\x1b[0m`; // Cyan for hunk headers
      if (line.startsWith('---') || line.startsWith('+++')) return `\x1b[1m${line}\x1b[0m`; // Bold for file headers
      return line;
    })
    .join('\n');
}
