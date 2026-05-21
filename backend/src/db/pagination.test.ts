import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { schema, getCards } from './database.js';
import { Card } from '../../../shared/types.js';

describe('Server-side Pagination', () => {
  let testDb: Database.Database;

  beforeEach(() => {
    testDb = new Database(':memory:');
    testDb.exec(schema);
    
    const insert = testDb.prepare('INSERT INTO cards (name, type, total_owned) VALUES (?, ?, ?)');
    for (let i = 1; i <= 10; i++) {
      insert.run(`Card ${i}`, 'item', 1);
    }
  });

  it('should return exactly the number of cards specified by limit', () => {
    const results = getCards({ limit: 5 }, testDb) as Card[];
    expect(results).toHaveLength(5);
    expect(results[0].name).toBe('Card 1');
    expect(results[4].name).toBe('Card 5');
  });

  it('should skip cards based on offset', () => {
    const results = getCards({ limit: 3, offset: 3 }, testDb) as Card[];
    expect(results).toHaveLength(3);
    expect(results[0].name).toBe('Card 4');
    expect(results[2].name).toBe('Card 6');
  });
  it('should return an empty array if offset is beyond total count', () => {
    const results = getCards({ limit: 5, offset: 10 }, testDb);
    expect(results).toHaveLength(0);
  });
  it('should work combined with filters', () => {
    // Add a different type
    testDb.prepare('INSERT INTO cards (name, type, total_owned) VALUES (?, ?, ?)')
      .run('Supporter 1', 'supporter', 1);
    testDb.prepare('INSERT INTO cards (name, type, total_owned) VALUES (?, ?, ?)')
      .run('Supporter 2', 'supporter', 1);

    const results = getCards({ type: 'supporter', limit: 1 }, testDb) as Card[];
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe('Supporter 1');
  });

  it('should return all cards if limit is not provided', () => {
    const results = getCards({}, testDb);
    expect(results.length).toBeGreaterThanOrEqual(10);
  });
});
