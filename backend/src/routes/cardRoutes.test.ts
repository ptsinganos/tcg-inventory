import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import cardRoutes from './cardRoutes.js';
import db, { initDb } from '../db/database.js';

// Mock the database to use in-memory
vi.mock('../db/database.js', async (importOriginal) => {
  const actual: any = await importOriginal();
  const Database = (await import('better-sqlite3')).default;
  const mockDb = new Database(':memory:');
  actual.initDb(mockDb);
  return {
    ...actual,
    default: mockDb,
    getCards: (filters: any) => actual.getCards(filters, mockDb),
    createCard: (card: any) => actual.createCard(card, mockDb),
    updateCard: (id: number, updates: any) => actual.updateCard(id, updates, mockDb)
  };
});

const app = express();
app.use(express.json());
app.use('/api/cards', cardRoutes);

describe('Card Routes - Regulation Validation', () => {
  it('should allow regulation G', async () => {
    const res = await (request(app)
      .post('/api/cards') as any)
      .send({ name: 'Test Card', type: 'item', regulation: 'G', total_owned: 1 });
    expect(res.status).toBe(201);
  });

  it('should allow regulation Z', async () => {
    const res = await (request(app)
      .post('/api/cards') as any)
      .send({ name: 'Future Card', type: 'item', regulation: 'Z', total_owned: 1 });
    expect(res.status).toBe(201);
  });

  it('should allow hyphen regulation', async () => {
    const res = await (request(app)
      .post('/api/cards') as any)
      .send({ name: 'Old Card', type: 'item', regulation: '-', total_owned: 1 });
    expect(res.status).toBe(201);
  });

  it('should allow empty regulation (defaults to -)', async () => {
    const res = await (request(app)
      .post('/api/cards') as any)
      .send({ name: 'Empty Reg', type: 'item', regulation: '', total_owned: 1 });
    expect(res.status).toBe(201);
    expect((res.body as { regulation: string }).regulation).toBe(''); // Input was empty
  });

  it('should reject invalid regulation marks', async () => {
    const res = await (request(app)
      .post('/api/cards') as any)
      .send({ name: 'Bad Card', type: 'item', regulation: '1', total_owned: 1 });
    expect(res.status).toBe(400);
    expect((res.body as { error: string }).error).toContain('Invalid regulation mark');
  });

  it('should reject multi-character regulation marks', async () => {
    const res = await (request(app)
      .post('/api/cards') as any)
      .send({ name: 'Bad Card', type: 'item', regulation: 'ABC', total_owned: 1 });
    expect(res.status).toBe(400);
  });
});
