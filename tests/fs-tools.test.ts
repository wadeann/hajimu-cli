import { expect, test, describe, beforeAll, afterAll } from "bun:test";
import { readFileTool, writeFileTool, listDirectoryTool, editFileTool } from "../src/tools/fs";
import { mkdir, rm, writeFile } from "fs/promises";
import { join } from "path";

const TEST_DIR = "/tmp/hajimu-fs-test";

describe("FS Tools", () => {
  beforeAll(async () => {
    await mkdir(TEST_DIR, { recursive: true });
  });

  afterAll(async () => {
    await rm(TEST_DIR, { recursive: true, force: true });
  });

  test("write_file and read_file should work correctly", async () => {
    const testPath = join(TEST_DIR, "hello.txt");
    const content = "Hello Hajimu!";
    
    const writeResult = await writeFileTool.execute({ path: testPath, content });
    expect(writeResult).toContain("Successfully wrote");
    
    const readResult = await readFileTool.execute({ path: testPath });
    expect(readResult).toBe(content);
  });

  test("list_directory should show files", async () => {
    const listResult = await listDirectoryTool.execute({ path: TEST_DIR });
    expect(listResult).toContain("hello.txt");
  });

  test("edit_file should update file content", async () => {
    const testPath = join(TEST_DIR, "edit.txt");
    await writeFile(testPath, "Original content", "utf-8");
    
    const editResult = await editFileTool.execute({
      path: testPath,
      oldString: "Original",
      newString: "Updated"
    });
    expect(editResult).toContain("Successfully updated");
    
    const finalContent = await readFileTool.execute({ path: testPath });
    expect(finalContent).toBe("Updated content");
  });

  test("edit_file should return error if string not found", async () => {
    const testPath = join(TEST_DIR, "edit.txt");
    const editResult = await editFileTool.execute({
      path: testPath,
      oldString: "NonExistent",
      newString: "Wait"
    });
    expect(editResult).toContain("Error: String \"NonExistent\" not found");
  });
});
