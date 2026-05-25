import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCardApi, updateCardApi, fetchCardTypesApi } from '../services/api';
import type { Card, CardType } from '../../../shared/types';
import './CardForm.css';

interface CardFormProps {
  initialData?: Card;
  onSuccess: () => void;
  onError: (msg: string) => void;
  onCancel: () => void;
}

const CardForm: React.FC<CardFormProps> = ({ initialData, onSuccess, onError, onCancel }) => {
  const queryClient = useQueryClient();
  const [cardTypes, setCardTypes] = useState<{ id: number, name: string }[]>([]);
  const [formData, setFormData] = useState<{
    name: string;
    type: CardType;
    regulation: string;
    total_owned: number;
  }>({
    name: initialData?.name || '',
    type: initialData?.type || '',
    regulation: initialData?.regulation || 'G',
    total_owned: initialData?.total_owned || 1
  });

  useEffect(() => {
    fetchCardTypesApi().then(types => {
      setCardTypes(types);
      if (!initialData && types.length > 0 && !formData.type) {
        setFormData(prev => ({ ...prev, type: types[0].name }));
      }
    });
  }, [initialData]);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name,
        type: initialData.type,
        regulation: initialData.regulation,
        total_owned: initialData.total_owned
      });
    }
  }, [initialData]);

  const mutation = useMutation({
    mutationFn: (initialData && initialData.id !== undefined)
      ? () => updateCardApi({ id: initialData.id!, ...formData })
      : () => createCardApi(formData),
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
    mutation.mutate();
  };

  const isEdit = !!initialData;

  return (
    <div className="card-form-container">
      <h2>{isEdit ? 'Edit Card' : 'Add New Card to Inventory'}</h2>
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
            {cardTypes.map(t => (
              <option key={t.id} value={t.name}>
                {t.name.charAt(0).toUpperCase() + t.name.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Regulation Mark</label>
          <input 
            type="text"
            list="regulation-options"
            value={formData.regulation}
            onChange={(e) => setFormData({...formData, regulation: e.target.value.toUpperCase()})}
            maxLength={1}
            placeholder="G, H, I..."
            disabled={mutation.isPending}
          />
          <datalist id="regulation-options">
            {['D', 'E', 'F', 'G', 'H', 'I', 'J', '-'].map(r => (
              <option key={r} value={r} />
            ))}
          </datalist>
          <small className="form-hint">D-Z or '-'</small>
        </div>
        <div className="form-group">
          <label>{isEdit ? 'Total Quantity' : 'Initial Quantity'}</label>
          <input 
            type="number" 
            min="0"
            value={formData.total_owned}
            onChange={(e) => setFormData({...formData, total_owned: parseInt(e.target.value) || 0})}
            disabled={mutation.isPending}
          />
        </div>
        <div className="form-actions">
          <button type="button" className="cancel-btn" onClick={onCancel} disabled={mutation.isPending}>Cancel</button>
          <button type="submit" className="submit-btn" disabled={mutation.isPending}>
            {mutation.isPending ? (isEdit ? 'Updating...' : 'Adding...') : (isEdit ? 'Update Card' : 'Add to Inventory')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CardForm;
