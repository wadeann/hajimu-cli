import { describe, test, expect } from 'bun:test';
import { auditCommand } from '../src/tools/bash/security';

describe('Bash Security Audit', () => {
  test('should allow safe commands', () => {
    expect(auditCommand('ls -la').level).toBe('safe');
    expect(auditCommand('echo "hello"').level).toBe('safe');
    expect(auditCommand('cat file.txt').level).toBe('safe');
  });

  test('should flag unsafe commands', () => {
    const rm = auditCommand('rm file.txt');
    expect(rm.level).toBe('unsafe');
    expect(rm.requiresConfirmation).toBe(true);
  });

  test('should block dangerous commands', () => {
    const rmrf = auditCommand('rm -rf /');
    expect(rmrf.level).toBe('dangerous');
    expect(rmrf.requiresConfirmation).toBe(false);
    
    const mkfs = auditCommand('mkfs.ext4 /dev/sda1');
    expect(mkfs.level).toBe('dangerous');
    
    const dd = auditCommand('dd if=/dev/zero of=/dev/sda');
    expect(dd.level).toBe('dangerous');
  });

  test('should detect fork bomb', () => {
    const fork = auditCommand(':(){ :|:& };:');
    expect(fork.level).toBe('dangerous');
  });
});
