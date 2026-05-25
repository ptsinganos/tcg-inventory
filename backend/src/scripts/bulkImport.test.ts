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
    const typeIdSupporter = (db.prepare("SELECT id FROM card_types WHERE name = 'supporter'").get() as any).id;
    const initialCardId = db.prepare(`
      INSERT INTO cards (name, regulation, total_owned, type_id)
      VALUES (?, ?, ?, ?)
    `).run('Professor Sada\'s Vitality', 'G', 4, typeIdSupporter).lastInsertRowid;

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
    const mockCsvContent = `Name,Regulation,Total Owned
Professor Sada's Vitality,G,10`;

    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockImplementation((filePath: any) => {
        if (filePath.toString().includes('supporters.csv')) return mockCsvContent;
        return `Name,Regulation,Total Owned`;
    });

    // 3. Run Replacement
    const result = replaceInventory(db);

    expect(result.importedCount).toBeGreaterThan(0);
    expect(result.reLinkedCount).toBe(1);
    expect(result.missingCount).toBe(0);

    // 4. Verify state
    // New card should exist
    const newCard = db.prepare('SELECT * FROM cards WHERE name = ?').get('Professor Sada\'s Vitality');
    
    // Total should be 10.
    expect(newCard.total_owned).toBe(10);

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
    const typeIdItem = (db.prepare("SELECT id FROM card_types WHERE name = 'item'").get() as any).id;
    const initialCardId = db.prepare(`
      INSERT INTO cards (name, regulation, total_owned, type_id)
      VALUES (?, ?, ?, ?)
    `).run('Old Card', 'F', 1, typeIdItem).lastInsertRowid;

    const deckId = db.prepare(`
      INSERT INTO decks (name) VALUES (?)
    `).run('Old Deck').lastInsertRowid;

    db.prepare(`
      INSERT INTO deck_cards (deck_id, card_id, quantity)
      VALUES (?, ?, ?)
    `).run(deckId, initialCardId, 1);

    // Mock CSV without the "Old Card"
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(`Name,Regulation,Total Owned`);

    const result = replaceInventory(db);

    expect(result.reLinkedCount).toBe(0);
    expect(result.missingCount).toBe(1);

    // Verify deck is now empty
    const deckCards = db.prepare('SELECT * FROM deck_cards WHERE deck_id = ?').all(deckId);
    expect(deckCards).toHaveLength(0);
  });

  it('should preserve total_owned during dependency-aware replacement', () => {
    // Initial Setup: Deck with 1 card
    const deckId = db.prepare('INSERT INTO decks (name) VALUES (?)').run('Test Deck').lastInsertRowid;
    const typeIdSupporter = (db.prepare("SELECT id FROM card_types WHERE name = 'supporter'").get() as any).id;
    const initialCardId = db.prepare(`
      INSERT INTO cards (name, regulation, total_owned, type_id)
      VALUES (?, ?, ?, ?)
    `).run('Sada', 'G', 4, typeIdSupporter).lastInsertRowid;
    db.prepare('INSERT INTO deck_cards (deck_id, card_id, quantity) VALUES (?, ?, ?)').run(deckId, initialCardId, 1);

    // Mock CSV has Total Owned = 10
    const mockCsvContent = `Name,Regulation,Total Owned
Sada,G,10`;
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockImplementation((filePath: any) => {
        if (filePath.toString().includes('supporters.csv')) return mockCsvContent;
        return `Name,Regulation,Total Owned`;
    });

    replaceInventory(db);

    const newCard = db.prepare('SELECT * FROM cards WHERE name = ?').get('Sada');
    expect(newCard.total_owned).toBe(10);
  });
});
