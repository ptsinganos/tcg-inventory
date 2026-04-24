import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import db, { initDb } from '../db/database.js';
import { CardType } from '../../../shared/types.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Find data directory relative to this file
const possibleDataPaths = [
  path.resolve(__dirname, '../../../data'),       // src/scripts/importCsv.ts -> root/data
  path.resolve(__dirname, '../../../../data'),    // dist/scripts/importCsv.js -> root/data
  path.resolve(__dirname, '../../../../../data'), // dist/backend/src/scripts/importCsv.js -> root/data
  path.resolve(process.cwd(), 'data'),            // from root
  path.resolve(process.cwd(), '../data'),         // from backend/
];

let dataDir = possibleDataPaths[0];
for (const p of possibleDataPaths) {
  if (fs.existsSync(p)) {
    dataDir = p;
    break;
  }
}

console.log(`[Import] Using data directory: ${dataDir}`);

const files = [
  { name: 'energies.csv', type: 'energy' },
  { name: 'items.csv', type: 'item' },
  { name: 'stadiums.csv', type: 'stadium' },
  { name: 'supporters.csv', type: 'supporter' },
  { name: 'tools.csv', type: 'tool' },
];

export const importCards = (dbInstance = db) => {
  // Initialize Database before import
  initDb(dbInstance);

  const insertStmt = dbInstance.prepare(`
    INSERT INTO cards (name, regulation, available, inDeck, type)
    VALUES (?, ?, ?, ?, ?)
  `);

  files.forEach((file) => {
    const filePath = path.join(dataDir, file.name);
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
        insertStmt.run(record.Name, record.Regulation || '-', available, inDeck, file.type);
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
