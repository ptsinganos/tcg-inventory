import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, '../../inventory.db');
const db = new Database(dbPath);

export const schema = `
  CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    regulation TEXT,
    available INTEGER DEFAULT 0,
    inDeck INTEGER DEFAULT 0,
    type TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS decks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS deck_cards (
    deck_id INTEGER,
    card_id INTEGER,
    quantity INTEGER DEFAULT 1,
    FOREIGN KEY (deck_id) REFERENCES decks(id),
    FOREIGN KEY (card_id) REFERENCES cards(id),
    PRIMARY KEY (deck_id, card_id)
  );
`;

export const initDb = (dbInstance = db) => {
  dbInstance.exec(schema);
};

export default db;
