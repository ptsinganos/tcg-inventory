import React from 'react';
import type { Deck } from '../../../shared/types';
import './DeckList.css';

interface DeckListProps {
  decks: Deck[];
  onSelectDeck: (id: number) => void;
  onCreateDeck: () => void;
  loading?: boolean;
}

const DeckList: React.FC<DeckListProps> = ({ decks, onSelectDeck, onCreateDeck, loading }) => {
  if (loading && decks.length === 0) {
    return <div className="deck-list-container"><p>Loading decks...</p></div>;
  }
  return (
    <div className="deck-list-container">
      <div className="deck-list-header">
        <h2>Your Decks</h2>
        <button className="create-deck-btn" onClick={onCreateDeck}>+ New Deck</button>
      </div>
      <div className="deck-grid">
        {decks.map((deck) => (
          <div key={deck.id} className="deck-card" onClick={() => onSelectDeck(deck.id)}>
            <h3>{deck.name}</h3>
            <p>{deck.description || 'No description'}</p>
          </div>
        ))}
        {decks.length === 0 && <p>No decks found. Create one!</p>}
      </div>
    </div>
  );
};

export default DeckList;
