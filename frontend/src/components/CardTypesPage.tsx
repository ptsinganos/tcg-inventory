import React, { useState, useEffect } from 'react';
import { fetchCardTypesApi, createCardTypeApi, updateCardTypeApi } from '../services/api';
import './CardTypesPage.css';

const CardTypesPage: React.FC = () => {
  const [cardTypes, setCardTypes] = useState<{ id: number, name: string }[]>([]);
  const [newTypeName, setNewTypeName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCardTypes();
  }, []);

  const loadCardTypes = async () => {
    try {
      setLoading(true);
      const data = await fetchCardTypesApi();
      setCardTypes(data);
      setError(null);
    } catch (err) {
      setError('Failed to load card types');
    } finally {
      setLoading(false);
    }
  };

  const handleAddType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTypeName.trim()) return;

    try {
      await createCardTypeApi(newTypeName.trim());
      setNewTypeName('');
      loadCardTypes();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleStartEdit = (type: { id: number, name: string }) => {
    setEditingId(type.id);
    setEditingName(type.name);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleSaveEdit = async (id: number) => {
    if (!editingName.trim()) return;
    try {
      await updateCardTypeApi(id, editingName.trim());
      setEditingId(null);
      setEditingName('');
      loadCardTypes();
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading && cardTypes.length === 0) return <div>Loading...</div>;

  return (
    <div className="card-types-page">
      <h1>Manage Card Types</h1>
      
      <form className="add-type-form" onSubmit={handleAddType}>
        <input 
          type="text" 
          placeholder="New card type name..." 
          value={newTypeName} 
          onChange={(e) => setNewTypeName(e.target.value)} 
        />
        <button type="submit">Add Type</button>
      </form>

      {error && <div className="error-message">{error}</div>}

      <div className="types-list">
        {cardTypes.map(type => (
          <div key={type.id} className="card-type-admin-item">
            {editingId === type.id ? (
              <div className="edit-mode">
                <input 
                  type="text" 
                  value={editingName} 
                  onChange={(e) => setEditingName(e.target.value)} 
                  autoFocus
                />
                <button onClick={() => handleSaveEdit(type.id)}>Save</button>
                <button onClick={handleCancelEdit}>Cancel</button>
              </div>
            ) : (
              <div className="view-mode">
                <span className="card-type-admin-name">{type.name}</span>
                <button onClick={() => handleStartEdit(type)}>Rename</button>
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="note">Note: Removal of card types is currently prohibited to maintain data integrity.</p>
    </div>
  );
};

export default CardTypesPage;
