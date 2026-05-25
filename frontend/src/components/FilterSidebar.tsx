import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchRegulationsApi, fetchCardTypesApi } from '../services/api';
import './FilterSidebar.css';

interface FilterSidebarProps {
  filters: {
    type: string;
    regulation: string;
    name: string;
    pool_status: string;
    sortBy: string;
  };
  onFilterChange: (key: string, value: string) => void;
}

const FilterSidebar: React.FC<FilterSidebarProps> = ({ filters, onFilterChange }) => {
  const { data: regulations = [] } = useQuery({
    queryKey: ['regulations'],
    queryFn: fetchRegulationsApi,
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  const { data: cardTypes = [] } = useQuery({
    queryKey: ['card-types'],
    queryFn: fetchCardTypesApi,
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  return (
    <div className="filter-sidebar">
      <h3>Filters</h3>
      <div className="filter-group">
        <label>Name</label>
        <input 
          type="text" 
          value={filters.name} 
          onChange={(e) => onFilterChange('name', e.target.value)}
          placeholder="Search name..."
        />
      </div>
      <div className="filter-group">
        <label>Sort By</label>
        <select value={filters.sortBy} onChange={(e) => onFilterChange('sortBy', e.target.value)}>
          <option value="none">None</option>
          <option value="name">Name</option>
          <option value="count">Count</option>
        </select>
      </div>
      <div className="filter-group">
        <label>Pool Status</label>
        <select value={filters.pool_status} onChange={(e) => onFilterChange('pool_status', e.target.value)}>
          <option value="">All Statuses</option>
          <option value="OK">OK</option>
          <option value="Shared">Shared</option>
          <option value="Missing">Missing</option>
        </select>
      </div>
      <div className="filter-group">
        <label>Type</label>
        <select value={filters.type} onChange={(e) => onFilterChange('type', e.target.value)}>
          <option value="">All Types</option>
          {cardTypes.map(t => (
            <option key={t.id} value={t.name}>
              {t.name.charAt(0).toUpperCase() + t.name.slice(1)}
            </option>
          ))}
        </select>
      </div>
      <div className="filter-group">
        <label>Regulation</label>
        <select value={filters.regulation} onChange={(e) => onFilterChange('regulation', e.target.value)}>
          <option value="">All</option>
          {regulations.map(reg => (
            <option key={reg} value={reg}>{reg}</option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default FilterSidebar;
