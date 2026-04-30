import React from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchTransactionsApi } from '../services/api';
import { PAGE_SIZE } from '../constants';
import './TransactionList.css';

const TransactionList: React.FC = () => {
  const [filterType, setFilterType] = React.useState('all');

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError
  } = useInfiniteQuery({
    queryKey: ['transactions', filterType],
    queryFn: ({ pageParam = 0 }) => fetchTransactionsApi(pageParam, PAGE_SIZE, filterType),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.length * PAGE_SIZE;
      return loaded < lastPage.total ? allPages.length : undefined;
    }
  });

  if (isLoading) return <div className="transaction-list-loading">Loading transactions...</div>;
  if (isError) return <div className="transaction-list-error">Error loading transactions.</div>;

  const logs = data?.pages.flatMap(page => page.logs) || [];

  return (
    <div className="transaction-list-container">
      <div className="transaction-header">
        <h2>Transaction History</h2>
        <div className="transaction-filters">
          <label htmlFor="type-filter">Filter by Type:</label>
          <select 
            id="type-filter" 
            value={filterType} 
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="all">All</option>
            <option value="inventory">Inventory Updates</option>
            <option value="deck">Deck Changes</option>
          </select>
        </div>
      </div>
      <div className="transaction-table-wrapper">
        <table className="transaction-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Card ID</th>
              <th>Change</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>{new Date(log.timestamp).toLocaleString()}</td>
                <td><span className={`type-badge type-${log.type}`}>{log.type}</span></td>
                <td>{log.card_id}</td>
                <td className={log.change > 0 ? 'change-positive' : 'change-negative'}>
                  {log.change > 0 ? `+${log.change}` : log.change}
                </td>
                <td>{log.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {hasNextPage && (
        <button 
          className="load-more-btn" 
          onClick={() => fetchNextPage()} 
          disabled={isFetchingNextPage}
        >
          {isFetchingNextPage ? 'Loading...' : 'Load More'}
        </button>
      )}
      {!hasNextPage && logs.length > 0 && (
        <p className="no-more-logs">No more transactions to show.</p>
      )}
      {logs.length === 0 && <p className="no-logs">No transactions found.</p>}
    </div>
  );
};

export default TransactionList;
