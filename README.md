# Hajimu-CLI

Hajimu-CLI is a high-performance terminal interface and toolset designed for the OpenClaw agent framework. It provides a bridge between AI models and local development environments, featuring a robust query engine, Model Context Protocol (MCP) support, and integrated bash/filesystem safety controls.

## Key Features

- **Query Engine**: Advanced history management and response processing for seamless AI interactions.
- **MCP Integration**: Full support for Model Context Protocol to extend agent capabilities.
- **Secure Toolset**:
    - **Bash**: Safe execution with security checks and confirmation prompts.
    - **Filesystem**: Precise file editing, diffing, and directory management.
    - **IDE Bridge**: Integration with development environments via LSP support.
- **Type Safety**: Built with TypeScript for reliable and maintainable code.
- **Extensive Testing**: Includes comprehensive test suites for security, tools, and core logic.

## Project Structure

- `src/api/`: API client implementations.
- `src/bridge/`: Server and indexing logic for environment integration.
- `src/mcp/`: MCP client and configuration.
- `src/query-engine/`: Core logic for conversation history and engine mechanics.
- `src/tools/`: Implementation of agent tools (Bash, File, FS, IDE).
- `src/ui/`: UI components for the CLI interface.
- `tests/`: Automated test suites ensuring system integrity.

## Development

### Prerequisites

- [Bun](https://bun.sh) or Node.js
- TypeScript

### Setup

```bash
# Install dependencies
npm install

# Run tests
npm test
```

## Security

Hajimu-CLI implements a multi-layered security approach for bash tool execution, including command validation and user confirmation workflows to prevent unintended system modifications.

## License

Internal/Private (Refer to project owner for licensing details)

