import db from '../db/database.js';

export interface Transaction {
  id: number;
  card_id: number;
  change: number;
  reason: string;
  type: 'inventory' | 'deck';
  timestamp: string;
}

export class TransactionService {
  static logTransaction(cardId: number, change: number, reason: string, type: 'inventory' | 'deck' = 'inventory', dbInstance = db) {
    const stmt = dbInstance.prepare(
      'INSERT INTO transaction_logs (card_id, change, reason, type) VALUES (?, ?, ?, ?)'
    );
    return stmt.run(cardId, change, reason, type);
  }

  static getLogs(limit?: number, offset?: number, type?: string) {
    let query = 'SELECT * FROM transaction_logs WHERE 1=1';
    const params: (string | number)[] = [];

    if (type && type !== 'all') {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY timestamp DESC, id DESC';

    if (limit !== undefined) {
      query += ' LIMIT ?';
      params.push(limit);
      if (offset !== undefined) {
        query += ' OFFSET ?';
        params.push(offset);
      }
    }
    return db.prepare(query).all(...params) as Transaction[];
  }

  static countLogs(type?: string) {
    let query = 'SELECT COUNT(*) as count FROM transaction_logs WHERE 1=1';
    const params: string[] = [];

    if (type && type !== 'all') {
      query += ' AND type = ?';
      params.push(type);
    }

    const row = db.prepare(query).get(...params) as { count: number };
    return row.count;
  }

  static getLogsForCard(cardId: number) {
    return db.prepare('SELECT * FROM transaction_logs WHERE card_id = ? ORDER BY timestamp DESC').all(cardId) as Transaction[];
  }
}
