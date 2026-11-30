import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve(process.env.DATA_DIR || "./data");
const DB_PATH = path.join(DATA_DIR, "db.json");

const DEFAULT_DB = {
  users: [],
  players: [],
  calendar: null,
};

let writeChain = Promise.resolve();

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readDb() {
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    return structuredClone(DEFAULT_DB);
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      players: Array.isArray(parsed.players) ? parsed.players : [],
      calendar: parsed.calendar || null,
    };
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

export function writeDb(db) {
  ensureDir();
  const tmpPath = `${DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, DB_PATH);
}

/**
 * Serialize mutations so concurrent requests never clobber db.json.
 */
export function mutateDb(updater) {
  const run = writeChain.then(() => {
    const db = readDb();
    const result = updater(db);
    writeDb(db);
    return result;
  });
  writeChain = run.catch(() => {});
  return run;
}
