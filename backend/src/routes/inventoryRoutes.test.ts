import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import inventoryRoutes from './inventoryRoutes.js';
import db, { initDb } from '../db/database.js';
import { Card } from '../../../shared/types.js';
import fs from 'fs';

// Mock the database to use in-memory
vi.mock('../db/database.js', async (importOriginal) => {
  const actual: any = await importOriginal();
  const Database = (await import('better-sqlite3')).default;
  const mockDb = new Database(':memory:');
  actual.initDb(mockDb);
  return {
    ...actual,
    default: mockDb,
  };
});

// Mock fs for CSV imports
vi.mock('fs');

const app = express();
app.use(express.json());
app.use('/api', inventoryRoutes);

describe('Inventory Routes - Bulk Operations', () => {
  beforeEach(() => {
    // Clear the in-memory database
    db.prepare('DELETE FROM deck_cards').run();
    db.prepare('DELETE FROM decks').run();
    db.prepare('DELETE FROM transaction_logs').run();
    db.prepare('DELETE FROM cards').run();
    vi.clearAllMocks();
  });

  it('GET /api/inventory/export - should export inventory as CSV', async () => {
    // Setup data
    db.prepare("INSERT INTO cards (name, type, regulation, available) VALUES (?, ?, ?, ?)").run('Test Card', 'item', 'G', 10);
    
    const res = await request(app).get('/api/inventory/export') as any;
    
    expect(res.status).toBe(200);
    expect(res.header['content-type']).toContain('text/csv');
    expect(res.text).toContain('Name,Regulation,Available,In deck,Type');
    expect(res.text).toContain('"Test Card"');
    expect(res.text).toContain('"G"');
    expect(res.text).toContain('10');
  });

  it('POST /api/inventory/import (reset) - should reset and re-import', async () => {
    // Existing data that should be deleted
    db.prepare("INSERT INTO decks (name) VALUES (?)").run('Old Deck');
    
    // Mock CSV content
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(`Name,Regulation,Available,In deck
New Card,H,5,0`);

    const res = await (request(app)
      .post('/api/inventory/import') as any)
      .send({ mode: 'reset' });

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('reset');

    // Verify data
    const decks = db.prepare('SELECT * FROM decks').all() as { id: number; name: string }[];
    expect(decks).toHaveLength(0); // Decks should be cleared

    const cards = db.prepare('SELECT * FROM cards').all() as Card[];
    expect(cards).toHaveLength(5); // CSV_FILES count is 5, each getting New Card
    expect(cards[0].name).toBe('New Card');
  });

  it('POST /api/inventory/import (replace) - should replace inventory but keep decks', async () => {
    // Existing deck
    db.prepare("INSERT INTO decks (name) VALUES (?)").run('Persistent Deck');
    
    // Mock CSV content
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(`Name,Regulation,Available,In deck
Card A,G,10,0`);

    const res = await (request(app)
      .post('/api/inventory/import') as any)
      .send({ mode: 'replace' });

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('replaced');
    expect(res.body.importedCount).toBeGreaterThan(0);

    // Verify deck is still there
    const decks = db.prepare('SELECT * FROM decks').all() as { id: number; name: string }[];
    expect(decks).toHaveLength(1);
    expect(decks[0].name).toBe('Persistent Deck');
  });

  it('Transaction Atomicity - should roll back on error', async () => {
    // Existing data
    db.prepare("INSERT INTO cards (name, type, available) VALUES (?, ?, ?)").run('Before', 'item', 1);
    
    // Mock fs to throw error during import
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockImplementation(() => {
        throw new Error('Disk failure');
    });

    const res = await (request(app)
      .post('/api/inventory/import') as any)
      .send({ mode: 'reset' });

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Disk failure');

    // Verify "Before" card is still there because of transaction rollback
    const cards = db.prepare('SELECT * FROM cards').all() as Card[];
    expect(cards).toHaveLength(1);
    expect(cards[0].name).toBe('Before');
  });
});
