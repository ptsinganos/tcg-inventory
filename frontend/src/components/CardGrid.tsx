import React from 'react';
import type { Card } from '../../../shared/types';
import './CardGrid.css';

interface CardGridProps {
  cards: Card[];
  onAddToDeck?: (card: Card) => void;
  onEdit?: (card: Card) => void;
  loading?: boolean;
}

const CardSkeleton = () => (
  <div className="card-item skeleton">
    <div className="skeleton-header"></div>
    <div className="skeleton-title"></div>
    <div className="skeleton-stats"></div>
    <div className="skeleton-button"></div>
  </div>
);

const CardGrid: React.FC<CardGridProps> = ({ cards, onAddToDeck, onEdit, loading }) => {
  if (loading && cards.length === 0) {
    return (
      <div className="card-grid">
        {[...Array(8)].map((_, i) => <CardSkeleton key={i} />)}
      </div>
    );
  }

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
          <div className="card-actions">
            {onAddToDeck && (
              <button 
                className="add-button" 
                onClick={() => onAddToDeck(card)}
                disabled={card.available <= 0}
              >
                Add to Deck
              </button>
            )}
            {onEdit && (
              <button 
                className="edit-button" 
                onClick={() => onEdit(card)}
              >
                Edit
              </button>
            )}
          </div>
        </div>
      ))}
      {loading && [...Array(4)].map((_, i) => <CardSkeleton key={`loading-${i}`} />)}
    </div>
  );
};

export default CardGrid;
