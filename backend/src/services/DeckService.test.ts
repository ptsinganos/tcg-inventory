import { describe, it, expect, beforeEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { DeckService } from './DeckService.js';

const testSchema = `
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
    change INTEGER,
    reason TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (card_id) REFERENCES cards(id)
  );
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
  let db: any;

  beforeEach(async () => {
    const databaseModule = await import('../db/database.js');
    db = databaseModule.default;
    db.exec(testSchema);
    // Clear tables in correct order
    db.prepare('DELETE FROM transaction_logs').run();
    db.prepare('DELETE FROM deck_cards').run();
    db.prepare('DELETE FROM decks').run();
    db.prepare('DELETE FROM cards').run();

    // Add some test cards
    db.prepare('INSERT INTO cards (id, name, type, available, inDeck) VALUES (?, ?, ?, ?, ?)')
      .run(1, 'Pikachu', 'basic', 10, 0);
    db.prepare('INSERT INTO cards (id, name, type, available, inDeck) VALUES (?, ?, ?, ?, ?)')
      .run(2, 'Charizard', 'stage2', 2, 0);
  });

  it('should create a deck', () => {
    const id = DeckService.createDeck('My Deck', 'A test deck');
    expect(id).toBe(1);
    const deck = DeckService.getDeckById(1) as any;
    expect(deck?.name).toBe('My Deck');
  });

  it('should add a card to a deck and update counts', () => {
    const deckId = DeckService.createDeck('My Deck');
    DeckService.addCardToDeck(deckId as number, 1, 3);

    const card = db.prepare('SELECT available, inDeck FROM cards WHERE id = 1').get();
    expect(card.available).toBe(7);
    expect(card.inDeck).toBe(3);

    const deck = DeckService.getDeckById(deckId as number);
    expect(deck?.cards).toHaveLength(1);
    expect((deck?.cards as any[])[0].quantity).toBe(3);
  });

  it('should fail if not enough cards available', () => {
    const deckId = DeckService.createDeck('My Deck');
    expect(() => {
      DeckService.addCardToDeck(deckId as number, 2, 5);
    }).toThrow('Not enough cards available');
  });

  it('should log transactions', () => {
    const deckId = DeckService.createDeck('My Deck');
    DeckService.addCardToDeck(deckId as number, 1, 1);

    const logs = db.prepare('SELECT * FROM transaction_logs').all();
    expect(logs).toHaveLength(1);
    expect(logs[0].card_id).toBe(1);
    expect(logs[0].change).toBe(-1);
  });
});
