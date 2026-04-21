import React from 'react';
import './Navbar.css';

const Navbar: React.FC = () => {
  return (
    <nav className="navbar">
      <div className="navbar-logo">TCGInventory</div>
      <div className="navbar-tagline">Management Dashboard</div>
    </nav>
  );
};

export default Navbar;
