import { describe, it, expect, beforeEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { replaceInventory, importCards } from './importCsv.js';
import fs from 'fs';
import { initDb } from '../db/database.js';

// Mock fs
vi.mock('fs');

describe('Dependency-aware Inventory Replacement', () => {
  let db: any;

  beforeEach(() => {
    db = new Database(':memory:');
    initDb(db);
    vi.clearAllMocks();
  });

  it('should replace cards while preserving decks and re-linking', () => {
    // 1. Initial Setup: Create a card and a deck
    const initialCardId = db.prepare(`
      INSERT INTO cards (name, regulation, available, inDeck, type)
      VALUES (?, ?, ?, ?, ?)
    `).run('Professor Sada\'s Vitality', 'G', 4, 2, 'supporter').lastInsertRowid;

    const deckId = db.prepare(`
      INSERT INTO decks (name, description)
      VALUES (?, ?)
    `).run('Sada Deck', 'Test deck').lastInsertRowid;

    db.prepare(`
      INSERT INTO deck_cards (deck_id, card_id, quantity)
      VALUES (?, ?, ?)
    `).run(deckId, initialCardId, 2);

    // 2. Mock CSV for replacement
    // New CSV has 10 of Sada's Vitality (Total)
    const mockCsvContent = `Name,Regulation,Available,In deck
Professor Sada's Vitality,G,10,0`;

    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockImplementation((filePath: any) => {
        if (filePath.toString().includes('supporters.csv')) return mockCsvContent;
        return `Name,Regulation,Available,In deck`;
    });

    // 3. Run Replacement
    const result = replaceInventory(db);

    expect(result.importedCount).toBeGreaterThan(0);
    expect(result.reLinkedCount).toBe(1);
    expect(result.missingCount).toBe(0);

    // 4. Verify state
    // New card should exist
    const newCard = db.prepare('SELECT * FROM cards WHERE name = ?').get('Professor Sada\'s Vitality');
    // Note: newCard.id might be 1 again because we reset sqlite_sequence
    
    // Counts should be adjusted: 10 - 2 = 8 available, 2 inDeck
    expect(newCard.available).toBe(8);
    expect(newCard.inDeck).toBe(2);

    // Deck should still exist and point to the NEW card
    const deckCards = db.prepare('SELECT * FROM deck_cards WHERE deck_id = ?').all(deckId);
    expect(deckCards).toHaveLength(1);
    expect(deckCards[0].card_id).toBe(newCard.id);
    expect(deckCards[0].quantity).toBe(2);

    // Decks table should still have the deck
    const deck = db.prepare('SELECT * FROM decks WHERE id = ?').get(deckId);
    expect(deck.name).toBe('Sada Deck');
  });

  it('should handle missing cards during replacement', () => {
    // Initial Setup
    const initialCardId = db.prepare(`
      INSERT INTO cards (name, regulation, available, inDeck, type)
      VALUES (?, ?, ?, ?, ?)
    `).run('Old Card', 'F', 1, 1, 'item').lastInsertRowid;

    const deckId = db.prepare(`
      INSERT INTO decks (name) VALUES (?)
    `).run('Old Deck').lastInsertRowid;

    db.prepare(`
      INSERT INTO deck_cards (deck_id, card_id, quantity)
      VALUES (?, ?, ?)
    `).run(deckId, initialCardId, 1);

    // Mock CSV without the "Old Card"
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(`Name,Regulation,Available,In deck`);

    const result = replaceInventory(db);

    expect(result.reLinkedCount).toBe(0);
    expect(result.missingCount).toBe(1);

    // Verify deck is now empty
    const deckCards = db.prepare('SELECT * FROM deck_cards WHERE deck_id = ?').all(deckId);
    expect(deckCards).toHaveLength(0);
  });

  it('should ignore In deck column in CSV during dependency-aware replacement', () => {
    // Initial Setup: Deck with 1 card
    const deckId = db.prepare('INSERT INTO decks (name) VALUES (?)').run('Test Deck').lastInsertRowid;
    const initialCardId = db.prepare(`
      INSERT INTO cards (name, regulation, available, inDeck, type)
      VALUES (?, ?, ?, ?, ?)
    `).run('Sada', 'G', 4, 1, 'supporter').lastInsertRowid;
    db.prepare('INSERT INTO deck_cards (deck_id, card_id, quantity) VALUES (?, ?, ?)').run(deckId, initialCardId, 1);

    // Mock CSV has In deck = 5, but we only have 1 in our DB deck
    const mockCsvContent = `Name,Regulation,Available,In deck
Sada,G,10,5`;
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockImplementation((filePath: any) => {
        if (filePath.toString().includes('supporters.csv')) return mockCsvContent;
        return `Name,Regulation,Available,In deck`;
    });

    replaceInventory(db);

    const newCard = db.prepare('SELECT * FROM cards WHERE name = ?').get('Sada');
    // Total was 10. 1 is in deck in DB. 
    // available should be 10 - 1 = 9.
    // inDeck should be 1.
    expect(newCard.available).toBe(9);
    expect(newCard.inDeck).toBe(1);
  });
});
