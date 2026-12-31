import { config } from "../../config/env.ts";
import { db } from "../../database/index.ts";
import { append } from "../session/session.repository.ts";
import { prompt } from "../../core/pi/adapter.ts";
import { save } from "./agent.events.ts";
const active = new Map<string, AbortController>();
export function stop(run: string) {
  active.get(run)?.abort();
}
export async function execute(
  id: string,
  run: string,
  text: string,
  model: string,
) {
  const ctl = new AbortController();
  active.set(run, ctl);
  let answer = "",
    status = "completed";
  try {
    await prompt(
      id,
      run,
      text,
      model,
      ctl.signal,
      (e: { type?: string; text?: string }) => {
        if (e.type === "delta") answer += e.text;
        save(run, e);
      },
    );
    if (!answer) throw Error("模型未返回文字，请确认接口支持聊天和流式输出");
  } catch (err) {
    status = "failed";
    if (!ctl.signal.aborted)
      answer +=
        "\n请求失败 · " +
        String(err).replaceAll(config.key, "***").slice(0, 450);
  } finally {
    if (ctl.signal.aborted) {
      status = "cancelled";
      answer += "\n已停止";
    }
    append(id, "assistant", answer);
    db.prepare("UPDATE runs SET status=? WHERE id=?").run(status, run);
    save(run, { type: "done", status, answer });
    active.delete(run);
  }
}
