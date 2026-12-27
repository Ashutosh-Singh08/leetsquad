// Runs a real PostgreSQL from node_modules, for machines without Docker.
// Connection details come from DATABASE_URL; data lives in .data/postgres.
import "dotenv/config";
import { existsSync } from "node:fs";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env first.");
  process.exit(1);
}

const url = new URL(process.env.DATABASE_URL);
const port = Number(url.port || 5432);
const database = url.pathname.slice(1);
const databaseDir = path.resolve(".data/postgres");

const pg = new EmbeddedPostgres({
  databaseDir,
  port,
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  persistent: true,
  // Without this, Windows would create a WIN1252 cluster.
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

if (!existsSync(path.join(databaseDir, "PG_VERSION"))) await pg.initialise();
await pg.start();

const client = pg.getPgClient();
await client.connect();
const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [database]);
await client.end();
if (!rowCount) await pg.createDatabase(database);

console.log(`PostgreSQL is ready on port ${port}, database "${database}". Press Ctrl+C to stop.`);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await pg.stop();
    process.exit(0);
  });
}
