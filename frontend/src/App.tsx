import { useState, useCallback } from 'react';
import Layout from './components/Layout';
import Sidebar from './components/Sidebar';
import FilterSidebar from './components/FilterSidebar';
import CardGrid from './components/CardGrid';
import DeckList from './components/DeckList';
import DeckEditor from './components/DeckEditor';
import CardForm from './components/CardForm';
import TransactionList from './components/TransactionList';
import Chatbox from './components/Chatbox';
import Toast, { type ToastProps } from './components/Toast';
import { useCards } from './hooks/useCards';
import { useDecks } from './hooks/useDecks';
import { VIEWS, type View } from './constants';
import type { Card } from '../../shared/types';
import './App.css';
import './components/Toast.css';

function App() {
  const [activeView, setActiveView] = useState<View>(VIEWS.CARDS);
  const [filters, setFilters] = useState({ type: '', regulation: '', name: '' });
  const [toasts, setToasts] = useState<Omit<ToastProps, 'onClose'>[]>([]);
  const [editingCard, setEditingCard] = useState<Card | null>(null);

  const { 
    cards, 
    loading: loadingCards, 
    loadMore, 
    hasNextPage, 
    isFetchingNextPage 
  } = useCards(filters);

  const { 
    decks, 
    selectedDeck, 
    selectedDeckId, 
    setSelectedDeckId, 
    createDeck, 
    addCardToDeck, 
    removeCardFromDeck,
    loading: loadingDecks
  } = useDecks();

  const addToast = useCallback((message: string, type: ToastProps['type'] = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleCreateDeck = async () => {
    const name = prompt('Enter deck name:');
    if (!name) return;
    try {
      await createDeck(name);
      setActiveView(VIEWS.DECKS);
      addToast(`Deck "${name}" created!`, 'success');
    } catch (err) {
      addToast('Failed to create deck', 'error');
    }
  };

  const handleAddToDeck = async (card: Card) => {
    if (!selectedDeckId) {
      addToast('Please select or create a deck first', 'info');
      setActiveView(VIEWS.DECKS);
      return;
    }
    if (card.id === undefined) {
      addToast('Card ID is missing', 'error');
      return;
    }
    try {
      await addCardToDeck(card.id, 1);
      addToast(`Added ${card.name} to deck`, 'success');
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleRemoveFromDeck = async (cardId: number) => {
    try {
      await removeCardFromDeck(cardId, 1);
      addToast('Removed card from deck', 'info');
    } catch (err) {
      addToast('Failed to remove card from deck', 'error');
    }
  };

  const handleAiMutation = useCallback(() => {
    addToast('AI updated inventory', 'info');
  }, [addToast]);

  const handleEditCard = (card: Card) => {
    setEditingCard(card);
    setActiveView(VIEWS.ADD_CARD);
  };

  const handleCancelForm = () => {
    setEditingCard(null);
    setActiveView(VIEWS.CARDS);
  };

  const totalCardsInDeck = selectedDeck?.cards.reduce((sum: number, c: any) => sum + c.quantity, 0) ?? 0;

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
      {activeView === VIEWS.CARDS && (
        <div className="view-cards">
          <div className="cards-header">
            <h1>Card Inventory</h1>
            {selectedDeck && (
              <div className="active-deck-pill">
                <span>Editing: {selectedDeck.name} ({totalCardsInDeck}/60)</span>
                <button className="close-pill-btn" onClick={() => setSelectedDeckId(null)}>×</button>
              </div>
            )}
          </div>
          <div className="cards-layout">
            <FilterSidebar filters={filters} onFilterChange={handleFilterChange} />
            <div className="cards-main">
              <CardGrid 
                cards={cards} 
                onAddToDeck={selectedDeckId ? handleAddToDeck : undefined} 
                onEdit={handleEditCard}
                loading={loadingCards} 
              />
              {hasNextPage && (
                <button className="load-more-btn" onClick={() => loadMore()} disabled={isFetchingNextPage}>
                  {isFetchingNextPage ? 'Loading...' : 'Load More'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {activeView === VIEWS.DECKS && !selectedDeck && (
        <DeckList 
          decks={decks} 
          onSelectDeck={setSelectedDeckId} 
          onCreateDeck={handleCreateDeck} 
          loading={loadingDecks}
        />
      )}
      {activeView === VIEWS.DECKS && selectedDeck && (
        <div className="deck-editor-view">
          <DeckEditor 
            deck={selectedDeck} 
            onRemoveCard={handleRemoveFromDeck} 
            onClose={() => setSelectedDeckId(null)} 
          />
          <div className="deck-add-more">
            <h3>Add more cards</h3>
            <button onClick={() => setActiveView(VIEWS.CARDS)}>Open Card Browser</button>
          </div>
        </div>
      )}
      {activeView === VIEWS.ADD_CARD && (
        <CardForm 
          initialData={editingCard || undefined}
          onSuccess={() => { 
            setActiveView(VIEWS.CARDS); 
            addToast(editingCard ? 'Card updated' : 'Card added to inventory', 'success');
            setEditingCard(null);
          }} 
          onError={(msg) => addToast(msg, 'error')}
          onCancel={handleCancelForm} 
        />
      )}
      {activeView === VIEWS.TRANSACTIONS && (
        <TransactionList />
      )}
    </Layout>
  );
}

export default App;
