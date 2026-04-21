import React from 'react';
import type { Card } from '../../../shared/types';
import './DeckEditor.css';

interface DeckEditorProps {
  deck: {
    id: number;
    name: string;
    description?: string;
    cards: (Card & { quantity: number })[];
  };
  onRemoveCard: (cardId: number) => void;
  onClose: () => void;
}

const DeckEditor: React.FC<DeckEditorProps> = ({ deck, onRemoveCard, onClose }) => {
  const totalCards = deck.cards.reduce((sum, c) => sum + c.quantity, 0);

  return (
    <div className="deck-editor">
      <div className="deck-editor-header">
        <button className="back-btn" onClick={onClose}>← Back</button>
        <h2>Editing: {deck.name}</h2>
        <div className="deck-count">{totalCards} / 60</div>
      </div>
      
      <div className="deck-cards-list">
        {deck.cards.map((card) => (
          <div key={card.id} className="deck-card-item">
            <div className="card-info">
              <span className="qty">{card.quantity}x</span>
              <span className="name">{card.name}</span>
            </div>
            <button className="remove-btn" onClick={() => onRemoveCard(card.id!)}>Remove</button>
          </div>
        ))}
        {deck.cards.length === 0 && <p className="empty-msg">No cards in this deck yet.</p>}
      </div>
    </div>
  );
};

export default DeckEditor;
