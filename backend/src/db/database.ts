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
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS deck_cards (
    deck_id INTEGER,
    card_id INTEGER,
    quantity INTEGER DEFAULT 1,
    FOREIGN KEY (deck_id) REFERENCES decks(id),
    FOREIGN KEY (card_id) REFERENCES cards(id),
    PRIMARY KEY (deck_id, card_id)
  );

  CREATE TABLE IF NOT EXISTS transaction_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id INTEGER,
    change INTEGER, -- positive for addition, negative for removal
    reason TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (card_id) REFERENCES cards(id)
  );
`;

export const initDb = (dbInstance = db) => {
  dbInstance.exec(schema);
};

export const getCards = (filters: { type?: string, regulation?: string, name?: string, limit?: number, offset?: number }, dbInstance = db) => {
  let query = 'SELECT * FROM cards WHERE 1=1';
  const params: any[] = [];
  if (filters.type) {
    query += ' AND type = ?';
    params.push(filters.type);
  }
  if (filters.regulation) {
    query += ' AND regulation = ?';
    params.push(filters.regulation);
  }
  if (filters.name) {
    query += ' AND name LIKE ?';
    params.push(`%${filters.name}%`);
  }
  
  if (filters.limit !== undefined) {
    query += ' LIMIT ?';
    params.push(filters.limit);
    if (filters.offset !== undefined) {
      query += ' OFFSET ?';
      params.push(filters.offset);
    }
  }
  
  return dbInstance.prepare(query).all(...params);
};

export const createCard = (card: { name: string, type: string, regulation: string, available: number }) => {
  const stmt = db.prepare(`
    INSERT INTO cards (name, type, regulation, available, inDeck)
    VALUES (?, ?, ?, ?, 0)
  `);
  const result = stmt.run(card.name, card.type, card.regulation, card.available);
  return result.lastInsertRowid;
};

export default db;
