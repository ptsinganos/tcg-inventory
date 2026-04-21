import React from 'react';
import './Sidebar.css';

interface SidebarProps {
  activeView: 'cards' | 'decks' | 'add-card';
  onViewChange: (view: 'cards' | 'decks' | 'add-card') => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, onViewChange }) => {
  return (
    <aside className="sidebar">
      <ul className="sidebar-list">
        <li>
          <button 
            className={activeView === 'cards' ? 'active' : ''} 
            onClick={() => onViewChange('cards')}
          >
            All Cards
          </button>
        </li>
        <li>
          <button 
            className={activeView === 'decks' ? 'active' : ''} 
            onClick={() => onViewChange('decks')}
          >
            My Decks
          </button>
        </li>
        <li style={{ marginTop: 'auto', borderTop: '1px solid #ddd', paddingTop: '1rem' }}>
          <button 
            className={activeView === 'add-card' ? 'active' : ''} 
            onClick={() => onViewChange('add-card')}
          >
            + Add New Card
          </button>
        </li>
      </ul>
    </aside>
  );
};

export default Sidebar;
