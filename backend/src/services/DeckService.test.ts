import { describe, it, expect, beforeEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { DeckService } from './DeckService.js';
import { Card } from '../../../shared/types.js';

const testSchema = `
  CREATE TABLE IF NOT EXISTS card_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
  );
  CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    regulation TEXT,
    total_owned INTEGER DEFAULT 0,
    available INTEGER DEFAULT 0,
    inDeck INTEGER DEFAULT 0,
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
`;

// Mock the database for tests
vi.mock('../db/database.js', async () => {
  const db = new Database(':memory:');
  return {
    default: db,
    initDb: () => {},
    getCards: () => [],
    __esModule: true
  };
});

describe('DeckService', () => {
  let db: Database.Database;

  beforeEach(async () => {
    const databaseModule = await import('../db/database.js');
    db = databaseModule.default;
    db.exec(testSchema);
    // Clear tables in correct order
    db.prepare('DELETE FROM transaction_logs').run();
    db.prepare('DELETE FROM deck_cards').run();
    db.prepare('DELETE FROM decks').run();
    db.prepare('DELETE FROM cards').run();
    db.prepare('DELETE FROM card_types').run();

    // Seed types
    db.prepare("INSERT INTO card_types (id, name) VALUES (1, 'supporter'), (2, 'item'), (3, 'energy')").run();

    // Add some test cards
    db.prepare('INSERT INTO cards (id, name, type_id, total_owned, available, inDeck) VALUES (?, ?, ?, ?, ?, ?)')
      .run(1, 'Pikachu', 2, 10, 10, 0);
    db.prepare('INSERT INTO cards (id, name, type_id, total_owned, available, inDeck) VALUES (?, ?, ?, ?, ?, ?)')
      .run(2, 'Charizard', 2, 2, 2, 0);
    db.prepare('INSERT INTO cards (id, name, type_id, total_owned, available, inDeck) VALUES (?, ?, ?, ?, ?, ?)')
      .run(3, 'Fire Energy', 3, 100, 100, 0);
  });

  it('should create a deck', () => {
    const id = DeckService.createDeck('My Deck', 'A test deck') as number;
    expect(id).toBe(1);
    const deck = DeckService.getDeckById(1);
    expect(deck?.name).toBe('My Deck');
  });

  it('should add a card to a deck without updating inventory counts', () => {
    const deckId = DeckService.createDeck('My Deck') as number;
    DeckService.addCardToDeck(deckId, 1, 3);

    const card = db.prepare('SELECT available, inDeck, total_owned FROM cards WHERE id = 1').get() as { available: number; inDeck: number; total_owned: number };
    // Counts should remain unchanged in the Shared Resource Pool model
    expect(card.available).toBe(10);
    expect(card.inDeck).toBe(0);
    expect(card.total_owned).toBe(10);

    const deck = DeckService.getDeckById(deckId);
    expect(deck?.cards).toHaveLength(1);
    expect(deck?.cards[0].quantity).toBe(3);
  });

  it('should NOT fail even if not enough cards available (Shared Resource Pool model)', () => {
    const deckId = DeckService.createDeck('My Deck') as number;
    // Should succeed now even if quantity > available
    DeckService.addCardToDeck(deckId, 2, 3);
    
    const deck = DeckService.getDeckById(deckId);
    expect(deck?.cards).toHaveLength(1);
    expect(deck?.cards[0].quantity).toBe(3);
  });

  it('should enforce max 4 copies for all cards (including special energies)', () => {
    const deckId = DeckService.createDeck('My Deck') as number;
    
    // Test for item card
    DeckService.addCardToDeck(deckId, 1, 3);
    expect(() => {
      DeckService.addCardToDeck(deckId, 1, 2);
    }).toThrow('Cannot have more than 4 copies of "Pikachu"');

    // Test for energy card (special energy)
    DeckService.addCardToDeck(deckId, 3, 3);
    expect(() => {
      DeckService.addCardToDeck(deckId, 3, 2);
    }).toThrow('Cannot have more than 4 copies of "Fire Energy"');
  });

  it('should enforce max 60 cards total', () => {
    const deckId = DeckService.createDeck('My Deck') as number;
    
    // Add 15 different cards (4 copies each) to reach 60
    for (let i = 1; i <= 15; i++) {
      const id = i + 10; // Use IDs that won't clash
      db.prepare('INSERT INTO cards (id, name, type_id, total_owned, available, inDeck) VALUES (?, ?, ?, ?, ?, ?)')
        .run(id, `Card ${i}`, 2, 4, 4, 0);
      DeckService.addCardToDeck(deckId, id, 4);
    }

    // Try adding one more
    expect(() => {
      DeckService.addCardToDeck(deckId, 1, 1);
    }).toThrow('Deck cannot exceed 60 cards');
  });

  it('should NOT log transactions for deck operations', () => {
    const deckId = DeckService.createDeck('My Deck') as number;
    DeckService.addCardToDeck(deckId, 1, 1);

    const logs = db.prepare('SELECT * FROM transaction_logs').all();
    expect(logs).toHaveLength(0);
  });
});
