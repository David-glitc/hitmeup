import { getDb } from "../src/lib/db";

getDb();
console.log("Database initialized at", process.env.DATABASE_PATH ?? "./data/hitmeup.db");
