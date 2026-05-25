import React from 'react';
import { VIEWS, type View } from '../constants';
import './Sidebar.css';

interface SidebarProps {
  activeView: View;
  onViewChange: (view: View) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, onViewChange }) => {
  return (
    <aside className="sidebar">
      <ul className="sidebar-list">
        <li>
          <button 
            className={activeView === VIEWS.CARDS ? 'active' : ''} 
            onClick={() => onViewChange(VIEWS.CARDS)}
          >
            All Cards
          </button>
        </li>
        <li>
          <button 
            className={activeView === VIEWS.DECKS ? 'active' : ''} 
            onClick={() => onViewChange(VIEWS.DECKS)}
          >
            My Decks
          </button>
        </li>
        <li>
          <button 
            className={activeView === VIEWS.TRANSACTIONS ? 'active' : ''} 
            onClick={() => onViewChange(VIEWS.TRANSACTIONS)}
          >
            Transaction History
          </button>
        </li>
        <li>
          <button 
            className={activeView === VIEWS.MAINTENANCE ? 'active' : ''} 
            onClick={() => onViewChange(VIEWS.MAINTENANCE)}
          >
            Maintenance
          </button>
        </li>
        <li>
          <button 
            className={activeView === VIEWS.CARD_TYPES ? 'active' : ''} 
            onClick={() => onViewChange(VIEWS.CARD_TYPES)}
          >
            Card Types
          </button>
        </li>
        <li style={{ marginTop: 'auto', borderTop: '1px solid #ddd', paddingTop: '1rem' }}>
          <button 
            className={activeView === VIEWS.ADD_CARD ? 'active' : ''} 
            onClick={() => onViewChange(VIEWS.ADD_CARD)}
          >
            + Add New Card
          </button>
        </li>
      </ul>
    </aside>
  );
};

export default Sidebar;
