import React from 'react';
import type { Card } from '../../../shared/types';
import './CardGrid.css';

interface CardGridProps {
  cards: Card[];
  onAddToDeck?: (card: Card) => void;
  onRemoveFromDeck?: (cardId: number) => void;
  onEdit?: (card: Card) => void;
  deckCards?: (Card & { quantity: number })[];
  totalDeckCount?: number;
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

const CardGrid: React.FC<CardGridProps> = ({ 
  cards, 
  onAddToDeck, 
  onRemoveFromDeck,
  onEdit, 
  deckCards = [],
  totalDeckCount = 0,
  loading 
}) => {
  if (loading && cards.length === 0) {
    return (
      <div className="card-grid">
        {[...Array(8)].map((_, i) => <CardSkeleton key={i} />)}
      </div>
    );
  }

  const isDeckMode = !!onAddToDeck;

  return (
    <div className="card-grid">
      {cards.map((card) => {
        const cardInDeck = deckCards.find(c => c.id === card.id);
        const qtyInDeck = cardInDeck?.quantity || 0;
        // Shared Resource Pool: adding to deck doesn't require physical inventory
        const canAdd = totalDeckCount < 60 && 
                       qtyInDeck < (card.type === 'energy' ? 60 : 4);

        return (
          <div key={card.id} className={`card-item ${card.pool_status ? `border-${card.pool_status}` : ''}`}>
            <div className="card-header">
              <span className={`card-type type-${card.type.toLowerCase().replace(/\s+/g, '-')}`}>{card.type}</span>
              {card.pool_status && (
                <span className={`pool-status status-${card.pool_status}`}>
                  {card.pool_status}
                </span>
              )}
              <span className="card-reg">{card.regulation}</span>
            </div>
            <h4 className="card-name">{card.name}</h4>
            <div className="card-stats">
              <span>Owned: {card.total_owned}</span>
              {isDeckMode && <span className="in-deck-stat">In Deck: {qtyInDeck}</span>}
              {!isDeckMode && card.cumulative_needed !== undefined && (
                <span title="Total needed for all decks">Needed: {card.cumulative_needed}</span>
              )}
            </div>
            <div className="card-actions">
              {isDeckMode ? (
                <div className="card-qty-controls">
                  <button 
                    className="qty-btn minus"
                    onClick={() => onRemoveFromDeck?.(card.id!)}
                    disabled={qtyInDeck === 0}
                  >−</button>
                  <span className="qty-val">{qtyInDeck}</span>
                  <button 
                    className="qty-btn plus"
                    onClick={() => onAddToDeck(card)}
                    disabled={!canAdd}
                  >+</button>
                </div>
              ) : (
                <>
                  {onEdit && (
                    <button 
                      className="edit-button" 
                      onClick={() => onEdit(card)}
                    >
                      Edit
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
      {loading && [...Array(4)].map((_, i) => <CardSkeleton key={`loading-${i}`} />)}
    </div>
  );
};

export default CardGrid;
