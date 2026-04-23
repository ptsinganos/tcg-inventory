import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { initDb } from './database.js';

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
