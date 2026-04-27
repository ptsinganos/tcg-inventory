import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCardApi } from '../services/api';
import type { CardType } from '../../../shared/types';
import './CardForm.css';

interface CardFormProps {
  onSuccess: () => void;
  onError: (msg: string) => void;
  onCancel: () => void;
}

const CardForm: React.FC<CardFormProps> = ({ onSuccess, onError, onCancel }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<{
    name: string;
    type: CardType;
    regulation: string;
    available: number;
  }>({
    name: '',
    type: 'item',
    regulation: 'G',
    available: 1
  });

  const mutation = useMutation({
    mutationFn: createCardApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cards'] });
      onSuccess();
    },
    onError: (err: any) => {
      onError(err.message || 'Failed to connect to server');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div className="card-form-container">
      <h2>Add New Card to Inventory</h2>
      <form onSubmit={handleSubmit} className="card-form">
        <div className="form-group">
          <label>Card Name</label>
          <input 
            type="text" 
            required 
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            placeholder="e.g. Ultra Ball"
            disabled={mutation.isPending}
          />
        </div>
        <div className="form-group">
          <label>Type</label>
          <select 
            value={formData.type}
            onChange={(e) => setFormData({...formData, type: e.target.value as CardType})}
            disabled={mutation.isPending}
          >
            <option value="supporter">Supporter</option>
            <option value="item">Item</option>
            <option value="stadium">Stadium</option>
            <option value="energy">Energy</option>
            <option value="tool">Tool</option>
          </select>
        </div>
        <div className="form-group">
          <label>Regulation Mark</label>
          <select 
            value={formData.regulation}
            onChange={(e) => setFormData({...formData, regulation: e.target.value})}
            disabled={mutation.isPending}
          >
            <option value="D">D</option>
            <option value="E">E</option>
            <option value="F">F</option>
            <option value="G">G</option>
            <option value="H">H</option>
            <option value="I">I</option>
            <option value="J">J</option>
            <option value="-">-</option>
          </select>
        </div>
        <div className="form-group">
          <label>Initial Quantity</label>
          <input 
            type="number" 
            min="0"
            value={formData.available}
            onChange={(e) => setFormData({...formData, available: parseInt(e.target.value)})}
            disabled={mutation.isPending}
          />
        </div>
        <div className="form-actions">
          <button type="button" className="cancel-btn" onClick={onCancel} disabled={mutation.isPending}>Cancel</button>
          <button type="submit" className="submit-btn" disabled={mutation.isPending}>
            {mutation.isPending ? 'Adding...' : 'Add to Inventory'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CardForm;
