import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import db, { initDb } from '../db/database.js';
import { CONFIG, CSV_FILES } from '../config.js';
import { fileURLToPath } from 'url';
import { TransactionService } from '../services/TransactionService.js';

export const importCards = (dbInstance = db) => {
  // Initialize Database before import
  initDb(dbInstance);

  // Clear existing data to prevent duplicates
  dbInstance.prepare('DELETE FROM transaction_logs').run();
  dbInstance.prepare('DELETE FROM deck_cards').run();
  dbInstance.prepare('DELETE FROM decks').run();
  dbInstance.prepare('DELETE FROM cards').run();
  // Reset autoincrement
  dbInstance.prepare("DELETE FROM sqlite_sequence WHERE name='cards'").run();
  dbInstance.prepare("DELETE FROM sqlite_sequence WHERE name='decks'").run();

  const insertStmt = dbInstance.prepare(`
    INSERT INTO cards (name, regulation, available, inDeck, type)
    VALUES (?, ?, ?, ?, ?)
  `);

  CSV_FILES.forEach((file) => {
    const filePath = path.join(CONFIG.DATA_DIR, file.name);
    if (!fs.existsSync(filePath)) {
      console.warn(`File not found: ${filePath}`);
      return;
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const records = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    dbInstance.transaction(() => {
      records.forEach((record: any) => {
        const available = parseInt(record.Available) || 0;
        const inDeck = parseInt(record['In deck']) || 0;
        const result = insertStmt.run(record.Name, record.Regulation || 'G', available, inDeck, file.type);
        const cardId = result.lastInsertRowid as number;
        
        if (available > 0) {
          TransactionService.logTransaction(cardId, available, `CSV Import from ${file.name}`, 'inventory', dbInstance);
        }
      });
    })();

    console.log(`Imported ${records.length} cards from ${file.name}`);
  });
};

// Only run if this script is executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  importCards();
  console.log('CSV Import completed.');
}
