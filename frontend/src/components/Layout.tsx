import type { ReactNode } from 'react';
import Navbar from './Navbar';
import './Layout.css';

interface LayoutProps {
  children: ReactNode;
  sidebar?: ReactNode;
  chatbox?: ReactNode;
}

const Layout = ({ children, sidebar, chatbox }: LayoutProps) => {
  return (
    <div className="layout-container">
      <Navbar />
      <div className="layout-body">
        {sidebar}
        <main className="main-content">
          {children}
        </main>
      </div>
      {chatbox}
    </div>
  );
};

export default Layout;
