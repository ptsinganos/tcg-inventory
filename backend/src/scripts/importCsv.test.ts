import { describe, it, expect, beforeEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { importCards } from './importCsv.js';
import fs from 'fs';
import path from 'path';

// Mock fs and path
vi.mock('fs');
vi.mock('path', async () => {
  const actual = await vi.importActual('path') as any;
  return {
    ...actual,
    resolve: vi.fn((...args) => actual.resolve(...args)),
    join: vi.fn((...args) => actual.join(...args)),
  };
});

describe('CSV Import Logic', () => {
  let db: any;

  beforeEach(() => {
    db = new Database(':memory:');
    vi.clearAllMocks();
  });

  it('should import cards from CSV file', () => {
    // Mock existence of files
    vi.mocked(fs.existsSync).mockReturnValue(true);
    
    // Mock file content for a single file (e.g., the first one 'energies.csv')
    const mockCsvContent = `Name,Regulation,Available,In deck
Basic Fire Energy,G,10,2
Basic Water Energy,G,5,0`;
    
    vi.mocked(fs.readFileSync).mockImplementation((filePath: any) => {
        if (filePath.toString().includes('energies.csv')) return mockCsvContent;
        return `Name,Regulation,Available,In deck`; // Other files empty
    });

    importCards(db);

    // Verify data in the database
    const cards = db.prepare("SELECT * FROM cards WHERE type = 'energy'").all();
    expect(cards).toHaveLength(2);
    
    expect(cards[0].name).toBe('Basic Fire Energy');
    expect(cards[0].regulation).toBe('G');
    expect(cards[0].available).toBe(10);
    expect(cards[0].inDeck).toBe(2);
    
    expect(cards[1].name).toBe('Basic Water Energy');
    expect(cards[1].regulation).toBe('G');
    expect(cards[1].available).toBe(5);
    expect(cards[1].inDeck).toBe(0);

    // Verify transaction logs
    const logs = db.prepare('SELECT * FROM transaction_logs').all();
    expect(logs).toHaveLength(2);
    expect(logs[0].change).toBe(10);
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
