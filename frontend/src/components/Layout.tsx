import type { ReactNode } from 'react';
import Navbar from './Navbar';
import Chatbox from './Chatbox';
import './Layout.css';

interface LayoutProps {
  children: ReactNode;
  sidebar?: ReactNode;
}

const Layout = ({ children, sidebar }: LayoutProps) => {
  return (
    <div className="layout-container">
      <Navbar />
      <div className="layout-body">
        {sidebar}
        <main className="main-content">
          {children}
        </main>
      </div>
      <Chatbox />
    </div>
  );
};

export default Layout;
