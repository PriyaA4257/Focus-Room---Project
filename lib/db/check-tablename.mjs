import { pgTable, text } from "./node_modules/drizzle-orm/pg-core/index.js";

const t = pgTable("rooms", { id: text("id") });

console.log("tableName prop:", t.tableName);
console.log("_ name:", t._?.name);
console.log("_ config name:", t._?.config?.name);

const syms = Object.getOwnPropertySymbols(t);
for (const s of syms) {
  try {
    const val = t[s];
    if (typeof val === "string") console.log(s.toString(), "->", val);
  } catch {}
}
