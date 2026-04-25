import { useState, useEffect, useCallback } from 'react';
import type { Deck } from '../../../shared/types';
import { fetchDecksApi, fetchDeckDetailsApi, createDeckApi, addCardToDeckApi, removeCardFromDeckApi } from '../services/api';

export const useDecks = () => {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<number | null>(null);
  const [selectedDeck, setSelectedDeck] = useState<any>(null);

  const fetchDecks = useCallback(async () => {
    try {
      const data = await fetchDecksApi();
      setDecks(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchDeckDetails = useCallback(async (id: number) => {
    try {
      const data = await fetchDeckDetailsApi(id);
      setSelectedDeck(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchDecks();
  }, [fetchDecks]);

  useEffect(() => {
    if (selectedDeckId) {
      fetchDeckDetails(selectedDeckId);
    } else {
      setSelectedDeck(null);
    }
  }, [selectedDeckId, fetchDeckDetails]);

  const createDeck = async (name: string) => {
    const newDeck = await createDeckApi(name);
    await fetchDecks();
    setSelectedDeckId(newDeck.id);
    return newDeck;
  };

  const addCardToDeck = async (cardId: number, quantity: number) => {
    if (!selectedDeckId) return;
    await addCardToDeckApi(selectedDeckId, cardId, quantity);
    await fetchDeckDetails(selectedDeckId);
  };

  const removeCardFromDeck = async (cardId: number, quantity: number) => {
    if (!selectedDeckId) return;
    await removeCardFromDeckApi(selectedDeckId, cardId, quantity);
    await fetchDeckDetails(selectedDeckId);
  };

  return {
    decks,
    selectedDeckId,
    selectedDeck,
    setSelectedDeckId,
    createDeck,
    addCardToDeck,
    removeCardFromDeck,
    fetchDecks,
    fetchDeckDetails
  };
};
