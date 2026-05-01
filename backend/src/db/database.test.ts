import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { initDb, createCard, updateCard } from './database.js';

describe('Database Initialization', () => {
  let db: any;

  beforeEach(() => {
    // Create an in-memory database for testing
    db = new Database(':memory:');
    initDb(db);
  });

  it('should create the cards table', () => {
    const tableInfo = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='cards'").get();
    expect(tableInfo.name).toBe('cards');
  });

  it('should create the decks table', () => {
    const tableInfo = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='decks'").get();
    expect(tableInfo.name).toBe('decks');
  });

  it('should create the deck_cards table', () => {
    const tableInfo = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='deck_cards'").get();
    expect(tableInfo.name).toBe('deck_cards');
  });

  it('should have the correct columns in the cards table', () => {
    const columns = db.prepare("PRAGMA table_info(cards)").all();
    const columnNames = columns.map((c: any) => c.name);
    
    expect(columnNames).toContain('id');
    expect(columnNames).toContain('name');
    expect(columnNames).toContain('regulation');
    expect(columnNames).toContain('available');
    expect(columnNames).toContain('inDeck');
    expect(columnNames).toContain('type');
  });
});

describe('Database Operations', () => {
  let db: any;

  beforeEach(() => {
    db = new Database(':memory:');
    initDb(db);
  });

  it('should create a card and log the transaction', () => {
    const cardId = createCard({ name: 'Pikachu', type: 'item', regulation: 'G', available: 5 }, db);
    expect(cardId).toBe(1);

    const card = db.prepare('SELECT * FROM cards WHERE id = 1').get();
    expect(card.name).toBe('Pikachu');
    expect(card.available).toBe(5);

    const log = db.prepare('SELECT * FROM transaction_logs WHERE card_id = 1').get();
    expect(log).toBeDefined();
    expect(log.change).toBe(5);
    expect(log.reason).toContain('Initial creation');
  });

  it('should update a card and log the transaction for quantity changes', () => {
    const cardId = createCard({ name: 'Pikachu', type: 'item', regulation: 'G', available: 5 }, db);
    
    updateCard(Number(cardId), { available: 10 }, db);
    
    const card = db.prepare('SELECT * FROM cards WHERE id = 1').get();
    expect(card.available).toBe(10);

    const logs = db.prepare('SELECT * FROM transaction_logs WHERE card_id = 1 ORDER BY id DESC').all();
    expect(logs).toHaveLength(2);
    expect(logs[0].change).toBe(5); // 10 - 5
    expect(logs[0].reason).toContain('Update for Pikachu');
  });
});
