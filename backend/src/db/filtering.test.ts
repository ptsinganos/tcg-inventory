import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { schema, getCards, initDb } from './database.js';
import { Card } from '../../../shared/types.js';

describe('Database Filtering (including Pool Status)', () => {
  let testDb: Database.Database;

  beforeEach(() => {
    testDb = new Database(':memory:');
    initDb(testDb);
    
    // Seed cards
    // 1. Pikachu: 10 owned, 0 needed -> OK
    testDb.prepare("INSERT INTO cards (id, name, type, total_owned, regulation) VALUES (1, 'Pikachu', 'item', 10, 'G')").run();
    
    // 2. Charizard: 2 owned, 3 needed in 1 deck -> Missing (Owned < Max Needed)
    testDb.prepare("INSERT INTO cards (id, name, type, total_owned, regulation) VALUES (2, 'Charizard', 'item', 2, 'F')").run();
    testDb.prepare("INSERT INTO decks (id, name) VALUES (1, 'Fire Deck')").run();
    testDb.prepare("INSERT INTO deck_cards (deck_id, card_id, quantity) VALUES (1, 2, 3)").run();
    
    // 3. Iono: 4 owned, 3 needed in deck A, 2 needed in deck B -> Shared (Owned >= Max Needed AND Owned < Cumulative Needed)
    testDb.prepare("INSERT INTO cards (id, name, type, total_owned, regulation) VALUES (3, 'Iono', 'supporter', 4, 'G')").run();
    testDb.prepare("INSERT INTO decks (id, name) VALUES (2, 'Deck A')").run();
    testDb.prepare("INSERT INTO decks (id, name) VALUES (3, 'Deck B')").run();
    testDb.prepare("INSERT INTO deck_cards (deck_id, card_id, quantity) VALUES (2, 3, 3)").run();
    testDb.prepare("INSERT INTO deck_cards (deck_id, card_id, quantity) VALUES (3, 3, 2)").run();

    // 4. Boss Orders: 8 owned, 4 needed in deck A, 4 needed in deck B -> OK (Owned >= Cumulative Needed)
    testDb.prepare("INSERT INTO cards (id, name, type, total_owned, regulation) VALUES (4, 'Boss Orders', 'supporter', 8, 'G')").run();
    testDb.prepare('INSERT INTO deck_cards (deck_id, card_id, quantity) VALUES (2, 4, 4)').run();
    testDb.prepare('INSERT INTO deck_cards (deck_id, card_id, quantity) VALUES (3, 4, 4)').run();
  });

  it('should verify pool_status calculation in results', () => {
    const results = getCards({}, testDb) as Card[];
    
    const pikachu = results.find(c => c.id === 1);
    expect(pikachu?.pool_status).toBe('OK');

    const charizard = results.find(c => c.id === 2);
    expect(charizard?.pool_status).toBe('Missing');

    const iono = results.find(c => c.id === 3);
    expect(iono?.pool_status).toBe('Shared');

    const boss = results.find(c => c.id === 4);
    expect(boss?.pool_status).toBe('OK');
  });

  it('should filter by pool_status: OK', () => {
    const results = getCards({ pool_status: 'OK' }, testDb) as Card[];
    expect(results).toHaveLength(2);
    expect(results.map(c => c.name)).toContain('Pikachu');
    expect(results.map(c => c.name)).toContain('Boss Orders');
  });

  it('should filter by pool_status: Shared', () => {
    const results = getCards({ pool_status: 'Shared' }, testDb) as Card[];
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe('Iono');
  });

  it('should filter by pool_status: Missing', () => {
    const results = getCards({ pool_status: 'Missing' }, testDb) as Card[];
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe('Charizard');
  });

  it('should combine pool_status with other filters', () => {
    const results = getCards({ pool_status: 'OK', type: 'supporter' }, testDb) as Card[];
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe('Boss Orders');
  });
});
