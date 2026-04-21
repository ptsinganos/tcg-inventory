import React from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import './Layout.css';

interface LayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children, sidebar }) => {
  return (
    <div className="layout-container">
      <Navbar />
      <div className="layout-body">
        {sidebar}
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
