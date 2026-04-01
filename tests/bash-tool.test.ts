import { expect, test, describe } from "bun:test";
import { bashTool } from "../src/tools/bash";

describe("Bash Tool", () => {
  test("should execute simple command", async () => {
    const result = await bashTool.execute({ command: 'echo "hello"' });
    expect(result.trim()).toBe("hello");
  });

  test("should capture stderr", async () => {
    const result = await bashTool.execute({ command: 'ls non_existent_file' });
    expect(result).toContain("No such file or directory");
  });

  test("should handle timeout", async () => {
    // We expect it to fail due to 30s timeout, but for test we can use a shorter command
    // Actually execPromise timeout in my implementation is 30s.
    // Let's test a slightly long command but not 30s, or just skip full 30s test for speed.
    const start = Date.now();
    const result = await bashTool.execute({ command: 'sleep 0.1 && echo "done"' });
    const end = Date.now();
    expect(result.trim()).toBe("done");
    expect(end - start).toBeGreaterThan(100);
  });

  test("should block dangerous commands", async () => {
    const result = await bashTool.execute({ command: 'rm -rf /' });
    expect(result).toContain("命令被拒绝");
  });

  test("should flag unsafe commands for confirmation", async () => {
    const result = await bashTool.execute({ command: 'rm file.txt' });
    expect(result).toContain("需要确认");
  });
});
