import { db } from "../../database/index.ts";
const pending = new Map<string, (ok: boolean) => void>();
export function settle(id: string, ok: boolean) {
  return pending.get(id)?.(ok);
}
export function request(
  run: string,
  command: string,
  signal: AbortSignal,
  emit: (e: object) => void,
) {
  return new Promise<boolean>((resolve) => {
    const id = crypto.randomUUID();
    db.prepare("INSERT INTO approvals VALUES(?,?,?,'pending')").run(
      id,
      run,
      command,
    );
    const stop = () => settle(id, false);
    const timer = setTimeout(stop, 120000);
    pending.set(id, (ok) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
      pending.delete(id);
      db.prepare("UPDATE approvals SET status=? WHERE id=?").run(
        ok ? "allowed" : "denied",
        id,
      );
      emit({ type: "decision", id, ok });
      resolve(ok);
    });
    emit({ type: "approval", id, command });
    signal.addEventListener("abort", stop, { once: true });
    if (signal.aborted) stop();
  });
}
