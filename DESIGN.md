# Hajimu CLI 设计文档 (DESIGN)

## 1. 系统架构概述

Hajimu CLI 是一款高性能、可扩展的 AI 驱动终端智能体。系统采用分层架构设计，确保核心引擎、交互界面与底层工具集之间的解耦。

### 1.1 核心技术栈
- **Runtime**: Bun (提供极速启动和高性能 I/O)
- **Language**: TypeScript (全静态类型检查)
- **Terminal UI**: React + Ink (组件化驱动的交互式界面)
- **Protocol**: MCP (Model Context Protocol), JSON-RPC (via TCP Bridge)

### 1.2 架构图
```text
+-----------------------------------------------------------+
|                      User Terminal                        |
+---------------------------+-------------------------------+
                            |
                  +---------v---------+
                  |    React / Ink    |  <-- UI Layer
                  +---------+---------+
                            |
                  +---------v---------+
                  |    QueryEngine    |  <-- Core Engine (ReAct Loop)
                  +----+----+----+----+
                       |    |    |
        +--------------+    |    +--------------+
        |                   |                   |
+-------v-------+   +-------v-------+   +-------v-------+
|  Tool System  |   |  MCP Client   |   |  IDE Bridge   |
+---------------+   +---------------+   +---------------+
| FS Tools      |   | External Tools|   | LSP Sync      |
| Bash Audit    |   | Resources     |   | Apply Edits   |
+---------------+   +---------------+   +---------------+
```

---

## 2. 核心模块设计

### 2.1 QueryEngine (查询引擎)
`QueryEngine` 是系统的“大脑”，负责管理对话的生命周期：
- **ReAct 循环**: 自动识别 AI 的工具调用意图，执行工具并将结果反馈给模型，直到任务完成。
- **上下文管理**: 实现历史记录的自动持久化 (`.hajimu_history.json`) 和基于 Token 预算的智能压缩策略。
- **状态隔离**: 主智能体与子智能体共享配置但拥有独立的内存/历史空间。

### 2.2 工具安全系统
针对 Bash 执行，系统引入了多层审计机制：
- **AST 解析**: 使用 `shell-quote` 解析命令结构。
- **风险分级**:
    - `Safe`: 自动执行 (如 `ls`, `cat`)。
    - `Unsafe`: 需要确认 (如 `rm`, `chmod`)。
    - `Dangerous`: 强制拦截 (如 `rm -rf /`, `mkfs`)。

### 2.3 MCP 插件支持
遵循 Anthropic 提出的 Model Context Protocol，Hajimu 能够通过 Stdio 传输协议连接到任何外部 MCP Server，实现工具和资源的动态发现与调用。

### 2.4 IDE Bridge (集成桥接)
通过 TCP Socket (默认端口 5544) 建立 CLI 与 IDE 插件的通信。
- **双向通信**: CLI 可以主动请求 LSP 诊断信息，或将修改建议“推”给编辑器预览。
- **协议**: 采用简化版的 JSON-RPC 协议。

---

## 3. 数据流图

1.  **输入阶段**: 用户通过 Ink 输入组件提交任务。
2.  **规划阶段**: AI 模型分析上下文，生成初步方案或工具调用请求。
3.  **执行阶段**:
    - 如果是内置工具：直接执行并进行安全审计。
    - 如果是 MCP 工具：转发请求至对应的外部进程。
    - 如果是 IDE 操作：通过 Socket 发送指令给 VS Code 扩展。
4.  **反馈阶段**: 工具执行结果返回 `QueryEngine`，更新消息历史并由 AI 生成最终回复。

---

## 4. API 与 扩展机制

### 4.1 工具定义接口
```typescript
interface Tool {
  name: string;
  description: string;
  parameters: ZodSchema; // 严格参数校验
  execute: (params: any) => Promise<string>;
}
```

### 4.2 扩展方式
1.  **内置工具**: 在 `src/tools/` 目录下新增模块并注册至 `engine`。
2.  **MCP 扩展**: 在 `.hajimu_mcp.json` 中添加第三方 MCP Server 配置。
3.  **子智能体**: AI 可通过 `spawn_agents` 工具派生专用智能体处理垂直领域任务。
