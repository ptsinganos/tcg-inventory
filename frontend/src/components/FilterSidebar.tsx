import React, { useEffect, useState } from 'react';
import { fetchRegulationsApi } from '../services/api';
import './FilterSidebar.css';

interface FilterSidebarProps {
  filters: {
    type: string;
    regulation: string;
    name: string;
  };
  onFilterChange: (key: string, value: string) => void;
}

const FilterSidebar: React.FC<FilterSidebarProps> = ({ filters, onFilterChange }) => {
  const [regulations, setRegulations] = useState<string[]>([]);

  useEffect(() => {
    const loadRegulations = async () => {
      try {
        const data = await fetchRegulationsApi();
        setRegulations(data);
      } catch (err) {
        console.error('Failed to load regulations:', err);
      }
    };
    loadRegulations();
  }, []);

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
        <label>Type</label>
        <select value={filters.type} onChange={(e) => onFilterChange('type', e.target.value)}>
          <option value="">All Types</option>
          <option value="supporter">Supporter</option>
          <option value="item">Item</option>
          <option value="stadium">Stadium</option>
          <option value="energy">Energy</option>
          <option value="tool">Tool</option>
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
