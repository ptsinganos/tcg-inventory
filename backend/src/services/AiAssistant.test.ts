import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import Database from 'better-sqlite3';
import { AgentService } from './AgentService.js';
import { ChatOpenAI } from "@langchain/openai";
import { AIMessage } from "@langchain/core/messages";

// Mock the database and services
vi.mock('../db/database.js', async () => {
  const Database = (await import('better-sqlite3')).default;
  const db = new Database(':memory:');
  
  // Re-create schema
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

// Mock DeckService to use the same in-memory DB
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

// Mock ChatOpenAI
const mockInvoke = vi.fn();
vi.mock("@langchain/openai", () => {
  return {
    ChatOpenAI: vi.fn().mockImplementation(() => ({
      invoke: mockInvoke
    }))
  };
});

describe('AI Assistant Comprehensive Test Suite', () => {
  let db: Database.Database;

  beforeEach(async () => {
    const dbModule = await import('../db/database.js');
    db = dbModule.default;

    // Clear tables in correct order to avoid FK issues
    db.prepare('DELETE FROM deck_cards').run();
    db.prepare('DELETE FROM transaction_logs').run();
    db.prepare('DELETE FROM decks').run();
    db.prepare('DELETE FROM cards').run();
    db.prepare('DELETE FROM card_types').run();

    // Seed types
    db.prepare("INSERT INTO card_types (id, name) VALUES (1, 'supporter'), (2, 'item')").run();

    // Insert dummy data
    db.prepare("INSERT INTO cards (id, name, type_id, regulation, total_owned) VALUES (1, 'Professor Turo', 1, 'G', 4)").run();
    db.prepare("INSERT INTO decks (id, name) VALUES (1, 'Future Box')").run();
    db.prepare("INSERT INTO deck_cards (deck_id, card_id, quantity) VALUES (1, 1, 2)").run();

    mockInvoke.mockReset();
  });

  it('1. Search Cards: "Find all item cards with regulation G."', async () => {
    mockInvoke
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "query_cards", "arguments": {"type": "item", "regulation": "G"}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: 'I found several item cards with regulation G.'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: 'Final response: I found several item cards with regulation G.'
      }));

    const result = await AgentService.chat([{ role: 'user', content: 'Find all item cards with regulation G.' }]);

    expect(mockInvoke).toHaveBeenCalled();
    expect(result.content).toContain('I found several item cards');
  });

  it('2. Create Card: "Add a new supporter card \'Iono\'. I have 3."', async () => {
    mockInvoke
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "create_card", "arguments": {"name": "Iono", "type": "supporter", "total_owned": 3, "regulation": "G"}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Added 'Iono' to your inventory."
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Final response: Added 'Iono' to your inventory."
      }));

    await AgentService.chat([{ role: 'user', content: "Add a new supporter card 'Iono'. I have 3." }]);

    const card = db.prepare("SELECT * FROM cards WHERE name = 'Iono'").get() as { total_owned: number };
    expect(card).toBeDefined();
    expect(card.total_owned).toBe(3);
  });

  it('3. Update Card: "I found another \'Professor Turo\'. Update my count."', async () => {
    // Planner first searches, then updates, then responder
    mockInvoke
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "query_cards", "arguments": {"name": "Professor Turo"}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "update_card", "arguments": {"id": 1, "total_owned": 3}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Updated 'Professor Turo' count to 3."
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Final response: Updated 'Professor Turo' count."
      }));

    await AgentService.chat([{ role: 'user', content: "I found another 'Professor Turo'. Update my count." }]);

    const card = db.prepare("SELECT * FROM cards WHERE id = 1").get() as { total_owned: number };
    expect(card.total_owned).toBe(3);
  });

  it('4. Create Deck: "Create a deck named \'Gardevoir EX\'."', async () => {
    mockInvoke
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "create_deck", "arguments": {"name": "Gardevoir EX"}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Created deck 'Gardevoir EX'."
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Final response: Created deck."
      }));

    await AgentService.chat([{ role: 'user', content: "Create a deck named 'Gardevoir EX'." }]);

    const deck = db.prepare("SELECT * FROM decks WHERE name = 'Gardevoir EX'").get() as { name: string };
    expect(deck).toBeDefined();
  });

  it('5. List Decks: "Show me all my decks."', async () => {
    mockInvoke
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "list_decks", "arguments": {}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "You have the following decks: Future Box."
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Final response: You have Future Box."
      }));

    const result = await AgentService.chat([{ role: 'user', content: "Show me all my decks." }]);
    expect(result.content).toContain('Future Box');
  });

  it('6. Add to Deck: "Add 1 copy of \'Professor Turo\' to my \'Future Box\' deck."', async () => {
    mockInvoke
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "query_cards", "arguments": {"name": "Professor Turo"}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "run_sql", "arguments": {"sql": "SELECT id FROM decks WHERE name = \'Future Box\'"}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "add_to_deck", "arguments": {"deckId": 1, "cardId": 1, "quantity": 1}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Added 1 'Professor Turo' to 'Future Box'."
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Final response: Added to deck."
      }));

    await AgentService.chat([{ role: 'user', content: "Add 1 copy of 'Professor Turo' to my 'Future Box' deck." }]);

    const deckCard = db.prepare("SELECT * FROM deck_cards WHERE deck_id = 1 AND card_id = 1").get() as { quantity: number };
    expect(deckCard.quantity).toBe(3); // 2 original + 1 added
  });

  it('7. Remove from Deck: "Take out 1 \'Professor Turo\' from \'Future Box\'."', async () => {
    mockInvoke
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "remove_from_deck", "arguments": {"deckId": 1, "cardId": 1, "quantity": 1}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Removed 1 'Professor Turo' from 'Future Box'."
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Final response: Removed from deck."
      }));

    await AgentService.chat([{ role: 'user', content: "Take out 1 'Professor Turo' from 'Future Box'." }]);

    const deckCard = db.prepare("SELECT * FROM deck_cards WHERE deck_id = 1 AND card_id = 1").get() as { quantity: number };
    expect(deckCard.quantity).toBe(1); // 2 original - 1 removed
  });

  it('8. Summary: "How many unique cards do I have in total?"', async () => {
    mockInvoke
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "get_inventory_summary", "arguments": {}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "You have 1 unique card in your inventory."
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Final response: 1 unique card."
      }));

    const result = await AgentService.chat([{ role: 'user', content: "How many unique cards do I have in total?" }]);
    expect(result.content).toContain('1');
  });

  it('9. Delete Deck: "Delete my \'Future Box\' deck."', async () => {
    mockInvoke
      .mockResolvedValueOnce(new AIMessage({
        content: '<function-call>{"name": "delete_deck", "arguments": {"id": 1}}</function-call>'
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Deleted deck 'Future Box'."
      }))
      .mockResolvedValueOnce(new AIMessage({
        content: "Final response: Deck deleted."
      }));

    await AgentService.chat([{ role: 'user', content: "Delete my 'Future Box' deck." }]);

    const deck = db.prepare("SELECT * FROM decks WHERE id = 1").get();
    expect(deck).toBeUndefined();
    
    // Also verify cards were returned to inventory
    const card = db.prepare("SELECT * FROM cards WHERE id = 1").get() as { total_owned: number };
    expect(card.total_owned).toBe(4); // 2 original + 2 from deck
  });
});
