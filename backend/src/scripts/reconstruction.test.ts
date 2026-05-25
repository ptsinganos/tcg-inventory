import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import type { Response } from 'supertest';
import express from 'express';
import inventoryRoutes from '../routes/inventoryRoutes.js';
import deckRoutes from '../routes/deckRoutes.js';
import db from '../db/database.js';

// Mock the database to use in-memory
vi.mock('../db/database.js', async (importOriginal) => {
  const actual = await importOriginal() as any;
  const Database = (await import('better-sqlite3')).default;
  const mockDb = new Database(':memory:');
  actual.initDb(mockDb);
  return {
    ...actual,
    default: mockDb,
  };
});

const app = express();
app.use(express.json());
app.use('/api', inventoryRoutes);
app.use('/api/decks', deckRoutes);

describe('Reconstruction Integration Test', () => {
  beforeEach(() => {
    // Clear the in-memory database
    db.prepare('DELETE FROM deck_cards').run();
    db.prepare('DELETE FROM decks').run();
    db.prepare('DELETE FROM transaction_logs').run();
    db.prepare('DELETE FROM cards').run();
    // Reset autoincrement
    db.prepare("DELETE FROM sqlite_sequence WHERE name='cards'").run();
    db.prepare("DELETE FROM sqlite_sequence WHERE name='decks'").run();
  });

  it('Full Cycle: Seed -> Export -> Wipe -> Restore -> Verify', async () => {
    // 1. Seed Data
    const typeIdItem = (db.prepare("SELECT id FROM card_types WHERE name = 'item'").get() as any).id;
    const typeIdSupporter = (db.prepare("SELECT id FROM card_types WHERE name = 'supporter'").get() as any).id;

    db.prepare("INSERT INTO cards (name, type_id, regulation, total_owned) VALUES (?, ?, ?, ?)").run('Card A', typeIdItem, 'G', 12);
    db.prepare("INSERT INTO cards (name, type_id, regulation, total_owned) VALUES (?, ?, ?, ?)").run('Card B', typeIdSupporter, 'H', 6);

    db.prepare("INSERT INTO decks (name, description) VALUES (?, ?)").run('Deck 1', 'Desc 1');

    db.prepare("INSERT INTO deck_cards (deck_id, card_id, quantity) VALUES (?, ?, ?)").run(1, 1, 2);
    db.prepare("INSERT INTO deck_cards (deck_id, card_id, quantity) VALUES (?, ?, ?)").run(1, 2, 1);

    // 2. Export 3 CSVs
    const invExport = await request(app).get('/api/inventory/export') as Response;
    const metaExport = await request(app).get('/api/decks/export/metadata') as Response;
    const cardExport = await request(app).get('/api/decks/export/cards') as Response;

    expect(invExport.status).toBe(200);
    expect(metaExport.status).toBe(200);
    expect(cardExport.status).toBe(200);

    const inventoryCsv = invExport.text;
    const decksCsv = metaExport.text;
    const deckCardsCsv = cardExport.text;

    // Verify CSV content looks sane
    expect(inventoryCsv).toContain('ID,Name,Regulation,Total Owned,Type');
    expect(inventoryCsv).toContain(`1,"Card A","G",12,"item"`);
    expect(decksCsv).toContain('ID,Name,Description');
    expect(decksCsv).toContain(`1,"Deck 1","Desc 1"`);
    expect(deckCardsCsv).toContain('Deck ID,Card ID,Quantity');
    expect(deckCardsCsv).toContain('1,1,2');
    expect(deckCardsCsv).toContain('1,2,1');

    // 3. Wipe Database (simulated by beforeEach or manual)
    db.prepare('DELETE FROM deck_cards').run();
    db.prepare('DELETE FROM decks').run();
    db.prepare('DELETE FROM cards').run();
    db.prepare("DELETE FROM sqlite_sequence WHERE name='cards'").run();
    db.prepare("DELETE FROM sqlite_sequence WHERE name='decks'").run();

    // 4. Restore
    const restoreRes = await (request(app)
      .post('/api/inventory/restore') as any)
      .send({ inventoryCsv, decksCsv, deckCardsCsv });

    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.message).toContain('restored');

    // 5. Verify Reconstruction
    const restoredCards = db.prepare(`
      SELECT c.id, c.name, c.total_owned, ct.name as type
      FROM cards c
      LEFT JOIN card_types ct ON c.type_id = ct.id
      ORDER BY c.id ASC
    `).all() as { id: number; name: string; total_owned: number; type: string }[];
    expect(restoredCards).toHaveLength(2);
    expect(restoredCards[0].name).toBe('Card A');
    expect(restoredCards[0].id).toBe(1);
    expect(restoredCards[0].total_owned).toBe(12);
    expect(restoredCards[0].type).toBe('item');

    const restoredDecks = db.prepare('SELECT * FROM decks ORDER BY id ASC').all() as { id: number; name: string; description: string }[];
    expect(restoredDecks).toHaveLength(1);
    expect(restoredDecks[0].name).toBe('Deck 1');
    expect(restoredDecks[0].description).toBe('Desc 1');

    const restoredMappings = db.prepare('SELECT * FROM deck_cards ORDER BY deck_id, card_id').all() as { deck_id: number; card_id: number; quantity: number }[];
    expect(restoredMappings).toHaveLength(2);
    expect(restoredMappings[0].deck_id).toBe(1);
    expect(restoredMappings[0].card_id).toBe(1);
    expect(restoredMappings[0].quantity).toBe(2);
    expect(restoredMappings[1].quantity).toBe(1);
  });

  it('Error handling - missing files', async () => {
    const res = await (request(app)
      .post('/api/inventory/restore') as any)
      .send({ inventoryCsv: 'test' });
    
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('required');
  });

  it('Transaction Atomicity - should roll back on error', async () => {
    // Seed
    const typeId = (db.prepare("SELECT id FROM card_types WHERE name = 'item'").get() as any).id;
    db.prepare("INSERT INTO cards (name, type_id, regulation) VALUES (?, ?, ?)").run('Original', typeId, 'G');

    // Malformed CSVs to force parse error
    const decksCsv = 'ID,Name,Description\n1,"Deck",'; 
    const deckCardsCsv = 'Deck ID,Card ID,Quantity\n1,1,1';
    const malformedInventoryCsv = 'ID,Name,Regulation\n1,OnlyThreeColumns'; 

    const res = await (request(app)
      .post('/api/inventory/restore') as any)
      .send({ inventoryCsv: malformedInventoryCsv, decksCsv, deckCardsCsv });

    expect(res.status).toBe(500);
    
    // Verify "Original" is still there
    const cards = db.prepare('SELECT * FROM cards').all() as { name: string }[];
    expect(cards).toHaveLength(1);
    expect(cards[0].name).toBe('Original');
  });
});
