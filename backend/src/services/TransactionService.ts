import db from '../db/database.js';

export class TransactionService {
  static logTransaction(cardId: number, change: number, reason: string, dbInstance = db) {
    const stmt = dbInstance.prepare(
      'INSERT INTO transaction_logs (card_id, change, reason) VALUES (?, ?, ?)'
    );
    return stmt.run(cardId, change, reason);
  }

  static getLogs() {
    return db.prepare('SELECT * FROM transaction_logs ORDER BY timestamp DESC').all();
  }

  static getLogsForCard(cardId: number) {
    return db.prepare('SELECT * FROM transaction_logs WHERE card_id = ? ORDER BY timestamp DESC').all(cardId);
  }
}
