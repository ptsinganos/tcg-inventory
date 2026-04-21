import db from '../db/database.js';
import { TransactionService } from './TransactionService.js';

export class DeckService {
  static getAllDecks() {
    return db.prepare('SELECT * FROM decks').all();
  }

  static getDeckById(id: number) {
    const deck = db.prepare('SELECT * FROM decks WHERE id = ?').get(id);
    if (!deck) return null;
    
    const cards = db.prepare(`
      SELECT c.*, dc.quantity 
      FROM cards c 
      JOIN deck_cards dc ON c.id = dc.card_id 
      WHERE dc.deck_id = ?
    `).all(id);
    
    return { ...deck, cards };
  }

  static createDeck(name: string, description?: string) {
    const stmt = db.prepare('INSERT INTO decks (name, description) VALUES (?, ?)');
    const result = stmt.run(name, description);
    return result.lastInsertRowid;
  }

  static addCardToDeck(deckId: number, cardId: number, quantity: number) {
    const card = db.prepare('SELECT available, inDeck FROM cards WHERE id = ?').get(cardId) as any;
    if (!card || card.available < quantity) {
      throw new Error('Not enough cards available');
    }

    const transaction = db.transaction(() => {
      // Add to deck_cards
      db.prepare(`
        INSERT INTO deck_cards (deck_id, card_id, quantity) 
        VALUES (?, ?, ?)
        ON CONFLICT(deck_id, card_id) DO UPDATE SET quantity = quantity + ?
      `).run(deckId, cardId, quantity, quantity);

      // Update card counts
      db.prepare('UPDATE cards SET available = available - ?, inDeck = inDeck + ? WHERE id = ?')
        .run(quantity, quantity, cardId);

      // Log transaction
      TransactionService.logTransaction(cardId, -quantity, `Added to deck ${deckId}`);
    });

    transaction();
  }

  static removeCardFromDeck(deckId: number, cardId: number, quantity: number) {
    const deckCard = db.prepare('SELECT quantity FROM deck_cards WHERE deck_id = ? AND card_id = ?').get(deckId, cardId) as any;
    if (!deckCard || deckCard.quantity < quantity) {
      throw new Error('Not enough cards in deck');
    }

    const transaction = db.transaction(() => {
      // Update deck_cards
      if (deckCard.quantity === quantity) {
        db.prepare('DELETE FROM deck_cards WHERE deck_id = ? AND card_id = ?').run(deckId, cardId);
      } else {
        db.prepare('UPDATE deck_cards SET quantity = quantity - ? WHERE deck_id = ? AND card_id = ?').run(quantity, deckId, cardId);
      }

      // Update card counts
      db.prepare('UPDATE cards SET available = available + ?, inDeck = inDeck - ? WHERE id = ?')
        .run(quantity, quantity, cardId);

      // Log transaction
      TransactionService.logTransaction(cardId, quantity, `Removed from deck ${deckId}`);
    });

    transaction();
  }

  static deleteDeck(id: number) {
    const cardsInDeck = db.prepare('SELECT card_id, quantity FROM deck_cards WHERE deck_id = ?').all(id) as any[];
    
    const transaction = db.transaction(() => {
      for (const item of cardsInDeck) {
        this.removeCardFromDeck(id, item.card_id, item.quantity);
      }
      db.prepare('DELETE FROM decks WHERE id = ?').run(id);
    });

    transaction();
  }
}
