import { describe, it, expect, beforeEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { DeckService } from './DeckService.js';
import { getCards } from '../db/database.js';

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
  const actual = await vi.importActual('../db/database.js');
  return {
    ...actual as any,
    default: db,
    initDb: () => {}
  };
});

describe('Sufficiency Logic', () => {
  let db: Database.Database;

  beforeEach(async () => {
    const databaseModule = await import('../db/database.js');
    db = databaseModule.default;
    db.exec('DROP VIEW IF EXISTS card_usage');
    db.exec('DROP TABLE IF EXISTS deck_cards');
    db.exec('DROP TABLE IF EXISTS decks');
    db.exec('DROP TABLE IF EXISTS cards');
    db.exec('DROP TABLE IF EXISTS card_types');
    db.exec(testSchema);

    // Seed types
    db.prepare("INSERT INTO card_types (id, name) VALUES (1, 'supporter'), (2, 'item')").run();

    // Add test cards
    // 1. Pikachu: 10 owned
    db.prepare("INSERT INTO cards (id, name, type_id, total_owned) VALUES (1, 'Pikachu', 2, 10)").run();
    // 2. Charizard: 2 owned
    db.prepare("INSERT INTO cards (id, name, type_id, total_owned) VALUES (2, 'Charizard', 2, 2)").run();
    // 3. Rare Candy: 4 owned
    db.prepare("INSERT INTO cards (id, name, type_id, total_owned) VALUES (3, 'Rare Candy', 2, 4)").run();
  });

  it('should calculate OK status correctly', () => {
    const deck1 = DeckService.createDeck('Deck 1') as number;
    const deck2 = DeckService.createDeck('Deck 2') as number;
    
    // Total Pikachu needed: 3 + 4 = 7. Owned: 10. Status: OK.
    DeckService.addCardToDeck(deck1, 1, 3);
    DeckService.addCardToDeck(deck2, 1, 4);

    const cards = getCards({}, db);
    const pikachu = cards.find(c => c.id === 1);
    
    expect(pikachu?.max_needed).toBe(4);
    expect(pikachu?.cumulative_needed).toBe(7);
    expect(pikachu?.pool_status).toBe('OK');
  });

  it('should calculate Shared status correctly', () => {
    const deck1 = DeckService.createDeck('Deck 1') as number;
    const deck2 = DeckService.createDeck('Deck 2') as number;
    
    // Total Charizard needed: 2 + 1 = 3. Max needed: 2. Owned: 2. Status: Shared.
    DeckService.addCardToDeck(deck1, 2, 2);
    DeckService.addCardToDeck(deck2, 2, 1);

    const cards = getCards({}, db);
    const charizard = cards.find(c => c.id === 2);
    
    expect(charizard?.max_needed).toBe(2);
    expect(charizard?.cumulative_needed).toBe(3);
    expect(charizard?.pool_status).toBe('Shared');
  });

  it('should calculate Missing status correctly', () => {
    const deck1 = DeckService.createDeck('Deck 1') as number;
    
    // Total Charizard needed: 4. Owned: 2. Status: Missing.
    DeckService.addCardToDeck(deck1, 2, 4);

    const cards = getCards({}, db);
    const charizard = cards.find(c => c.id === 2);
    
    expect(charizard?.max_needed).toBe(4);
    expect(charizard?.cumulative_needed).toBe(4);
    expect(charizard?.pool_status).toBe('Missing');
  });

  it('should include metadata in getDeckById', () => {
    const deckId = DeckService.createDeck('Deck 1') as number;
    DeckService.addCardToDeck(deckId, 3, 4); // Rare Candy 4

    const deck = DeckService.getDeckById(deckId);
    const candy = deck?.cards.find(c => c.id === 3);
    
    expect(candy?.max_needed).toBe(4);
    expect(candy?.cumulative_needed).toBe(4);
    expect(candy?.pool_status).toBe('OK'); // Owned 4, Needed 4
  });
});
