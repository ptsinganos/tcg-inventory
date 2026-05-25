import Database from 'better-sqlite3';
import { CONFIG } from '../config.js';
import { TransactionService } from '../services/TransactionService.js';
import { Card } from '../../../shared/types.js';

const db = new Database(CONFIG.DATABASE_PATH);

export const schema = `
  CREATE TABLE IF NOT EXISTS card_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    regulation TEXT,
    total_owned INTEGER DEFAULT 0,
    type TEXT,
    type_id INTEGER,
    FOREIGN KEY (type_id) REFERENCES card_types(id)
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

  CREATE VIEW IF NOT EXISTS card_usage AS
  SELECT 
      card_id,
      MAX(quantity) as max_needed,
      SUM(quantity) as cumulative_needed
  FROM deck_cards
  GROUP BY card_id;
`;

export const initDb = (dbInstance = db) => {
  dbInstance.exec(schema);

  // Seed card_types if empty
  const typeCount = (dbInstance.prepare("SELECT COUNT(*) as count FROM card_types").get() as any).count;
  if (typeCount === 0) {
    const seedTypes = ['supporter', 'item', 'stadium', 'energy', 'tool'];
    const insertType = dbInstance.prepare("INSERT INTO card_types (name) VALUES (?)");
    seedTypes.forEach(t => insertType.run(t));
  }

  const cardCols = dbInstance.prepare("PRAGMA table_info(cards)").all() as any[];

  // Phase 5 Migration: Add type_id to cards and migrate from type
  const hasTypeId = cardCols.some(c => c.name === 'type_id');
  if (!hasTypeId) {
    try {
      dbInstance.prepare("ALTER TABLE cards ADD COLUMN type_id INTEGER REFERENCES card_types(id)").run();
    } catch (e) {
      // Might already exist if schema exec did it
    }
  }

  // Populate type_id from type string if type_id is null
  const cardsWithoutTypeId = (dbInstance.prepare("SELECT COUNT(*) as count FROM cards WHERE type_id IS NULL").get() as any).count;
  if (cardsWithoutTypeId > 0) {
    try {
      dbInstance.prepare(`
        UPDATE cards 
        SET type_id = (SELECT id FROM card_types WHERE name = cards.type)
        WHERE type_id IS NULL AND type IS NOT NULL
      `).run();
      console.log('Database Migration: Successfully populated type_id from type column');
    } catch (e) {
      console.error('Database Migration Error (type_id population):', e);
    }
  }

  // Migration: add type column if it doesn't exist (Legacy)
  try {
    dbInstance.prepare("ALTER TABLE transaction_logs ADD COLUMN type TEXT DEFAULT 'inventory'").run();
  } catch (e) {
    // Column already exists
  }

  // Phase 1 Migration: Add total_owned to cards
  const hasTotalOwned = cardCols.some(c => c.name === 'total_owned');

  if (!hasTotalOwned) {
    try {
      dbInstance.prepare("ALTER TABLE cards ADD COLUMN total_owned INTEGER DEFAULT 0").run();
      // Consolidate available + inDeck into total_owned if they exist
      const hasAvailable = cardCols.some(c => c.name === 'available');
      const hasInDeck = cardCols.some(c => c.name === 'inDeck');
      if (hasAvailable && hasInDeck) {
        dbInstance.prepare("UPDATE cards SET total_owned = available + inDeck").run();
      } else if (hasAvailable) {
        dbInstance.prepare("UPDATE cards SET total_owned = available").run();
      }
      console.log('Database Migration: Successfully consolidated available/inDeck into total_owned');
    } catch (e) {
      console.error('Database Migration Error:', e);
    }
  }

  // Phase 4 Migration: Remove available and inDeck
  if (cardCols.some(c => c.name === 'available')) {
    try {
      dbInstance.prepare("ALTER TABLE cards DROP COLUMN available").run();
      console.log('Database Migration: Dropped available column');
    } catch (e) {
      console.error('Failed to drop available column (might be handled by schema recreation if old SQLite):', e);
    }
  }
  if (cardCols.some(c => c.name === 'inDeck')) {
    try {
      dbInstance.prepare("ALTER TABLE cards DROP COLUMN inDeck").run();
      console.log('Database Migration: Dropped inDeck column');
    } catch (e) {
      console.error('Failed to drop inDeck column:', e);
    }
  }

  // Phase 6 Migration: Remove type column from cards
  if (cardCols.some(c => c.name === 'type')) {
    try {
      dbInstance.prepare("ALTER TABLE cards DROP COLUMN type").run();
      console.log('Database Migration: Dropped type column');
    } catch (e) {
      console.error('Failed to drop type column:', e);
    }
  }

  // Re-create view to ensure it's up to date if schema changed
  dbInstance.exec(`
    DROP VIEW IF EXISTS card_usage;
    CREATE VIEW card_usage AS
    SELECT 
        card_id,
        MAX(quantity) as max_needed,
        SUM(quantity) as cumulative_needed
    FROM deck_cards
    GROUP BY card_id;
  `);
};

export const getCards = (filters: { type?: string, regulation?: string, name?: string, pool_status?: string, limit?: number, offset?: number }, dbInstance = db) => {
  let query = `
    SELECT * FROM (
      SELECT 
        c.id,
        c.name,
        c.regulation,
        c.total_owned,
        ct.name as type,
        c.type_id,
        IFNULL(u.max_needed, 0) as max_needed,
        IFNULL(u.cumulative_needed, 0) as cumulative_needed,
        CASE 
          WHEN c.total_owned >= IFNULL(u.cumulative_needed, 0) THEN 'OK'
          WHEN c.total_owned >= IFNULL(u.max_needed, 0) THEN 'Shared'
          ELSE 'Missing'
        END as pool_status
      FROM cards c
      LEFT JOIN card_types ct ON c.type_id = ct.id
      LEFT JOIN card_usage u ON c.id = u.card_id
    )
    WHERE 1=1
  `;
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
  if (filters.pool_status) {
    query += ' AND pool_status = ?';
    params.push(filters.pool_status);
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

export const createCard = (card: { name: string, type?: string, type_id?: number, regulation?: string, total_owned?: number }, dbInstance = db) => {
  const total = card.total_owned ?? 0;
  
  let typeId = card.type_id;
  if (!typeId && card.type) {
    const res = dbInstance.prepare("SELECT id FROM card_types WHERE name = ?").get(card.type) as any;
    if (res) typeId = res.id;
  }

  if (!typeId) throw new Error(`Invalid card type: ${card.type}`);

  const stmt = dbInstance.prepare(`
    INSERT INTO cards (name, type_id, regulation, total_owned)
    VALUES (?, ?, ?, ?)
  `);
  const result = stmt.run(card.name, typeId, card.regulation || 'G', total);
  const cardId = result.lastInsertRowid as number;
  
  TransactionService.logTransaction(cardId, total, `Initial creation: ${card.name}`, 'inventory', dbInstance);
  
  return cardId;
};

export const updateCard = (id: number, updates: Partial<{ name: string, type: string, type_id: number, regulation: string, total_owned: number, change: number }>, dbInstance = db) => {
  const current = dbInstance.prepare('SELECT * FROM cards WHERE id = ?').get(id) as Card | undefined;
  if (!current) throw new Error(`Card with ID ${id} not found`);

  // Map type name to type_id if provided
  if (updates.type && !updates.type_id) {
    const res = dbInstance.prepare("SELECT id FROM card_types WHERE name = ?").get(updates.type) as any;
    if (res) {
      updates.type_id = res.id;
      delete updates.type;
    } else {
      throw new Error(`Invalid card type: ${updates.type}`);
    }
  }

  // Handle relative change if provided
  if (updates.change !== undefined) {
    updates.total_owned = (current.total_owned || 0) + updates.change;
    delete updates.change;
  }

  const keys = Object.keys(updates);
  if (keys.length === 0) return;

  const fields = keys.map(k => `${k} = ?`).join(', ');
  const values = Object.values(updates);
  
  const stmt = dbInstance.prepare(`UPDATE cards SET ${fields} WHERE id = ?`);
  stmt.run(...values, id);

  if (updates.total_owned !== undefined) {
    const diff = updates.total_owned - (current.total_owned || 0);
    if (diff !== 0) {
      TransactionService.logTransaction(id, diff, `Update for ${current.name} (ID: ${id})`, 'inventory', dbInstance);
    }
  }
};

export default db;
