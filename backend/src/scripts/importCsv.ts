import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import db, { initDb } from '../db/database.js';
import { CONFIG, CSV_FILES } from '../config.js';
import { fileURLToPath } from 'url';
import { TransactionService } from '../services/TransactionService.js';

export const importCardsFromFiles = (dbInstance = db, resetInDeck = false) => {
  const insertStmt = dbInstance.prepare(`
    INSERT INTO cards (name, regulation, total_owned, type_id)
    VALUES (?, ?, ?, ?)
  `);

  const typeMap = new Map<string, number>();
  const types = dbInstance.prepare("SELECT * FROM card_types").all() as { id: number, name: string }[];
  types.forEach(t => typeMap.set(t.name.toLowerCase(), t.id));

  const insertType = dbInstance.prepare("INSERT INTO card_types (name) VALUES (?)");

  let totalImported = 0;

  CSV_FILES.forEach((file) => {
    const filePath = path.join(CONFIG.DATA_DIR, file.name);
    if (!fs.existsSync(filePath)) {
      console.warn(`File not found: ${filePath}`);
      return;
    }

    let typeId = typeMap.get(file.type.toLowerCase());
    if (!typeId) {
      const res = insertType.run(file.type.toLowerCase());
      typeId = res.lastInsertRowid as number;
      typeMap.set(file.type.toLowerCase(), typeId);
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const records = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    records.forEach((record: any) => {
      const available = parseInt(record.Available) || 0;
      const inDeck = resetInDeck ? 0 : (parseInt(record['In deck']) || 0);
      const totalOwned = parseInt(record['Total Owned']) || (available + inDeck);

      const result = insertStmt.run(record.Name, record.Regulation || 'G', totalOwned, typeId);
      const cardId = result.lastInsertRowid as number;
      
      if (totalOwned > 0) {
        TransactionService.logTransaction(cardId, totalOwned, `CSV Import from ${file.name}`, 'inventory', dbInstance);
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
        SELECT id, total_owned FROM cards 
        WHERE name = ? AND regulation = ?
      `).get(assignment.name, assignment.regulation) as { id: number, total_owned: number } | undefined;

      if (newCard) {
        // Re-link
        dbInstance.prepare(`
          INSERT INTO deck_cards (deck_id, card_id, quantity)
          VALUES (?, ?, ?)
        `).run(assignment.deck_id, newCard.id, assignment.quantity);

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
