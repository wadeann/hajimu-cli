import { expect, test } from "bun:test";
import { spawnSync } from "child_process";

test.skip("index.ts outputs correct message", () => {
  const result = spawnSync("bun", ["src/index.ts"], { encoding: "utf-8" });
  expect(result.stdout.trim()).toBe("Hello from Hajimu CLI!");
});
