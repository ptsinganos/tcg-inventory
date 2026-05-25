import React, { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { importInventoryApi, exportInventoryApi, exportDeckMetadataApi, exportDeckCardsApi, exportCardTypesApi, restoreBackupApi } from '../services/api';
import './Maintenance.css';

const Maintenance: React.FC = () => {
  const queryClient = useQueryClient();
  const [restoring, setRestoring] = useState(false);
  
  const inventoryFileRef = useRef<HTMLInputElement>(null);
  const decksFileRef = useRef<HTMLInputElement>(null);
  const deckCardsFileRef = useRef<HTMLInputElement>(null);
  const cardTypesFileRef = useRef<HTMLInputElement>(null);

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
    setTimeout(() => exportDeckMetadataApi(), 500);
    setTimeout(() => exportDeckCardsApi(), 1000);
    setTimeout(() => exportCardTypesApi(), 1500);
  };

  const handleRestore = async () => {
    const invFile = inventoryFileRef.current?.files?.[0];
    const deckFile = decksFileRef.current?.files?.[0];
    const mappingFile = deckCardsFileRef.current?.files?.[0];
    const typesFile = cardTypesFileRef.current?.files?.[0];

    if (!invFile || !deckFile || !mappingFile) {
      alert('Please select the 3 main backup files (Inventory, Decks, and Mappings). Card Types is optional but recommended.');
      return;
    }

    if (!confirm('DANGER: This will wipe your entire database and restore from these files. Continue?')) {
      return;
    }

    setRestoring(true);
    try {
      const readAsText = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsText(file);
        });
      };

      const [inventoryCsv, decksCsv, deckCardsCsv, cardTypesCsv] = await Promise.all([
        readAsText(invFile),
        readAsText(deckFile),
        readAsText(mappingFile),
        typesFile ? readAsText(typesFile) : Promise.resolve(undefined)
      ]);

      const result = await restoreBackupApi(inventoryCsv, decksCsv, deckCardsCsv, cardTypesCsv);
      queryClient.invalidateQueries();
      alert(result.message || 'Restore successful');
      
      // Clear inputs
      if (inventoryFileRef.current) inventoryFileRef.current.value = '';
      if (decksFileRef.current) decksFileRef.current.value = '';
      if (deckCardsFileRef.current) deckCardsFileRef.current.value = '';
      if (cardTypesFileRef.current) cardTypesFileRef.current.value = '';
    } catch (error: any) {
      alert(`Restore failed: ${error.message}`);
    } finally {
      setRestoring(false);
    }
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
            <h3>Export All (Backup)</h3>
            <p>Download your entire inventory, decks, card mappings, and card types as 4 separate CSV files.</p>
            <button className="btn-secondary" onClick={handleExport}>Export to CSVs</button>
          </div>

          <div className="card-action">
            <h3>Restore Backup</h3>
            <p>Select the CSV files exported previously to reconstruct the entire state.</p>
            <div className="file-inputs">
              <div className="file-input-group">
                <label htmlFor="inv-file">Inventory CSV</label>
                <input type="file" id="inv-file" ref={inventoryFileRef} accept=".csv" />
              </div>
              <div className="file-input-group">
                <label htmlFor="deck-file">Decks CSV</label>
                <input type="file" id="deck-file" ref={decksFileRef} accept=".csv" />
              </div>
              <div className="file-input-group">
                <label htmlFor="map-file">Mappings CSV</label>
                <input type="file" id="map-file" ref={deckCardsFileRef} accept=".csv" />
              </div>
              <div className="file-input-group">
                <label htmlFor="type-file">Card Types CSV (Optional)</label>
                <input type="file" id="type-file" ref={cardTypesFileRef} accept=".csv" />
              </div>
            </div>
            <button 
              className="btn-primary" 
              onClick={handleRestore} 
              disabled={restoring}
              style={{ marginTop: '1rem' }}
            >
              {restoring ? 'Restoring...' : 'Run Restore'}
            </button>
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
