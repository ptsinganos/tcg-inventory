import React from 'react';
import type { Card } from '../../../shared/types';
import './CardGrid.css';

interface CardGridProps {
  cards: Card[];
  onAddToDeck?: (card: Card) => void;
}

const CardGrid: React.FC<CardGridProps> = ({ cards, onAddToDeck }) => {
  return (
    <div className="card-grid">
      {cards.map((card) => (
        <div key={card.id} className="card-item">
          <div className="card-header">
            <span className={`card-type type-${card.type}`}>{card.type}</span>
            <span className="card-reg">{card.regulation}</span>
          </div>
          <h4 className="card-name">{card.name}</h4>
          <div className="card-stats">
            <span>Available: {card.available}</span>
            <span>In Deck: {card.inDeck}</span>
          </div>
          {onAddToDeck && (
            <button 
              className="add-button" 
              onClick={() => onAddToDeck(card)}
              disabled={card.available <= 0}
            >
              Add to Deck
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default CardGrid;
