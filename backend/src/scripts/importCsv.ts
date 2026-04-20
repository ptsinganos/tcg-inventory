import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import db, { initDb } from '../db/database.js';
import { CardType } from '../../../shared/types.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.resolve(__dirname, '../../../data');

const files = [
  { name: 'energies.csv', type: 'energy' },
  { name: 'items.csv', type: 'item' },
  { name: 'stadiums.csv', type: 'stadium' },
  { name: 'supporters.csv', type: 'supporter' },
  { name: 'tools.csv', type: 'tool' },
];

const importCards = () => {
  // Initialize Database before import
  initDb();

  const insertStmt = db.prepare(`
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

    db.transaction(() => {
      records.forEach((record: any) => {
        const available = parseInt(record.Available) || 0;
        const inDeck = parseInt(record['In deck']) || 0;
        insertStmt.run(record.Name, record.Regulation || '-', available, inDeck, file.type);
      });
    })();

    console.log(`Imported ${records.length} cards from ${file.name}`);
  });
};

importCards();
console.log('CSV Import completed.');
