import { pgTable, text, boolean } from "./node_modules/drizzle-orm/pg-core/index.js";
import { eq, and } from "./node_modules/drizzle-orm/index.js";

const t = pgTable("rooms", { id: text("id"), isPrivate: boolean("is_private") });
const cond = eq(t.id, "abc123");

const chunks = cond.queryChunks;
console.log("chunk count:", chunks.length);
for (let i = 0; i < chunks.length; i++) {
  const c = chunks[i];
  console.log(`\nchunk[${i}] type:`, typeof c, c?.constructor?.name);
  if (typeof c === "object" && c !== null) {
    console.log("  keys:", Object.keys(c));
    const syms = Object.getOwnPropertySymbols(c);
    for (const s of syms) {
      try {
        const v = c[s];
        if (typeof v === "string") console.log("  sym", s.toString(), "->", v);
      } catch {}
    }
    // Check for known props
    if (c.name !== undefined) console.log("  .name:", c.name);
    if (c.value !== undefined) console.log("  .value:", c.value);
    if (c.encoder !== undefined) console.log("  .encoder:", c.encoder?.constructor?.name);
  } else {
    console.log("  value:", c);
  }
}
