import { describe, it, expect, beforeEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { importCards } from './importCsv.js';
import fs from 'fs';
import * as path from 'path';

// Mock fs and path
vi.mock('fs');
vi.mock('path', async (importOriginal) => {
  const actual = await importOriginal<typeof path>();
  return {
    ...actual,
    resolve: vi.fn((...args: string[]) => actual.resolve(...args)),
    join: vi.fn((...args: string[]) => actual.join(...args)),
  };
});

describe('CSV Import Logic', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = new Database(':memory:');
    db.exec(`
      CREATE TABLE IF NOT EXISTS cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        regulation TEXT,
        total_owned INTEGER DEFAULT 0,
        type TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS transaction_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        card_id INTEGER,
        type TEXT DEFAULT 'inventory',
        change INTEGER,
        reason TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (card_id) REFERENCES cards(id)
      );
    `);
    vi.clearAllMocks();
  });

  it('should import cards from CSV file', () => {
    // Mock existence of files
    vi.mocked(fs.existsSync).mockReturnValue(true);
    
    // Mock file content for a single file (e.g., the first one 'energies.csv')
    const mockCsvContent = `Name,Regulation,Total Owned
Basic Fire Energy,G,12
Basic Water Energy,G,5`;
    
    vi.mocked(fs.readFileSync).mockImplementation((path: any) => {
        if (path.toString().includes('energies.csv')) return mockCsvContent;
        return `Name,Regulation,Total Owned`; // Other files empty
    });

    importCards(db);

    // Verify data in the database
    const cards = db.prepare(`
      SELECT c.*, ct.name as type 
      FROM cards c 
      JOIN card_types ct ON c.type_id = ct.id 
      WHERE ct.name = 'energy'
    `).all() as { name: string; regulation: string; total_owned: number }[];
    expect(cards).toHaveLength(2);
    
    expect(cards[0].name).toBe('Basic Fire Energy');
    expect(cards[0].regulation).toBe('G');
    expect(cards[0].total_owned).toBe(12);
    
    expect(cards[1].name).toBe('Basic Water Energy');
    expect(cards[1].regulation).toBe('G');
    expect(cards[1].total_owned).toBe(5);

    // Verify transaction logs
    const logs = db.prepare('SELECT * FROM transaction_logs').all() as { change: number; reason: string }[];
    expect(logs).toHaveLength(2);
    expect(logs[0].change).toBe(12);
    expect(logs[0].reason).toContain('CSV Import');
  });

  it('should handle non-existent files gracefully', () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    importCards(db);

    const cards = db.prepare('SELECT * FROM cards').all();
    expect(cards).toHaveLength(0);
    expect(warnSpy).toHaveBeenCalled();
    
    warnSpy.mockRestore();
  });
});
