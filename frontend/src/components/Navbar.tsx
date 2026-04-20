import React from 'react';
import './Navbar.css';

const Navbar: React.FC = () => {
  return (
    <nav className="navbar">
      <div className="navbar-logo">TCGInventory</div>
      <ul className="navbar-links">
        <li><a href="#home">Home</a></li>
        <li><a href="#inventory">Inventory</a></li>
        <li><a href="#decks">Decks</a></li>
      </ul>
    </nav>
  );
};

export default Navbar;
