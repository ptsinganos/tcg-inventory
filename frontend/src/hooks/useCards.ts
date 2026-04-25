import { useState, useEffect, useCallback, useRef } from 'react';
import type { Card } from '../../../shared/types';
import { fetchCardsApi } from '../services/api';
import { PAGE_SIZE } from '../constants';

export const useCards = (filters: any) => {
  const [cards, setCards] = useState<Card[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchCards = useCallback(async (p: number, reset: boolean = false) => {
    // Cancel any pending request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setLoading(true);
    if (reset) {
      setCards([]); // Clear cards immediately on reset
      setPage(0);
    }

    try {
      const data = await fetchCardsApi(filters, p, PAGE_SIZE, abortControllerRef.current.signal);
      
      setCards(prev => {
        if (reset) return data;
        
        // Prevent duplicates by checking IDs
        const existingIds = new Set(prev.map(c => c.id));
        const newData = data.filter(c => !existingIds.has(c.id));
        return [...prev, ...newData];
      });
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Failed to fetch cards:', err);
      }
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchCards(0, true);
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [filters, fetchCards]);

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchCards(nextPage);
  };

  const refreshCards = () => {
    fetchCards(0, true);
  };

  return { cards, loading, page, loadMore, refreshCards };
};
