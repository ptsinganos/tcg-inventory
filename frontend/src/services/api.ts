import type { Card, Deck } from '../../../shared/types';

export const fetchCardsApi = async (filters: any, page: number, pageSize: number, signal?: AbortSignal): Promise<Card[]> => {
  const params = new URLSearchParams({
    ...filters,
    limit: pageSize.toString(),
    offset: (page * pageSize).toString()
  }).toString();
  const res = await fetch(`/api/cards?${params}`, { signal });
  if (!res.ok) throw new Error('Failed to fetch cards');
  return res.json();
};

export const fetchRegulationsApi = async (): Promise<string[]> => {
  const res = await fetch('/api/cards/regulations');
  if (!res.ok) throw new Error('Failed to fetch regulations');
  return res.json();
};

export const fetchDecksApi = async (): Promise<Deck[]> => {
  const res = await fetch('/api/decks');
  if (!res.ok) throw new Error('Failed to fetch decks');
  return res.json();
};

export const fetchDeckDetailsApi = async (id: number): Promise<Deck & { cards: (Card & { quantity: number })[] }> => {
  const res = await fetch(`/api/decks/${id}`);
  if (!res.ok) throw new Error('Failed to fetch deck details');
  return res.json();
};

export const fetchTransactionsApi = async (page: number, pageSize: number, type: string = 'all'): Promise<{ logs: any[], total: number }> => {
  const params = new URLSearchParams({
    limit: pageSize.toString(),
    offset: (page * pageSize).toString(),
    type
  }).toString();
  const res = await fetch(`/api/transactions?${params}`);
  if (!res.ok) throw new Error('Failed to fetch transactions');
  return res.json();
};

export const updateDeckApi = async (id: number, name?: string, description?: string) => {
  const res = await fetch(`/api/decks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description })
  });
  if (!res.ok) throw new Error('Failed to update deck');
  return res.json();
};

export const createDeckApi = async (name: string) => {
  const res = await fetch('/api/decks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
  if (!res.ok) throw new Error('Failed to create deck');
  return res.json();
};

export const createCardApi = async (card: Omit<Card, 'id' | 'inDeck'>) => {
  const res = await fetch('/api/cards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(card)
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to create card');
  }
  return res.json();
};

export const updateCardApi = async ({ id, ...card }: Partial<Card> & { id: number }) => {
  const res = await fetch(`/api/cards/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(card)
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to update card');
  }
  return res.json();
};

export const addCardToDeckApi = async (deckId: number, cardId: number, quantity: number) => {
  const res = await fetch(`/api/decks/${deckId}/cards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cardId, quantity })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to add card to deck');
  }
  return res.json();
};

export const removeCardFromDeckApi = async (deckId: number, cardId: number, quantity: number) => {
  const res = await fetch(`/api/decks/${deckId}/cards/${cardId}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity })
  });
  if (!res.ok) throw new Error('Failed to remove card from deck');
  return res.json();
};

export const importInventoryApi = async (mode: 'replace' | 'reset') => {
  const res = await fetch('/api/inventory/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to import inventory');
  }
  return res.json();
};

export const exportInventoryApi = () => {
  window.location.href = '/api/inventory/export';
};

export const exportDeckMetadataApi = () => {
  window.location.href = '/api/decks/export/metadata';
};

export const exportDeckCardsApi = () => {
  window.location.href = '/api/decks/export/cards';
};

export const exportCardTypesApi = () => {
  window.location.href = '/api/card-types/export';
};

export const fetchCardTypesApi = async (): Promise<{ id: number, name: string }[]> => {
  const res = await fetch('/api/card-types');
  if (!res.ok) throw new Error('Failed to fetch card types');
  return res.json();
};

export const createCardTypeApi = async (name: string) => {
  const res = await fetch('/api/card-types', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to create card type');
  }
  return res.json();
};

export const updateCardTypeApi = async (id: number, name: string) => {
  const res = await fetch(`/api/card-types/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to update card type');
  }
  return res.json();
};

export const restoreBackupApi = async (inventoryCsv: string, decksCsv: string, deckCardsCsv: string, cardTypesCsv?: string) => {
  const res = await fetch('/api/inventory/restore', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inventoryCsv, decksCsv, deckCardsCsv, cardTypesCsv })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to restore backup');
  }
  return res.json();
};
