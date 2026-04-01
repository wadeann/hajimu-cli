# Hajimu CLI 使用指南 (USER GUIDE)

Hajimu CLI 是一款强大的终端 AI 助手，专为软件工程师设计。它能够理解您的自然语言指令，并直接操作文件、执行命令以及在 IDE 中协作。

## 1. 快速开始

### 1.1 安装指南
确保您的系统中已安装 **Bun** (v1.0.0+)。

```bash
# 下载并进入项目目录
git clone <repository-url>
cd hajimu-cli

# 安装依赖
bun install

# 构建二进制文件
bun run build
```

### 1.2 配置环境变量
Hajimu 需要一个有效的 API Key 来运行。我们推荐使用 OpenRouter (支持 Claude, GPT, Gemini)。

```bash
# 编辑 .env 文件或直接导出
export HAJIMU_API_KEY="your-api-key-here"
export HAJIMU_MODEL="google/gemini-pro" # 可选，默认为 gemini-pro
```

### 1.3 启动
```bash
./hajimu-cli
```

---

## 2. 基本用法

- **自然语言对话**: 直接输入您想做的事情，如 "帮我重构 src/utils.ts 中的数据处理函数"。
- **多行输入**: 正常输入即可，按 Enter 提交任务。
- **退出**: 输入 `exit`、`quit` 或按 `Ctrl+C`。

### 特殊命令
- `/compact`: 手动压缩当前的对话上下文，保留关键信息以节省 Token 并提高响应速度。

---

## 3. 内置工具列表

| 工具名 | 功能描述 | 安全级别 |
| :--- | :--- | :--- |
| `read_file` | 读取指定文件的文本内容 | 🟢 安全 |
| `write_file` | 创建或覆盖文件 | 🟡 需确认 |
| `edit_file` | 精准替换文件中的字符串（支持预览） | 🟡 需确认 |
| `list_directory`| 列出目录下的文件和文件夹 | 🟢 安全 |
| `bash` | 执行系统命令 | 🔴 严格审计 |
| `spawn_agents` | 派生子智能体并行处理复杂任务 | 🟢 安全 |
| `get_diagnostics`| 获取 IDE 编辑器中的实时语法错误 (需 Bridge) | 🟢 安全 |

---

## 4. 进阶配置

### 4.1 MCP 插件配置
在项目根目录创建 `.hajimu_mcp.json` 来集成外部工具：

```json
{
  "servers": {
    "sqlite": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-sqlite", "--db", "./dev.db"]
    }
  }
}
```

### 4.2 IDE 集成
Hajimu 启动时会自动开启 Bridge 服务 (Port 5544)。安装配套的 VS Code 扩展后，Agent 即可获取实时的 LSP 诊断信息并直接在编辑器中应用代码建议。

---

## 5. 常见问题 (FAQ)

**Q: 为什么某些命令会被拦截？**
A: 为了保护您的系统安全，Hajimu 内置了安全审计引擎。类似于 `rm -rf /` 或危险的磁盘操作会被强制拦截；具有删除风险的操作会请求您的交互确认。

**Q: 如何更换模型？**
A: 在 `.env` 中修改 `HAJIMU_MODEL` 变量即可。支持 OpenRouter 上的所有主流模型。

**Q: 历史记录保存在哪里？**
A: 保存在当前运行目录下的 `.hajimu_history.json`。删除该文件将清空对话记忆。
