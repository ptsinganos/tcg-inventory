import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Toast from './Toast';

describe('Toast Component', () => {
  it('renders message and type correctly', () => {
    const onClose = vi.fn();
    render(<Toast id={1} message="Test Message" type="success" onClose={onClose} />);
    
    expect(screen.getByText('Test Message')).toBeDefined();
    expect(document.querySelector('.toast-success')).not.toBeNull();
  });

  it('calls onClose after timeout', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(<Toast id={1} message="Test Message" onClose={onClose} />);
    
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    
    expect(onClose).toHaveBeenCalledWith(1);
    vi.useRealTimers();
  });

  it('calls onClose when clicking close button', () => {
    const onClose = vi.fn();
    render(<Toast id={1} message="Test Message" onClose={onClose} />);
    
    const closeBtn = screen.getByText('×');
    fireEvent.click(closeBtn);
    
    expect(onClose).toHaveBeenCalledWith(1);
  });
});
