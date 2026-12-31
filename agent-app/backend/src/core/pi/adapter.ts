import { open } from "./session.ts";
export async function prompt(
  id: string,
  run: string,
  text: string,
  model: string,
  signal: AbortSignal,
  emit: (e: object) => void,
) {
  const s = await open(id, run, model, signal, emit);
  const stop = () => void s.abort();
  signal.addEventListener("abort", stop);
  try {
    signal.throwIfAborted();
    s.subscribe((e) => {
      if (
        e.type === "message_update" &&
        e.assistantMessageEvent.type === "text_delta"
      )
        emit({ type: "delta", text: e.assistantMessageEvent.delta });
      if (e.type === "tool_execution_end")
        emit({ type: "toolEnd", error: e.isError });
    });
    await s.prompt(text, { expandPromptTemplates: false });
    const last = s.messages.at(-1);
    if (last?.role === "assistant" && last.stopReason === "error")
      throw Error(last.errorMessage || "模型请求失败");
  } finally {
    signal.removeEventListener("abort", stop);
    s.dispose();
  }
}
