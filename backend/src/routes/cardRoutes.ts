import { Router } from 'express';
import db, { getCards, createCard, updateCard } from '../db/database.js';

const router = Router();

const VALID_REGULATIONS = /^[D-Z]|-$/;

router.get('/regulations', (req, res) => {
  const regulations = db.prepare("SELECT DISTINCT regulation FROM cards WHERE regulation IS NOT NULL AND regulation != '' ORDER BY regulation").all();
  res.json(regulations.map((r: any) => r.regulation));
});

router.get('/', (req, res) => {
  const { type, regulation, name, pool_status, limit, offset } = req.query;
  const cards = getCards({ 
    type: type as string, 
    regulation: regulation as string, 
    name: name as string,
    pool_status: pool_status as string,
    limit: limit ? parseInt(limit as string) : undefined,
    offset: offset ? parseInt(offset as string) : undefined
  });
  res.json(cards);
});

router.post('/', (req, res) => {
  const { name, type, regulation, total_owned } = req.body;
  if (!name || !type) {
    return res.status(400).json({ error: 'Name and Type are required' });
  }
  if (regulation && regulation !== '' && !VALID_REGULATIONS.test(regulation)) {
    return res.status(400).json({ error: 'Invalid regulation mark. Must be a single uppercase letter (D-Z) or "-"' });
  }
  try {
    const total = total_owned !== undefined ? parseInt(total_owned as string) : 0;
                 
    const id = createCard({ 
      name, 
      type, 
      regulation: regulation || '-', 
      total_owned: total
    });
    
    res.status(201).json({ id, name, type, regulation, total_owned: total });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name, type, regulation, total_owned } = req.body;
  
  if (regulation && regulation !== '' && !VALID_REGULATIONS.test(regulation)) {
    return res.status(400).json({ error: 'Invalid regulation mark. Must be a single uppercase letter (D-Z) or "-"' });
  }

  try {
    updateCard(parseInt(id), { 
      name, 
      type, 
      regulation, 
      total_owned: total_owned !== undefined ? parseInt(total_owned as string) : undefined
    });
    res.json({ message: 'Card updated successfully' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
