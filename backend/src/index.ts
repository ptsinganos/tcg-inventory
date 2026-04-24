import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env from current dir, backend dir, or root dir
dotenv.config(); // default: .env in CWD

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// List of possible paths to the root .env relative to this file
const possiblePaths = [
  path.resolve(__dirname, '../../.env'),       // src/index.ts -> root
  path.resolve(__dirname, '../../../.env'),    // dist/index.js -> root (when dist matches src structure)
  path.resolve(process.cwd(), '.env'),         // from root
  path.resolve(process.cwd(), '../.env'),      // from backend/
];

for (const p of possiblePaths) {
  dotenv.config({ path: p });
}

console.log(`[Backend] Environment loaded. MODEL_NAME: ${process.env.MODEL_NAME || 'not set'}`);
console.log(`[Backend] CWD: ${process.cwd()}`);
console.log(`[Backend] index.js location: ${__dirname}`);

import express, { Request, Response, NextFunction } from 'express';
import db, { initDb, getCards } from './db/database.js';
import { importCards } from './scripts/importCsv.js';
import { DeckService } from './services/DeckService.js';
import { TransactionService } from './services/TransactionService.js';
import { AiService } from './services/AiService.js';

const app = express();
const port = process.env.PORT || 3001;

app.use(express.json());

// Initialize Database
initDb();
const cardCount = db.prepare('SELECT COUNT(*) as count FROM cards').get() as { count: number };
if (cardCount.count === 0) {
  console.log('Database empty, importing CSV data...');
  importCards();
}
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
  const { id } = req.params;
  const deck = DeckService.getDeckById(parseInt(id as string));
  if (!deck) return res.status(404).json({ error: 'Deck not found' });
  res.json(deck);
});

app.post('/api/decks', validateDeck, (req: Request, res: Response) => {
  const { name, description } = req.body;
  const id = DeckService.createDeck(name, description);
  res.status(201).json({ id, name, description });
});

app.post('/api/decks/:id/cards', (req: Request, res: Response) => {
  const { id } = req.params;
  const { cardId, quantity } = req.body;
  try {
    DeckService.addCardToDeck(parseInt(id as string), cardId, quantity);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/decks/:id/cards/:cardId', (req: Request, res: Response) => {
  const { id, cardId } = req.params;
  const { quantity } = req.body; // How many to remove
  try {
    DeckService.removeCardFromDeck(parseInt(id as string), parseInt(cardId as string), quantity || 1);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/decks/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    DeckService.deleteDeck(parseInt(id as string));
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

app.post('/api/chat', async (req: Request, res: Response) => {
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Messages array is required' });
  }

  try {
    const response = await AiService.chat(messages);
    res.json(response);
  } catch (error: any) {
    console.error('AI Service Error:', error);
    res.status(500).json({ error: error.message });
  }
});

const server = app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log(`AI Model: ${process.env.MODEL_NAME}`);
  console.log(`VLLM URL: ${process.env.VLLM_API_URL}`);
});

// Graceful shutdown
const shutdown = () => {
  console.log('\n[Backend] Shutdown signal received: closing HTTP server');
  server.close(() => {
    console.log('[Backend] HTTP server closed');
    db.close(); // Close SQLite connection
    console.log('[Backend] Database connection closed. Exiting process.');
    process.exit(0);
  });
  
  // If not closed in 5 seconds, force exit
  setTimeout(() => {
    console.error('[Backend] Could not close connections in time, forcing shut down');
    process.exit(1);
  }, 5000);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
