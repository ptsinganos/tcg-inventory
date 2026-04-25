import dotenv from 'dotenv';
// Load .env
dotenv.config();

import app from './app.js';
import db, { initDb } from './db/database.js';
import { importCards } from './scripts/importCsv.js';
import { CONFIG } from './config.js';

// Initialize Database
initDb();
const cardCount = db.prepare('SELECT COUNT(*) as count FROM cards').get() as { count: number };
if (cardCount.count === 0) {
  console.log('Database empty, importing CSV data...');
  importCards();
}
console.log('Database initialized');

const server = app.listen(CONFIG.PORT, () => {
  console.log(`Server running at http://localhost:${CONFIG.PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`AI Model: ${CONFIG.MODEL_NAME}`);
});

// Graceful shutdown
const shutdown = () => {
  console.log('\n[Backend] Shutdown signal received: closing HTTP server');
  server.close(() => {
    console.log('[Backend] HTTP server closed');
    db.close();
    console.log('[Backend] Database connection closed. Exiting process.');
    process.exit(0);
  });
  
  setTimeout(() => {
    console.error('[Backend] Could not close connections in time, forcing shut down');
    process.exit(1);
  }, 5000);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
