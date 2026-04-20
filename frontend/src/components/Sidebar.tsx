import React from 'react';
import './Sidebar.css';

const Sidebar: React.FC = () => {
  return (
    <aside className="sidebar">
      <ul className="sidebar-list">
        <li><button>Add Card</button></li>
        <li><button>Create Deck</button></li>
        <li><button>View Reports</button></li>
      </ul>
    </aside>
  );
};

export default Sidebar;
