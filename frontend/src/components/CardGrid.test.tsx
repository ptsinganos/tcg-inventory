import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import CardGrid from './CardGrid';
import type { Card } from '../../../shared/types';

const mockCards: Card[] = [
  { id: 1, name: 'Pikachu', type: 'item', regulation: 'G', available: 5, inDeck: 0 },
  { id: 2, name: 'Charizard', type: 'supporter', regulation: 'F', available: 1, inDeck: 0 },
];

describe('CardGrid Component', () => {
  it('renders cards correctly', () => {
    render(<CardGrid cards={mockCards} />);
    expect(screen.getByText('Pikachu')).toBeDefined();
    expect(screen.getByText('Charizard')).toBeDefined();
    expect(screen.getByText(/Inventory:\s*5/)).toBeDefined();
  });

  it('renders skeletons when loading', () => {
    const { container } = render(<CardGrid cards={[]} loading={true} />);
    const skeletons = container.querySelectorAll('.skeleton');
    expect(skeletons.length).toBe(8);
  });

  it('renders additional skeletons when loading more', () => {
    const { container } = render(<CardGrid cards={mockCards} loading={true} />);
    expect(screen.getByText('Pikachu')).toBeDefined();
    const skeletons = container.querySelectorAll('.skeleton');
    expect(skeletons.length).toBe(4);
  });
});
