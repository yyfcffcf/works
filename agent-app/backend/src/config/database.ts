import { mkdirSync, mkdtempSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
export const data =
  process.env.WORKS_TEST === "1"
    ? mkdtempSync(join(tmpdir(), "works-test-")) + "/"
    : fileURLToPath(new URL("../../data/", import.meta.url));
for (const dir of ["sessions", "uploads"])
  mkdirSync(data + dir, { recursive: true });
