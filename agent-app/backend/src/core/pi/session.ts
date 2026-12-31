import {
  createAgentSession,
  createExtensionRuntime,
  SessionManager,
  SettingsManager,
  type ResourceLoader,
} from "@earendil-works/pi-coding-agent";
import { readFileSync, mkdirSync } from "node:fs";
import { client } from "./client.ts";
import { root } from "../../config/env.ts";
import { data } from "../../config/database.ts";
import { tools } from "../tools/registry.ts";
const resourceLoader: ResourceLoader = {
  getExtensions: () => ({
    extensions: [],
    errors: [],
    runtime: createExtensionRuntime(),
  }),
  getSkills: () => ({ skills: [], diagnostics: [] }),
  getPrompts: () => ({ prompts: [], diagnostics: [] }),
  getThemes: () => ({ themes: [], diagnostics: [] }),
  getAgentsFiles: () => ({ agentsFiles: [] }),
  getSystemPrompt: () =>
    readFileSync(new URL("../prompts/system.md", import.meta.url), "utf8"),
  getSystemPromptSource: () => undefined,
  getAppendSystemPrompt: () => [],
  getAppendSystemPromptSources: () => [],
  extendResources: () => {},
  reload: async () => {},
};
export async function open(
  id: string,
  run: string,
  model: string,
  signal: AbortSignal,
  emit: (e: object) => void,
) {
  const dir = data + "sessions/" + id;
  mkdirSync(dir, { recursive: true });
  const customTools = tools(run, emit, signal);
  const { session } = await createAgentSession({
    cwd: root,
    agentDir: data,
    ...(await client(model)),
    thinkingLevel: "off",
    resourceLoader,
    tools: customTools.map((t) => t.name),
    customTools,
    sessionManager: SessionManager.continueRecent(root, dir),
    settingsManager: SettingsManager.inMemory({ retry: { enabled: false } }),
  });
  session.setActiveToolsByName(customTools.map((t) => t.name));
  if (
    session.getActiveToolNames().length !== customTools.length ||
    session
      .getActiveToolNames()
      .some((n) => !customTools.some((t) => t.name === n))
  ) {
    session.dispose();
    throw Error("工具权限异常");
  }
  return session;
}
