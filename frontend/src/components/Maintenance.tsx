import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { importInventoryApi, exportInventoryApi } from '../services/api';
import './Maintenance.css';

const Maintenance: React.FC = () => {
  const queryClient = useQueryClient();

  const importMutation = useMutation({
    mutationFn: (mode: 'replace' | 'reset') => importInventoryApi(mode),
    onSuccess: (data) => {
      queryClient.invalidateQueries();
      alert(data.message || 'Operation successful');
    },
    onError: (error: Error) => {
      alert(`Error: ${error.message}`);
    }
  });

  const handleExport = () => {
    exportInventoryApi();
  };

  const handleReplace = () => {
    if (confirm('This will replace your entire card inventory with the data from CSV files. Existing decks will be preserved and re-linked if possible. Continue?')) {
      importMutation.mutate('replace');
    }
  };

  const handleReset = () => {
    if (confirm('DANGER: This will delete ALL cards and ALL decks and reset to the initial state. Continue?')) {
      importMutation.mutate('reset');
    }
  };

  return (
    <div className="maintenance-container">
      <h1>Maintenance</h1>
      
      <div className="maintenance-section">
        <h2>Data Management</h2>
        <p>Perform bulk operations on your inventory and decks.</p>
        
        <div className="button-group">
          <div className="card-action">
            <h3>Export Inventory</h3>
            <p>Download your entire inventory as a CSV file for backup or external editing.</p>
            <button className="btn-secondary" onClick={handleExport}>Export to CSV</button>
          </div>
          
          <div className="card-action">
            <h3>Replace Inventory</h3>
            <p>Update your inventory from the local CSV files. This will preserve your existing decks.</p>
            <button 
              className="btn-primary" 
              onClick={handleReplace}
              disabled={importMutation.isPending}
            >
              {importMutation.isPending ? 'Processing...' : 'Run Replace'}
            </button>
          </div>

          <div className="card-action danger">
            <h3>Factory Reset</h3>
            <p>Delete everything and re-initialize from scratch. <strong>All decks will be lost!</strong></p>
            <button 
              className="btn-danger" 
              onClick={handleReset}
              disabled={importMutation.isPending}
            >
              {importMutation.isPending ? 'Processing...' : 'Full Reset'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Maintenance;
