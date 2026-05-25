import express from 'express';
import cardRoutes from './routes/cardRoutes.js';
import deckRoutes from './routes/deckRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import cardTypeRoutes from './routes/cardTypeRoutes.js';

const app = express();

app.use(express.json());

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/cards', cardRoutes);
app.use('/api/decks', deckRoutes);
app.use('/api/card-types', cardTypeRoutes);
app.use('/api', aiRoutes);
app.use('/api', inventoryRoutes);

export default app;
