import { Router } from 'express';
import db, { getCards } from '../db/database.js';
import { TransactionService } from '../services/TransactionService.js';

const router = Router();

router.get('/regulations', (req, res) => {
  const regulations = db.prepare("SELECT DISTINCT regulation FROM cards WHERE regulation IS NOT NULL AND regulation != '' ORDER BY regulation").all();
  res.json(regulations.map((r: any) => r.regulation));
});

router.get('/', (req, res) => {
  const { type, regulation, name, limit, offset } = req.query;
  const cards = getCards({ 
    type: type as string, 
    regulation: regulation as string, 
    name: name as string,
    limit: limit ? parseInt(limit as string) : undefined,
    offset: offset ? parseInt(offset as string) : undefined
  });
  res.json(cards);
});

router.post('/', (req, res) => {
  const { name, type, regulation, available } = req.body;
  if (!name || !type) {
    return res.status(400).json({ error: 'Name and Type are required' });
  }
  try {
    const id = db.prepare(`
      INSERT INTO cards (name, type, regulation, available, inDeck)
      VALUES (?, ?, ?, ?, 0)
    `).run(name, type, regulation || '-', available || 0).lastInsertRowid;
    
    TransactionService.logTransaction(Number(id), available || 0, 'Manual Entry');
    res.status(201).json({ id, name, type, regulation, available });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
