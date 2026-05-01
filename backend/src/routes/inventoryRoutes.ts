import { Router } from 'express';
import db from '../db/database.js';
import { TransactionService } from '../services/TransactionService.js';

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
