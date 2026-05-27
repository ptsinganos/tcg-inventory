import { describe, it, expect, beforeEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { AgentService } from './AgentService.js';
import { CONFIG } from '../config.js';

/**
 * Integration test for AI Assistant using REAL LLM and MOCKED DB.
 * Requires OpenAI-compatible LLM server running at http://localhost:8000
 */
describe('AI Assistant Live LLM Integration (Real Model + Mocked DB)', () => {
  let db: any;

  // Ensure config points to the live model
  CONFIG.LLM_API_URL = 'http://localhost:8000/v1';
  CONFIG.LLM_API_KEY = 'no-key';
  CONFIG.MODEL_NAME = 'Qwen/Qwen2.5-Coder-7B-Instruct-GPTQ-Int4';

  // Mock the database module to use an in-memory instance
  vi.mock('../db/database.js', async () => {
    const Database = (await import('better-sqlite3')).default;
    const db = new Database(':memory:');
    
    db.exec(`
      CREATE TABLE IF NOT EXISTS card_types (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL
      );

      CREATE TABLE IF NOT EXISTS cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        regulation TEXT,
        total_owned INTEGER DEFAULT 0,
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
        type TEXT DEFAULT 'inventory',
        change INTEGER,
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
    `);

    return {
      default: db,
      getCards: (filters: any) => {
        let query = 'SELECT c.*, ct.name as type FROM cards c LEFT JOIN card_types ct ON c.type_id = ct.id WHERE 1=1';
        const params: any[] = [];
        if (filters.type) {
          query += ' AND ct.name = ?';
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
        return db.prepare(query).all(...params);
      },
      createCard: (card: any) => {
        let typeId = card.type_id;
        if (!typeId && card.type) {
          const res = db.prepare("SELECT id FROM card_types WHERE name = ?").get(card.type) as any;
          if (res) typeId = res.id;
          else {
            const insertRes = db.prepare("INSERT INTO card_types (name) VALUES (?)").run(card.type);
            typeId = insertRes.lastInsertRowid;
          }
        }
        const stmt = db.prepare('INSERT INTO cards (name, type_id, regulation, total_owned) VALUES (?, ?, ?, ?)');
        const result = stmt.run(card.name, typeId, card.regulation || 'G', card.total_owned);
        return result.lastInsertRowid;
      },
      updateCard: (id: number, updates: any) => {
        const keys = Object.keys(updates);
        const fields = keys.map(k => `${k} = ?`).join(', ');
        const values = Object.values(updates);
        db.prepare(`UPDATE cards SET ${fields} WHERE id = ?`).run(...values, id);
      },
      initDb: vi.fn()
    };
  });

  // Also mock DeckService to use the same in-memory DB
  vi.mock('./DeckService.js', async () => {
    const dbModule = (await import('../db/database.js')) as any;
    const db = dbModule.default;
    
    return {
      DeckService: {
        getAllDecks: () => db.prepare('SELECT * FROM decks').all(),
        getDeckById: (id: number) => {
          const deck = db.prepare('SELECT * FROM decks WHERE id = ?').get(id);
          if (!deck) return null;
          const cards = db.prepare('SELECT * FROM deck_cards WHERE deck_id = ?').all(id);
          return { ...deck, cards };
        },
        createDeck: (name: string, description?: string) => {
          const stmt = db.prepare('INSERT INTO decks (name, description) VALUES (?, ?)');
          const result = stmt.run(name, description);
          return result.lastInsertRowid;
        },
        addCardToDeck: (deckId: number, cardId: number, quantity: number) => {
          db.prepare(`
            INSERT INTO deck_cards (deck_id, card_id, quantity) 
            VALUES (?, ?, ?)
            ON CONFLICT(deck_id, card_id) DO UPDATE SET quantity = quantity + ?
          `).run(deckId, cardId, quantity, quantity);
        },
        removeCardFromDeck: (deckId: number, cardId: number, quantity: number) => {
          const current = db.prepare('SELECT quantity FROM deck_cards WHERE deck_id = ? AND card_id = ?').get(deckId, cardId) as any;
          if (!current) return;
          if (current.quantity <= quantity) {
            db.prepare('DELETE FROM deck_cards WHERE deck_id = ? AND card_id = ?').run(deckId, cardId);
          } else {
            db.prepare('UPDATE deck_cards SET quantity = quantity - ? WHERE deck_id = ? AND card_id = ?').run(quantity, deckId, cardId);
          }
        },
        deleteDeck: (id: number) => {
          db.prepare('DELETE FROM deck_cards WHERE deck_id = ?').run(id);
          db.prepare('DELETE FROM decks WHERE id = ?').run(id);
        }
      }
    };
  });

  beforeEach(async () => {
    const dbModule = await import('../db/database.js');
    db = dbModule.default;
    
    // Clear tables
    db.prepare('DELETE FROM deck_cards').run();
    db.prepare('DELETE FROM transaction_logs').run();
    db.prepare('DELETE FROM decks').run();
    db.prepare('DELETE FROM cards').run();
    db.prepare('DELETE FROM card_types').run();

    // Seed basic data
    db.prepare("INSERT INTO card_types (id, name) VALUES (1, 'supporter'), (2, 'item')").run();
    db.prepare("INSERT INTO cards (id, name, type_id, regulation, total_owned) VALUES (1, 'Professor Turo', 1, 'G', 4)").run();
    db.prepare("INSERT INTO decks (id, name) VALUES (1, 'Future Box')").run();
  });

  it('should search for cards using live LLM', async () => {
    const result = await AgentService.chat([{ role: 'user', content: 'Search for Professor Turo cards.' }]);
    
    expect(result.content).toBeDefined();
    const content = typeof result.content === 'string' ? result.content.toLowerCase() : '';
    expect(content).toContain('turo');
  }, 30000);

  it('should create a new card via live LLM', async () => {
    await AgentService.chat([{ role: 'user', content: "Add a new supporter card 'Iono' with 3 copies." }]);
    
    const card = db.prepare(`
      SELECT c.*, ct.name as type 
      FROM cards c 
      JOIN card_types ct ON c.type_id = ct.id 
      WHERE c.name = 'Iono'
    `).get() as any;
    expect(card).toBeDefined();
    expect(card.total_owned).toBe(3);
    expect(card.type).toBe('supporter');
  }, 30000);

  it('should create a deck via live LLM', async () => {
    await AgentService.chat([{ role: 'user', content: "Create a new deck called 'Gardevoir EX'." }]);
    
    const deck = db.prepare("SELECT * FROM decks WHERE name = 'Gardevoir EX'").get();
    expect(deck).toBeDefined();
  }, 30000);

  it('should add a card to a deck via live LLM (multi-step)', async () => {
    // Verify deck exists before interaction
    const deck = db.prepare("SELECT * FROM decks WHERE name = 'Future Box'").get();
    expect(deck).toBeDefined();
    
    // This requires the LLM to search for the card ID first (or at least handle the add if it feels confident)
    // The AgentService system prompt instructs it to search if IDs are unknown.
    const result = await AgentService.chat([{ role: 'user', content: "Add 2 copies of 'Professor Turo' to my 'Future Box' deck." }]);
    console.log('Result from AgentService: ', result);
    
    const deckCard = db.prepare(`
      SELECT dc.* FROM deck_cards dc 
      JOIN cards c ON dc.card_id = c.id 
      JOIN decks d ON dc.deck_id = d.id 
      WHERE c.name = 'Professor Turo' AND d.name = 'Future Box'
    `).get();
    
    expect(deckCard).toBeDefined();
    expect(deckCard.quantity).toBe(2);
  }, 45000);

  it('should handle complex natural language queries', async () => {
    const result = await AgentService.chat([{ role: 'user', content: 'How many decks do I have and what are their names?' }]);
    
    const content = typeof result.content === 'string' ? result.content.toLowerCase() : '';
    expect(content).toContain('future box');
    const hasOne = content.includes('1') || content.includes('one');
    expect(hasOne).toBe(true);
  }, 30000);
});
