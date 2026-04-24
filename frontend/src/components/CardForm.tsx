import React, { useState } from 'react';
import './CardForm.css';

interface CardFormProps {
  onSuccess: () => void;
  onError: (msg: string) => void;
  onCancel: () => void;
}

const CardForm: React.FC<CardFormProps> = ({ onSuccess, onError, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'item',
    regulation: 'G',
    available: 1
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        onSuccess();
      } else {
        const err = await res.json();
        onError(err.error);
      }
    } catch (err) {
      onError('Failed to connect to server');
    }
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
          />
        </div>
        <div className="form-group">
          <label>Type</label>
          <select 
            value={formData.type}
            onChange={(e) => setFormData({...formData, type: e.target.value})}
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
          />
        </div>
        <div className="form-actions">
          <button type="button" className="cancel-btn" onClick={onCancel}>Cancel</button>
          <button type="submit" className="submit-btn">Add to Inventory</button>
        </div>
      </form>
    </div>
  );
};

export default CardForm;
