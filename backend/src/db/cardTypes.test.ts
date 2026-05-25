import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { initDb, createCard, updateCard, getCards } from './database.js';

describe('Card Types and Dynamic Management', () => {
  let db: any;

  beforeEach(() => {
    db = new Database(':memory:');
    initDb(db);
  });

  it('should seed default card types', () => {
    const types = db.prepare("SELECT name FROM card_types").all().map((t: any) => t.name);
    expect(types).toContain('supporter');
    expect(types).toContain('item');
    expect(types).toContain('stadium');
    expect(types).toContain('energy');
    expect(types).toContain('tool');
  });

  it('should allow adding a new card type', () => {
    db.prepare("INSERT INTO card_types (name) VALUES (?)").run('ace spec');
    const types = db.prepare("SELECT name FROM card_types").all().map((t: any) => t.name);
    expect(types).toContain('ace spec');
  });

  it('should allow creating a card with a new type', () => {
    db.prepare("INSERT INTO card_types (name) VALUES (?)").run('ace spec');
    const cardId = createCard({ name: 'Prime Catcher', type: 'ace spec', total_owned: 1 }, db);
    
    const card = getCards({ name: 'Prime Catcher' }, db)[0];
    expect(card.type).toBe('ace spec');
  });

  it('should update card type names and reflect in card queries', () => {
    const cardId = createCard({ name: 'Pikachu', type: 'item', total_owned: 5 }, db);
    
    // Rename 'item' to 'trainer-item'
    db.prepare("UPDATE card_types SET name = 'trainer-item' WHERE name = 'item'").run();
    
    const card = getCards({ name: 'Pikachu' }, db)[0];
    expect(card.type).toBe('trainer-item');
  });

  it('should handle migration from old type string to type_id', () => {
    const oldDb = new Database(':memory:');
    oldDb.exec(`
      CREATE TABLE cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        regulation TEXT,
        type TEXT NOT NULL
      );
      INSERT INTO cards (name, type) VALUES ('Mew', 'item');
    `);

    // Run initDb to trigger migration
    initDb(oldDb);

    const mew = getCards({ name: 'Mew' }, oldDb)[0];
    expect(mew.type).toBe('item');
    
    const typeId = (oldDb.prepare("SELECT id FROM card_types WHERE name = 'item'").get() as { id: number }).id;
    const rawMew = oldDb.prepare("SELECT * FROM cards WHERE name = 'Mew'").get() as { type_id: number };
    expect(rawMew.type_id).toBe(typeId);
  });
});
