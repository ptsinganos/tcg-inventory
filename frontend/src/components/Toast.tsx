import React, { useEffect } from 'react';
import './Toast.css';

export interface ToastProps {
  id: number;
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: (id: number) => void;
}

const Toast: React.FC<ToastProps> = ({ id, message, type = 'info', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(id);
    }, 5000);

    return () => clearTimeout(timer);
  }, [id, onClose]);

  return (
    <div className={`toast toast-${type}`} onClick={() => onClose(id)}>
      <div className="toast-content">{message}</div>
      <button className="toast-close" onClick={(e) => { e.stopPropagation(); onClose(id); }}>×</button>
    </div>
  );
};

export default Toast;
