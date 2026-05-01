import { Router } from 'express';
import db from '../db/database.js';
import { TransactionService } from '../services/TransactionService.js';
import { replaceInventory, importCards } from '../scripts/importCsv.js';

const router = Router();

router.get('/inventory', (req, res) => {
  const summary = db.prepare(`
    SELECT 
      SUM(available) as totalAvailable,
      SUM(inDeck) as totalInDecks,
      COUNT(*) as uniqueCards
    FROM cards
  `).get();
  res.json(summary);
});

router.get('/inventory/export', (req, res) => {
  try {
    const cards = db.prepare('SELECT * FROM cards').all();
    // Simple CSV conversion
    const headers = ['Name', 'Regulation', 'Available', 'In deck', 'Type'];
    const rows = cards.map((c: any) => 
      [`"${c.name}"`, `"${c.regulation}"`, c.available, c.inDeck, `"${c.type}"`].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=inventory_export.csv');
    res.send(csv);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
  } catch (error: any) {
    console.error('Import error:', error);
    res.status(500).json({ error: error.message });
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
