import { Router } from 'express';
import { DeckService } from '../services/DeckService.js';
import { validateDeck } from '../middleware/validation.js';

const router = Router();

router.get('/', (req, res) => {
  const decks = DeckService.getAllDecks();
  res.json(decks);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const deck = DeckService.getDeckById(parseInt(id as string));
  if (!deck) return res.status(404).json({ error: 'Deck not found' });
  res.json(deck);
});

router.post('/', validateDeck, (req, res) => {
  const { name, description } = req.body;
  const id = DeckService.createDeck(name, description);
  res.status(201).json({ id, name, description });
});

router.patch('/:id', (req, res) => {
  const { id } = req.params;
  const { name, description } = req.body;
  DeckService.updateDeck(parseInt(id), name, description);
  res.json({ success: true });
});

router.post('/:id/cards', (req, res) => {
  const { id } = req.params;
  const { cardId, quantity } = req.body;
  try {
    DeckService.addCardToDeck(parseInt(id as string), cardId, quantity);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id/cards/:cardId', (req, res) => {
  const { id, cardId } = req.params;
  const { quantity } = req.body;
  try {
    DeckService.removeCardFromDeck(parseInt(id as string), parseInt(cardId as string), quantity || 1);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  try {
    DeckService.deleteDeck(parseInt(id as string));
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
