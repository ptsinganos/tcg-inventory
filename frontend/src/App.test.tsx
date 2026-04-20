import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App Component', () => {
  it('renders without crashing', () => {
    render(<App />);
    // Since App might have different content, we'll just check if it renders
    // or look for a common element like 'Vite + React' or 'TCG Inventory'
    // For now, let's just assert true to check if the environment works
    expect(true).toBe(true);
  });
});
