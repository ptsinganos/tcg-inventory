import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import db, { initDb } from '../db/database.js';
import { CONFIG, CSV_FILES } from '../config.js';
import { fileURLToPath } from 'url';
import { TransactionService } from '../services/TransactionService.js';

export const importCardsFromFiles = (dbInstance = db, resetInDeck = false) => {
  const insertStmt = dbInstance.prepare(`
    INSERT INTO cards (name, regulation, available, inDeck, type)
    VALUES (?, ?, ?, ?, ?)
  `);

  let totalImported = 0;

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

    records.forEach((record: any) => {
      const available = parseInt(record.Available) || 0;
      // If resetting, ignore In deck column from CSV and assume Available is Total
      const inDeck = resetInDeck ? 0 : (parseInt(record['In deck']) || 0);
      const result = insertStmt.run(record.Name, record.Regulation || 'G', available, inDeck, file.type);
      const cardId = result.lastInsertRowid as number;
      
      if (available > 0) {
        TransactionService.logTransaction(cardId, available, `CSV Import from ${file.name}`, 'inventory', dbInstance);
      }
    });

    console.log(`Imported ${records.length} cards from ${file.name}`);
    totalImported += records.length;
  });

  return totalImported;
};

export const importCards = (dbInstance = db) => {
  // Initialize Database before import
  initDb(dbInstance);

  dbInstance.transaction(() => {
    // Clear existing data to prevent duplicates
    dbInstance.prepare('DELETE FROM transaction_logs').run();
    dbInstance.prepare('DELETE FROM deck_cards').run();
    dbInstance.prepare('DELETE FROM decks').run();
    dbInstance.prepare('DELETE FROM cards').run();
    // Reset autoincrement
    dbInstance.prepare("DELETE FROM sqlite_sequence WHERE name='cards'").run();
    dbInstance.prepare("DELETE FROM sqlite_sequence WHERE name='decks'").run();

    importCardsFromFiles(dbInstance, false); // Keep CSV inDeck for full reset
  })();
};

export const replaceInventory = (dbInstance = db) => {
  return dbInstance.transaction(() => {
    console.log('Starting dependency-aware inventory replacement...');

    // 1. Load current decks and their card assignments
    const deckAssignments = dbInstance.prepare(`
      SELECT dc.deck_id, c.name, c.regulation, dc.quantity
      FROM deck_cards dc
      JOIN cards c ON dc.card_id = c.id
    `).all() as { deck_id: number, name: string, regulation: string, quantity: number }[];

    // 2. Clear cards and transaction logs, but KEEP decks
    dbInstance.prepare('DELETE FROM transaction_logs').run();
    dbInstance.prepare('DELETE FROM deck_cards').run();
    dbInstance.prepare('DELETE FROM cards').run();
    dbInstance.prepare("DELETE FROM sqlite_sequence WHERE name='cards'").run();

    // 3. Import new cards from CSV, resetting inDeck to 0
    const importedCount = importCardsFromFiles(dbInstance, true);

    // 4. Re-link deck assignments
    let reLinkedCount = 0;
    let missingCount = 0;

    for (const assignment of deckAssignments) {
      // Find the new card ID
      const newCard = dbInstance.prepare(`
        SELECT id, available FROM cards 
        WHERE name = ? AND regulation = ?
      `).get(assignment.name, assignment.regulation) as { id: number, available: number } | undefined;

      if (newCard) {
        // Re-link
        dbInstance.prepare(`
          INSERT INTO deck_cards (deck_id, card_id, quantity)
          VALUES (?, ?, ?)
        `).run(assignment.deck_id, newCard.id, assignment.quantity);

        // Update card counts: move from available to inDeck
        // We assume the CSV 'Available' was the TOTAL owned if it's a fresh export,
        // but our current CSVs have separate 'Available' and 'In deck' (usually 0).
        // To be safe and "dependency-aware", we'll check if we have enough.
        
        // If the CSV already had 'In deck', we might be double counting if we just add.
        // But our importCardsFromFiles already sets inDeck from CSV.
        // For a clean "Replace", we probably want the CSV to represent the TOTAL.
        
        // Let's adjust counts: available -= quantity, inDeck += quantity
        dbInstance.prepare(`
          UPDATE cards 
          SET available = available - ?, inDeck = inDeck + ? 
          WHERE id = ?
        `).run(assignment.quantity, assignment.quantity, newCard.id);

        reLinkedCount++;
      } else {
        console.warn(`Card "${assignment.name}" (${assignment.regulation}) not found in new inventory. Deck ID ${assignment.deck_id} might be incomplete.`);
        missingCount++;
      }
    }

    console.log(`Inventory replacement complete. ${importedCount} cards imported, ${reLinkedCount} deck assignments re-linked, ${missingCount} assignments failed.`);
    
    return {
      importedCount,
      reLinkedCount,
      missingCount
    };
  })();
};

// Only run if this script is executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--replace')) {
    replaceInventory();
  } else {
    importCards();
  }
  console.log('CSV Import completed.');
}
