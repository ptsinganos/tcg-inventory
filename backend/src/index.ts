import express, { Request, Response } from 'express';
import db, { initDb } from './db/database.js';

const app = express();
const port = process.env.PORT || 3001;

app.use(express.json());

// Initialize Database
initDb();
console.log('Database initialized');

app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.get('/api/cards', (req: Request, res: Response) => {
  const cards = db.prepare('SELECT * FROM cards').all();
  res.json(cards);
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
