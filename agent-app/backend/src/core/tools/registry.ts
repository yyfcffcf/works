import { Type } from "typebox";
import type { ToolDefinition } from "@earendil-works/pi-coding-agent";
import { files, read, write } from "./filesystem.ts";
import { terminal } from "./terminal.ts";
export function tools(
  run: string,
  emit: (e: object) => void,
  signal: AbortSignal,
): ToolDefinition[] {
  function tool(
    name: string,
    description: string,
    fields: string[],
    fn: (p: Record<string, string>) => string | Promise<string>,
  ): ToolDefinition {
    return {
      name,
      label: name,
      description,
      parameters: Type.Object(
        Object.fromEntries(fields.map((k) => [k, Type.String()])),
      ),
      async execute(_, args) {
        signal.throwIfAborted();
        const p = args as Record<string, string>;
        emit({ type: "tool", name, path: p.path });
        const text = await fn(p);
        return { content: [{ type: "text", text }], details: {} };
      },
    };
  }
  return [
    tool("project_list", "列出项目文件", [], () => files().join("\n")),
    tool("project_read", "读取项目文本", ["path"], (p) => read(p.path)),
    tool(
      "project_write",
      "创建或覆盖项目文件，传完整内容",
      ["path", "content"],
      (p) => write(p.path, p.content),
    ),
    tool(
      "project_shell",
      "经用户批准后执行一条 PowerShell 命令",
      ["command"],
      (p) => terminal(run, p.command, signal, emit),
    ),
  ];
}
