import React from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchCardsApi } from '../services/api';
import { PAGE_SIZE } from '../constants';

export const useCards = (filters: any) => {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    refetch,
    isLoading,
    isError,
    error
  } = useInfiniteQuery({
    queryKey: ['cards', filters],
    queryFn: ({ pageParam = 0, signal }) => 
      fetchCardsApi(filters, pageParam, PAGE_SIZE, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.length === PAGE_SIZE ? allPages.length : undefined;
    },
  });

  const cards = data?.pages.flat() ?? [];

  const sortedCards = React.useMemo(() => {
    if (filters.sortBy === 'name') {
      return [...cards].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (filters.sortBy === 'count') {
      return [...cards].sort((a, b) => b.total_owned - a.total_owned);
    }
    return cards;
  }, [cards, filters.sortBy]);

  return { 
    cards: sortedCards, 
    loading: isLoading || isFetching, 
    isFetchingNextPage,
    loadMore: fetchNextPage, 
    hasNextPage,
    refreshCards: refetch,
    isError,
    error
  };
};
