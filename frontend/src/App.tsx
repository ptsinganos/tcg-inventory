import { useState, useEffect, useCallback } from 'react';
import Layout from './components/Layout';
import Sidebar from './components/Sidebar';
import FilterSidebar from './components/FilterSidebar';
import CardGrid from './components/CardGrid';
import DeckList from './components/DeckList';
import DeckEditor from './components/DeckEditor';
import CardForm from './components/CardForm';
import Chatbox from './components/Chatbox';
import Toast, { type ToastProps } from './components/Toast';
import type { Card, Deck } from '../../shared/types';
import './App.css';
import './components/Toast.css';

function App() {
  const [activeView, setActiveView] = useState<'cards' | 'decks' | 'add-card'>('cards');
  const [cards, setCards] = useState<Card[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<number | null>(null);
  const [selectedDeck, setSelectedDeck] = useState<any>(null);
  const [filters, setFilters] = useState({ type: '', regulation: '', name: '' });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<Omit<ToastProps, 'onClose'>[]>([]);
  const pageSize = 20;

  const addToast = useCallback((message: string, type: ToastProps['type'] = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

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

  const fetchCards = useCallback(async (p: number, reset: boolean = false) => {
    setLoading(true);
    try {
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
    } catch (err) {
      addToast('Failed to fetch cards', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, addToast, pageSize]);

  const fetchDecks = useCallback(async () => {
    try {
      const res = await fetch('/api/decks');
      const data = await res.json();
      setDecks(data);
    } catch (err) {
      addToast('Failed to fetch decks', 'error');
    }
  }, [addToast]);

  const fetchDeckDetails = useCallback(async (id: number) => {
    try {
      const res = await fetch(`/api/decks/${id}`);
      const data = await res.json();
      setSelectedDeck(data);
    } catch (err) {
      addToast('Failed to fetch deck details', 'error');
    }
  }, [addToast]);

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
    try {
      const res = await fetch('/api/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      const newDeck = await res.json();
      fetchDecks();
      setSelectedDeckId(newDeck.id);
      setActiveView('decks');
      addToast(`Deck "${name}" created!`, 'success');
    } catch (err) {
      addToast('Failed to create deck', 'error');
    }
  };

  const handleAddToDeck = async (card: Card) => {
    if (!selectedDeckId) {
      addToast('Please select or create a deck first', 'info');
      setActiveView('decks');
      return;
    }
    try {
      const res = await fetch(`/api/decks/${selectedDeckId}/cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId: card.id, quantity: 1 })
      });
      if (res.ok) {
        fetchCards(0, true);
        setPage(0);
        fetchDeckDetails(selectedDeckId);
        addToast(`Added ${card.name} to deck`, 'success');
      } else {
        const err = await res.json();
        addToast(err.error, 'error');
      }
    } catch (err) {
      addToast('Failed to add card to deck', 'error');
    }
  };

  const handleRemoveFromDeck = async (cardId: number) => {
    if (!selectedDeckId) return;
    try {
      const res = await fetch(`/api/decks/${selectedDeckId}/cards/${cardId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: 1 })
      });
      if (res.ok) {
        fetchCards(0, true);
        setPage(0);
        fetchDeckDetails(selectedDeckId);
        addToast('Removed card from deck', 'info');
      }
    } catch (err) {
      addToast('Failed to remove card from deck', 'error');
    }
  };

  const handleAiMutation = useCallback(() => {
    fetchCards(0, true);
    fetchDecks();
    if (selectedDeckId) fetchDeckDetails(selectedDeckId);
    addToast('AI updated inventory', 'info');
  }, [selectedDeckId, addToast]);

  return (
    <Layout 
      sidebar={<Sidebar activeView={activeView} onViewChange={setActiveView} />}
      chatbox={<Chatbox onMutation={handleAiMutation} />}
    >
      <div className="toast-container">
        {toasts.map(toast => (
          <Toast key={toast.id} {...toast} onClose={removeToast} />
        ))}
      </div>
      {activeView === 'cards' && (
        <div className="view-cards">
          <div className="cards-header">
            <h1>Card Inventory</h1>
            {selectedDeck && (
              <div className="active-deck-pill">
                <span>Editing: {selectedDeck.name} ({selectedDeck.cards.reduce((sum: number, c: any) => sum + c.quantity, 0)}/60)</span>
                <button className="close-pill-btn" onClick={() => setSelectedDeckId(null)}>×</button>
              </div>
            )}
          </div>
          <div className="cards-layout">
            <FilterSidebar filters={filters} onFilterChange={handleFilterChange} />
            <div className="cards-main">
              <CardGrid cards={cards} onAddToDeck={selectedDeckId ? handleAddToDeck : undefined} loading={loading} />
              <button className="load-more-btn" onClick={handleLoadMore} disabled={loading}>
                {loading ? 'Loading...' : 'Load More'}
              </button>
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
          onSuccess={() => { 
            fetchCards(0, true); 
            setActiveView('cards'); 
            addToast('Card added to inventory', 'success');
          }} 
          onError={(msg) => addToast(msg, 'error')}
          onCancel={() => setActiveView('cards')} 
        />
      )}
    </Layout>
  );
}

export default App;
