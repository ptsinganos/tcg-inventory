import { Router } from 'express';
import { parse } from 'csv-parse/sync';
import db from '../db/database.js';
import { TransactionService } from '../services/TransactionService.js';
import { replaceInventory, importCards } from '../scripts/importCsv.js';
import { InventoryCsvRecord, DeckCsvRecord, DeckCardCsvRecord } from '../../../shared/types.js';

const router = Router();

router.get('/inventory', (req, res) => {
  const summary = db.prepare(`
    SELECT 
      SUM(total_owned) as totalOwned,
      COUNT(*) as uniqueCards
    FROM cards
  `).get();
  res.json(summary);
});

interface Card {
  id: number;
  name: string;
  regulation: string;
  total_owned: number;
  type: string;
}

router.get('/inventory/export', (req, res) => {
  try {
    const cards = db.prepare(`
      SELECT c.id, c.name, c.regulation, c.total_owned, ct.name as type
      FROM cards c
      LEFT JOIN card_types ct ON c.type_id = ct.id
    `).all() as Card[];
    // Simple CSV conversion
    const headers = ['ID', 'Name', 'Regulation', 'Total Owned', 'Type'];
    const rows = cards.map((c) => 
      [c.id, `"${c.name}"`, `"${c.regulation}"`, c.total_owned, `"${c.type}"`].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=inventory_export.csv');
    res.send(csv);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: message });
  }
});

router.post('/inventory/restore', (req, res) => {
  const { inventoryCsv, decksCsv, deckCardsCsv, cardTypesCsv } = req.body;
  
  if (!inventoryCsv || !decksCsv || !deckCardsCsv) {
    return res.status(400).json({ error: 'All three main CSV files (inventory, decks, deck_cards) are required for restore.' });
  }

  try {
    db.transaction(() => {
      // 1. Wipe everything
      db.prepare('DELETE FROM transaction_logs').run();
      db.prepare('DELETE FROM deck_cards').run();
      db.prepare('DELETE FROM decks').run();
      db.prepare('DELETE FROM cards').run();
      db.prepare('DELETE FROM card_types').run();
      
      // Reset sequences
      db.prepare("DELETE FROM sqlite_sequence WHERE name='cards'").run();
      db.prepare("DELETE FROM sqlite_sequence WHERE name='decks'").run();
      db.prepare("DELETE FROM sqlite_sequence WHERE name='card_types'").run();

      // 1b. Restore Card Types if provided
      const typeMap = new Map<string, number>();
      const insertType = db.prepare("INSERT INTO card_types (id, name) VALUES (?, ?)");
      const insertTypeSimple = db.prepare("INSERT INTO card_types (name) VALUES (?)");

      if (cardTypesCsv) {
        const typeRecords = parse(cardTypesCsv, { columns: true, skip_empty_lines: true, trim: true }) as any[];
        for (const r of typeRecords) {
          const id = parseInt(r.ID);
          const name = r.Name.toLowerCase();
          insertType.run(id, name);
          typeMap.set(name, id);
        }
      }

      // 2. Restore Cards
      const cardRecords = parse(inventoryCsv, { columns: true, skip_empty_lines: true, trim: true }) as any[];
      const insertCard = db.prepare(`
        INSERT INTO cards (id, name, regulation, total_owned, type_id)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      for (const r of cardRecords) {
        const available = parseInt(r.Available || '0');
        const inDeck = parseInt(r['In deck'] || '0');
        const totalOwned = parseInt(r['Total Owned'] || String(available + inDeck));

        let typeId = typeMap.get(r.Type.toLowerCase());
        if (!typeId) {
          const res = insertTypeSimple.run(r.Type.toLowerCase());
          typeId = res.lastInsertRowid as number;
          typeMap.set(r.Type.toLowerCase(), typeId);
        }

        insertCard.run(
          parseInt(r.ID), 
          r.Name, 
          r.Regulation, 
          totalOwned,
          typeId
        );
      }

      // 3. Restore Decks
      const deckRecords = parse(decksCsv, { columns: true, skip_empty_lines: true, trim: true }) as DeckCsvRecord[];
      const insertDeck = db.prepare(`
        INSERT INTO decks (id, name, description)
        VALUES (?, ?, ?)
      `);
      for (const r of deckRecords) {
        insertDeck.run(parseInt(r.ID), r.Name, r.Description);
      }

      // 4. Restore Deck Cards
      const mappingRecords = parse(deckCardsCsv, { columns: true, skip_empty_lines: true, trim: true }) as DeckCardCsvRecord[];
      const insertMapping = db.prepare(`
        INSERT INTO deck_cards (deck_id, card_id, quantity)
        VALUES (?, ?, ?)
      `);
      for (const r of mappingRecords) {
        insertMapping.run(parseInt(r['Deck ID']), parseInt(r['Card ID']), parseInt(r.Quantity));
      }
    })();

    res.json({ message: 'Database restored successfully from backup.' });
  } catch (error: unknown) {
    console.error('Restore error:', error);
    const message = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: message });
  }
});

router.post('/inventory/import', (req, res) => {
  const { mode } = req.body;
  try {
    if (mode === 'reset') {
      importCards();
      res.json({ message: 'Database reset and imported successfully' });
    } else {
      const result = replaceInventory();
      res.json({ message: 'Inventory replaced successfully', ...result });
    }
  } catch (error: unknown) {
    console.error('Import error:', error);
    const message = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: message });
  }
});

router.get('/transactions', (req, res) => {
  const { limit, offset, type } = req.query;
  const logs = TransactionService.getLogs(
    limit ? parseInt(limit as string) : undefined,
    offset ? parseInt(offset as string) : undefined,
    type as string
  );
  const total = TransactionService.countLogs(type as string);
  res.json({ logs, total });
});

export default router;
