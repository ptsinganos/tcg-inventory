import db from '../db/database.js';
import { TransactionService } from './TransactionService.js';
import { Card } from '../../../shared/types.js';

interface DeckCard extends Card {
  quantity: number;
}

interface DeckWithCards {
  id: number;
  name: string;
  description?: string;
  cards: DeckCard[];
}

export class DeckService {
  static getAllDecks() {
    return db.prepare('SELECT * FROM decks').all() as { id: number; name: string; description?: string }[];
  }

  static getAllDeckCards() {
    return db.prepare('SELECT * FROM deck_cards').all() as { deck_id: number; card_id: number; quantity: number }[];
  }

  static getDeckById(id: number): DeckWithCards | null {
    const deck = db.prepare('SELECT * FROM decks WHERE id = ?').get(id) as { id: number; name: string; description?: string } | undefined;
    if (!deck) return null;
    
    const cards = db.prepare(`
      SELECT c.*, dc.quantity 
      FROM cards c 
      JOIN deck_cards dc ON c.id = dc.card_id 
      WHERE dc.deck_id = ?
    `).all(id) as DeckCard[];
    
    return { ...deck, cards };
  }

  static createDeck(name: string, description?: string) {
    const stmt = db.prepare('INSERT INTO decks (name, description) VALUES (?, ?)');
    const result = stmt.run(name, description);
    return result.lastInsertRowid;
  }

  static updateDeck(id: number, name?: string, description?: string) {
    let query = 'UPDATE decks SET';
    const params = [];
    if (name) {
      query += ' name = ?,';
      params.push(name);
    }
    if (description !== undefined) {
      query += ' description = ?,';
      params.push(description);
    }
    query = query.replace(/,$/, '') + ' WHERE id = ?';
    params.push(id);
    db.prepare(query).run(...params);
  }

  static addCardToDeck(deckId: number, cardId: number, quantity: number) {
    const card = db.prepare('SELECT name, type, available, inDeck FROM cards WHERE id = ?').get(cardId) as Card | undefined;
    if (!card) throw new Error('Card not found');
    if (card.available < quantity) throw new Error('Not enough cards available in inventory');

    const deck = this.getDeckById(deckId);
    if (!deck) throw new Error('Deck not found');

    const currentTotal = deck.cards.reduce((sum, c) => sum + c.quantity, 0);
    if (currentTotal + quantity > 60) {
      throw new Error('Deck cannot exceed 60 cards');
    }

    // Check "Max 4" rule
    const existingInDeck = deck.cards.find((c) => c.id === cardId)?.quantity ?? 0;
    if (existingInDeck + quantity > 4) {
      throw new Error(`Cannot have more than 4 copies of "${card.name}"`);
    }

    const transaction = db.transaction(() => {
      db.prepare(`
        INSERT INTO deck_cards (deck_id, card_id, quantity) 
        VALUES (?, ?, ?)
        ON CONFLICT(deck_id, card_id) DO UPDATE SET quantity = quantity + ?
      `).run(deckId, cardId, quantity, quantity);

      db.prepare('UPDATE cards SET available = available - ?, inDeck = inDeck + ? WHERE id = ?')
        .run(quantity, quantity, cardId);

      TransactionService.logTransaction(cardId, -quantity, `Added ${quantity} to deck "${deck.name}" (ID: ${deckId})`, 'deck');
    });

    transaction();
  }

  static removeCardFromDeck(deckId: number, cardId: number, quantity: number) {
    const deck = this.getDeckById(deckId);
    if (!deck) throw new Error('Deck not found');
    
    const deckCard = deck.cards.find((c) => c.id === cardId);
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
      TransactionService.logTransaction(cardId, quantity, `Removed ${quantity} from deck "${deck.name}" (ID: ${deckId})`, 'deck');
    });

    transaction();
  }

  static deleteDeck(id: number) {
    const cardsInDeck = db.prepare('SELECT card_id, quantity FROM deck_cards WHERE deck_id = ?').all(id) as { card_id: number; quantity: number }[];
    
    const transaction = db.transaction(() => {
      for (const item of cardsInDeck) {
        this.removeCardFromDeck(id, item.card_id, item.quantity);
      }
      db.prepare('DELETE FROM decks WHERE id = ?').run(id);
    });

    transaction();
  }
}
