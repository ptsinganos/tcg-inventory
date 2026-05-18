import Database from 'better-sqlite3';
import { CONFIG } from '../config.js';
import { TransactionService } from '../services/TransactionService.js';
import { Card } from '../../../shared/types.js';

const db = new Database(CONFIG.DATABASE_PATH);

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
    type TEXT DEFAULT 'inventory', -- 'inventory' or 'deck'
    change INTEGER, -- positive for addition, negative for removal
    reason TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (card_id) REFERENCES cards(id)
  );
`;

export const initDb = (dbInstance = db) => {
  dbInstance.exec(schema);
  // Migration: add type column if it doesn't exist
  try {
    dbInstance.prepare("ALTER TABLE transaction_logs ADD COLUMN type TEXT DEFAULT 'inventory'").run();
  } catch (e) {
    // Column already exists
  }
};

export const getCards = (filters: { type?: string, regulation?: string, name?: string, limit?: number, offset?: number }, dbInstance = db) => {
  let query = 'SELECT * FROM cards WHERE 1=1';
  const params: (string | number)[] = [];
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
  
  return dbInstance.prepare(query).all(...params) as Card[];
};

export const createCard = (card: { name: string, type: string, regulation?: string, available: number }, dbInstance = db) => {
  const stmt = dbInstance.prepare(`
    INSERT INTO cards (name, type, regulation, available, inDeck)
    VALUES (?, ?, ?, ?, 0)
  `);
  const result = stmt.run(card.name, card.type, card.regulation || 'G', card.available);
  const cardId = result.lastInsertRowid as number;
  
  TransactionService.logTransaction(cardId, card.available, `Initial creation: ${card.name}`, 'inventory', dbInstance);
  
  return cardId;
};

export const updateCard = (id: number, updates: Partial<{ name: string, type: string, regulation: string, available: number, change: number }>, dbInstance = db) => {
  const current = dbInstance.prepare('SELECT * FROM cards WHERE id = ?').get(id) as Card | undefined;
  if (!current) throw new Error(`Card with ID ${id} not found`);

  // Handle relative change if provided
  if (updates.change !== undefined) {
    updates.available = current.available + updates.change;
    delete updates.change;
  }

  const keys = Object.keys(updates);
  if (keys.length === 0) return;

  const fields = keys.map(k => `${k} = ?`).join(', ');
  const values = Object.values(updates);
  
  const stmt = dbInstance.prepare(`UPDATE cards SET ${fields} WHERE id = ?`);
  stmt.run(...values, id);

  if (updates.available !== undefined) {
    const diff = updates.available - current.available;
    if (diff !== 0) {
      TransactionService.logTransaction(id, diff, `Update for ${current.name} (ID: ${id})`, 'inventory', dbInstance);
    }
  }
};

export default db;
