import React, { useState } from 'react';
import type { Card } from '../../../shared/types';
import { updateDeckApi } from '../services/api';
import './DeckEditor.css';

interface DeckEditorProps {
  deck: {
    id: number;
    name: string;
    description?: string;
    cards: (Card & { quantity: number })[];
  };
  onAddCard: (cardId: number) => void;
  onRemoveCard: (cardId: number) => void;
  onBack: () => void;
}

const DeckEditor: React.FC<DeckEditorProps> = ({ deck, onAddCard, onRemoveCard, onBack }) => {
  const [description, setDescription] = useState(deck.description || '');
  const [isEditing, setIsEditing] = useState(false);
  const totalCards = deck.cards.reduce((sum, c) => sum + c.quantity, 0);

  const handleSaveDescription = async () => {
    try {
      await updateDeckApi(deck.id, undefined, description);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save description', error);
    }
  };

  return (
    <div className="deck-editor">
      <div className="deck-editor-header">
        <button className="back-to-list-btn" onClick={onBack} title="Back to All Decks">←</button>
        <h2>{deck.name}</h2>
        <div className={`deck-count ${totalCards === 60 ? 'full' : ''}`}>
          {totalCards} / 60
        </div>
      </div>
      
      <div className="deck-description">
        {isEditing ? (
          <div className="edit-desc-form">
            <textarea 
              value={description} 
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter deck description..."
            />
            <button onClick={handleSaveDescription}>Save</button>
            <button onClick={() => setIsEditing(false)}>Cancel</button>
          </div>
        ) : (
          <div className="view-desc" onClick={() => setIsEditing(true)}>
            <p>{description || 'Click to add a description...'}</p>
          </div>
        )}
      </div>
      
      <div className="deck-cards-list">
        {deck.cards.map((card) => (
          <div key={card.id} className={`deck-card-item status-border-${card.pool_status}`}>
            <div className="card-info">
              <div className="name-status-row">
                {card.pool_status && (
                  <span 
                    className={`status-dot dot-${card.pool_status}`} 
                    title={`${card.pool_status}: Owned ${card.total_owned}, Max Needed ${card.max_needed}, Cumulative ${card.cumulative_needed}`} 
                  />
                )}
                <span className="card-name">{card.name}</span>
              </div>
              <span className="card-type-tag">{card.type}</span>
            </div>
            <div className="quantity-controls">
              <button 
                className="qty-btn minus" 
                onClick={() => onRemoveCard(card.id!)}
                title="Remove 1"
              >−</button>
              <span className="qty-display">{card.quantity}</span>
              <button 
                className="qty-btn plus" 
                onClick={() => onAddCard(card.id!)}
                disabled={totalCards >= 60 || card.quantity >= (card.type === 'energy' ? 60 : 4)}
                title="Add 1"
              >+</button>
            </div>
          </div>
        ))}
        {deck.cards.length === 0 && (
          <div className="empty-deck-state">
            <p>Your deck is empty.</p>
            <p className="hint">Select cards from the Inventory to build your strategy.</p>
          </div>
        )}
      </div>
      <div className="deck-editor-footer">
        <p className="helper-text">Changes are saved automatically</p>
      </div>
    </div>
  );
};

export default DeckEditor;
