import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
    // Supabase poolers present a cert that Node does not trust by default.
    ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
  },
});
