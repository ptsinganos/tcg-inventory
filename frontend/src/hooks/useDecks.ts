import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  fetchDecksApi, 
  fetchDeckDetailsApi, 
  createDeckApi, 
  addCardToDeckApi, 
  removeCardFromDeckApi 
} from '../services/api';

export const useDecks = () => {
  const queryClient = useQueryClient();
  const [selectedDeckId, setSelectedDeckId] = useState<number | null>(null);

  const { data: decks = [], isLoading: isLoadingDecks } = useQuery({
    queryKey: ['decks'],
    queryFn: fetchDecksApi,
  });

  const { data: selectedDeck = null, isLoading: isLoadingDeckDetails } = useQuery({
    queryKey: ['decks', selectedDeckId],
    queryFn: () => fetchDeckDetailsApi(selectedDeckId!),
    enabled: !!selectedDeckId,
  });

  const createDeckMutation = useMutation({
    mutationFn: createDeckApi,
    onSuccess: (newDeck) => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      setSelectedDeckId(newDeck.id);
    },
  });

  const addCardMutation = useMutation({
    mutationFn: ({ cardId, quantity }: { cardId: number; quantity: number }) => 
      addCardToDeckApi(selectedDeckId!, cardId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decks', selectedDeckId] });
      // Also invalidate cards because inventory might have changed if we implement stock tracking
      queryClient.invalidateQueries({ queryKey: ['cards'] });
    },
  });

  const removeCardMutation = useMutation({
    mutationFn: ({ cardId, quantity }: { cardId: number; quantity: number }) => 
      removeCardFromDeckApi(selectedDeckId!, cardId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decks', selectedDeckId] });
      queryClient.invalidateQueries({ queryKey: ['cards'] });
    },
  });

  return {
    decks,
    selectedDeckId,
    selectedDeck,
    setSelectedDeckId,
    loading: isLoadingDecks || isLoadingDeckDetails,
    createDeck: createDeckMutation.mutateAsync,
    addCardToDeck: (cardId: number, quantity: number) => addCardMutation.mutateAsync({ cardId, quantity }),
    removeCardFromDeck: (cardId: number, quantity: number) => removeCardMutation.mutateAsync({ cardId, quantity }),
    fetchDecks: () => queryClient.invalidateQueries({ queryKey: ['decks'] }),
    fetchDeckDetails: (id: number) => queryClient.invalidateQueries({ queryKey: ['decks', id] }),
  };
};
