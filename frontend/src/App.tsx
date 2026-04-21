import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Sidebar from './components/Sidebar';
import FilterSidebar from './components/FilterSidebar';
import CardGrid from './components/CardGrid';
import DeckList from './components/DeckList';
import DeckEditor from './components/DeckEditor';
import CardForm from './components/CardForm';
import type { Card, Deck } from '../../shared/types';
import './App.css';

function App() {
  const [activeView, setActiveView] = useState<'cards' | 'decks' | 'add-card'>('cards');
  const [cards, setCards] = useState<Card[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<number | null>(null);
  const [selectedDeck, setSelectedDeck] = useState<any>(null);
  const [filters, setFilters] = useState({ type: '', regulation: '', name: '' });
  const [page, setPage] = useState(0);
  const pageSize = 20;

  useEffect(() => {
    setPage(0);
    fetchCards(0, true);
  }, [filters]);

  useEffect(() => {
    fetchDecks();
  }, []);

  useEffect(() => {
    if (selectedDeckId) {
      fetchDeckDetails(selectedDeckId);
    } else {
      setSelectedDeck(null);
    }
  }, [selectedDeckId]);

  const fetchCards = async (p: number, reset: boolean = false) => {
    const params = new URLSearchParams({
      ...filters,
      limit: pageSize.toString(),
      offset: (p * pageSize).toString()
    }).toString();
    const res = await fetch(`/api/cards?${params}`);
    const data = await res.json();
    if (reset) {
      setCards(data);
    } else {
      setCards(prev => [...prev, ...data]);
    }
  };

  const fetchDecks = async () => {
    const res = await fetch('/api/decks');
    const data = await res.json();
    setDecks(data);
  };

  const fetchDeckDetails = async (id: number) => {
    const res = await fetch(`/api/decks/${id}`);
    const data = await res.json();
    setSelectedDeck(data);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchCards(nextPage);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleCreateDeck = async () => {
    const name = prompt('Enter deck name:');
    if (!name) return;
    const res = await fetch('/api/decks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    const newDeck = await res.json();
    fetchDecks();
    setSelectedDeckId(newDeck.id);
    setActiveView('decks');
  };

  const handleAddToDeck = async (card: Card) => {
    if (!selectedDeckId) {
      alert('Please select or create a deck first');
      setActiveView('decks');
      return;
    }
    const res = await fetch(`/api/decks/${selectedDeckId}/cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardId: card.id, quantity: 1 })
    });
    if (res.ok) {
      // Refresh current page of cards or just update local state?
      // For simplicity, let's refresh cards (might be slow if scrolled far)
      // Actually, updating local state is better for UX, but let's stick to simple refresh for now.
      fetchCards(0, true);
      setPage(0);
      fetchDeckDetails(selectedDeckId);
    } else {
      const err = await res.json();
      alert(err.error);
    }
  };

  const handleRemoveFromDeck = async (cardId: number) => {
    if (!selectedDeckId) return;
    const res = await fetch(`/api/decks/${selectedDeckId}/cards/${cardId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: 1 })
    });
    if (res.ok) {
      fetchCards(0, true);
      setPage(0);
      fetchDeckDetails(selectedDeckId);
    }
  };

  return (
    <Layout sidebar={<Sidebar activeView={activeView} onViewChange={setActiveView} />}>
      {activeView === 'cards' && (
        <div className="view-cards">
          <div className="cards-header">
            <h1>Card Inventory</h1>
            {selectedDeck && (
              <div className="active-deck-pill">
                <span>Editing: {selectedDeck.name} ({selectedDeck.cards.reduce((sum: number, c: any) => sum + c.quantity, 0)}/60)</span>
                <button className="close-pill-btn" onClick={() => setSelectedDeckId(null)}>×</button>
              </div>
            )}          </div>
          <div className="cards-layout">
            <FilterSidebar filters={filters} onFilterChange={handleFilterChange} />
            <div className="cards-main">
              <CardGrid cards={cards} onAddToDeck={selectedDeckId ? handleAddToDeck : undefined} />
              <button className="load-more-btn" onClick={handleLoadMore}>Load More</button>
            </div>
          </div>
        </div>
      )}
      {activeView === 'decks' && !selectedDeck && (
        <DeckList 
          decks={decks} 
          onSelectDeck={setSelectedDeckId} 
          onCreateDeck={handleCreateDeck} 
        />
      )}
      {activeView === 'decks' && selectedDeck && (
        <div className="deck-editor-view">
          <DeckEditor 
            deck={selectedDeck} 
            onRemoveCard={handleRemoveFromDeck} 
            onClose={() => setSelectedDeckId(null)} 
          />
          <div className="deck-add-more">
            <h3>Add more cards</h3>
            <button onClick={() => setActiveView('cards')}>Open Card Browser</button>
          </div>
        </div>
      )}
      {activeView === 'add-card' && (
        <CardForm 
          onSuccess={() => { fetchCards(0, true); setActiveView('cards'); }} 
          onCancel={() => setActiveView('cards')} 
        />
      )}
    </Layout>
  );
}

export default App;
