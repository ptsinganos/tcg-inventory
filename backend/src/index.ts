import express, { Request, Response, NextFunction } from 'express';
import db, { initDb, getCards } from './db/database.js';
import { DeckService } from './services/DeckService.js';
import { TransactionService } from './services/TransactionService.js';

const app = express();
const port = process.env.PORT || 3001;

app.use(express.json());

// Initialize Database
initDb();
console.log('Database initialized');

// Middleware for validation
const validateDeck = (req: Request, res: Response, next: NextFunction) => {
  const { name } = req.body;
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ error: 'Deck name is required' });
  }
  next();
};

app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Cards API
app.get('/api/cards', (req: Request, res: Response) => {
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

app.post('/api/cards', (req: Request, res: Response) => {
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

// Decks API
app.get('/api/decks', (req: Request, res: Response) => {
  const decks = DeckService.getAllDecks();
  res.json(decks);
});

app.get('/api/decks/:id', (req: Request, res: Response) => {
  const deck = DeckService.getDeckById(parseInt(req.params.id));
  if (!deck) return res.status(404).json({ error: 'Deck not found' });
  res.json(deck);
});

app.post('/api/decks', validateDeck, (req: Request, res: Response) => {
  const { name, description } = req.body;
  const id = DeckService.createDeck(name, description);
  res.status(201).json({ id, name, description });
});

app.post('/api/decks/:id/cards', (req: Request, res: Response) => {
  const { cardId, quantity } = req.body;
  try {
    DeckService.addCardToDeck(parseInt(req.params.id), cardId, quantity);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/decks/:id/cards/:cardId', (req: Request, res: Response) => {
  const { quantity } = req.body; // How many to remove
  try {
    DeckService.removeCardFromDeck(parseInt(req.params.id), parseInt(req.params.cardId), quantity || 1);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/decks/:id', (req: Request, res: Response) => {
  try {
    DeckService.deleteDeck(parseInt(req.params.id));
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Inventory API
app.get('/api/inventory', (req: Request, res: Response) => {
  const summary = db.prepare(`
    SELECT 
      SUM(available) as totalAvailable,
      SUM(inDeck) as totalInDecks,
      COUNT(*) as uniqueCards
    FROM cards
  `).get();
  res.json(summary);
});

app.get('/api/transactions', (req: Request, res: Response) => {
  const logs = TransactionService.getLogs();
  res.json(logs);
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
