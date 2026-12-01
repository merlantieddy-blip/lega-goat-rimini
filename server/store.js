import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

const DATA_DIR = path.resolve(process.env.DATA_DIR || "./data");
const DB_PATH = path.join(DATA_DIR, "db.json");

const DEFAULT_DB = {
  users: [],
  players: [],
  calendar: null,
};

let pool = null;
let cachedDb = structuredClone(DEFAULT_DB);
let writeChain = Promise.resolve();

function normalizeDb(parsed) {
  return {
    users: Array.isArray(parsed?.users) ? parsed.users : [],
    players: Array.isArray(parsed?.players) ? parsed.players : [],
    calendar: parsed?.calendar || null,
  };
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readLocalFile() {
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    return structuredClone(DEFAULT_DB);
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    return normalizeDb(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

function writeLocalFile(db) {
  ensureDir();
  const tmpPath = `${DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, DB_PATH);
}

/**
 * Initialize storage: uses PostgreSQL if DATABASE_URL is configured,
 * otherwise falls back to local JSON file persistence.
 */
export async function initStore() {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    const useSsl =
      !databaseUrl.includes("localhost") &&
      !databaseUrl.includes("127.0.0.1") &&
      !databaseUrl.includes("sslmode=disable");

    pool = new Pool({
      connectionString: databaseUrl,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
    });

    await pool.query(`
      CREATE TABLE IF NOT EXISTS lgr_state (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const res = await pool.query(
      "SELECT data FROM lgr_state WHERE id = 'main' LIMIT 1"
    );
    if (res.rows.length > 0) {
      cachedDb = normalizeDb(res.rows[0].data);
    } else {
      cachedDb = structuredClone(DEFAULT_DB);
      await pool.query(
        "INSERT INTO lgr_state (id, data) VALUES ('main', $1::jsonb)",
        [JSON.stringify(cachedDb)]
      );
    }
    console.log("Storage: PostgreSQL connesso e pronto.");
  } else {
    cachedDb = readLocalFile();
    console.log(`Storage: file locale (${DB_PATH}).`);
  }
}

export function isPersistentDb() {
  return Boolean(pool);
}

export function readDb() {
  return cachedDb;
}

/**
 * Serialize mutations so concurrent requests never clobber state.
 */
export function mutateDb(updater) {
  const run = writeChain.then(async () => {
    const working = structuredClone(cachedDb);
    const result = updater(working);
    if (pool) {
      await pool.query(
        `INSERT INTO lgr_state (id, data, updated_at)
         VALUES ('main', $1::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE
         SET data = EXCLUDED.data, updated_at = NOW()`,
        [JSON.stringify(working)]
      );
    } else {
      writeLocalFile(working);
    }
    cachedDb = working;
    return result;
  });
  writeChain = run.catch(() => {});
  return run;
}
