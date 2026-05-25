import { Router } from 'express';
import db from '../db/database.js';

const router = Router();

router.get('/export', (req, res) => {
  try {
    const cardTypes = db.prepare("SELECT * FROM card_types ORDER BY id ASC").all() as { id: number, name: string }[];
    const headers = ['ID', 'Name'];
    const rows = cardTypes.map(t => [t.id, `"${t.name}"`].join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=card_types_export.csv');
    res.send(csv);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/', (req, res) => {
  const cardTypes = db.prepare("SELECT * FROM card_types ORDER BY name").all();
  res.json(cardTypes);
});

router.post('/', (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }
  
  try {
    const stmt = db.prepare("INSERT INTO card_types (name) VALUES (?)");
    const result = stmt.run(name.toLowerCase());
    res.status(201).json({ id: result.lastInsertRowid, name: name.toLowerCase() });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT') {
      return res.status(400).json({ error: 'Card type already exists' });
    }
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }

  try {
    const stmt = db.prepare("UPDATE card_types SET name = ? WHERE id = ?");
    const result = stmt.run(name.toLowerCase(), id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Card type not found' });
    }
    
    res.json({ message: 'Card type updated successfully' });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT') {
      return res.status(400).json({ error: 'Card type name already exists' });
    }
    res.status(500).json({ error: error.message });
  }
});

export default router;
