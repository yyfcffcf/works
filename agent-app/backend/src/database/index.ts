import { DatabaseSync } from "node:sqlite";
import { data } from "../config/database.ts";
import { schema } from "./schema.ts";
export const db = new DatabaseSync(data + "agent.db");
db.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;");
db.exec(schema);
