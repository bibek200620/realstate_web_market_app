import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import express from 'express';
import request from 'supertest';
import type { Catalog } from '../client/types';

const directory = mkdtempSync(join(tmpdir(), 'estatehub-budget-'));
process.env.DATABASE_PATH = join(directory, 'test.sqlite');
const { db } = await import('../server/db');
after(() => {
  db.close();
  rmSync(directory, { recursive: true, force: true });
});
const { seedDatabase } = await import('../server/seed');
const { apiRouter, errorHandler } = await import('../server/app');
seedDatabase();
const app = express().use('/api', apiRouter).use(errorHandler);

async function prices(transaction: 'buy' | 'rent', maxPrice: number) {
  const { body } = await request(app)
    .get('/api/properties')
    .query({ transaction, maxPrice, sort: 'price-asc' })
    .expect(200);
  return (body as Catalog).properties.map((property) => property.price);
}

test('purchase budgets include the exact ceiling and exclude monthly rentals', async () => {
  assert.deepEqual(await prices('buy', 299_999), [200_000]);
  assert.deepEqual(await prices('buy', 300_000), [200_000, 300_000]);
});

test('monthly rental budgets include affordable demo homes', async () => {
  assert.deepEqual(await prices('rent', 20_000), [15_000, 20_000]);
});

test('restarting with an existing catalogue preserves its prices', () => {
  const updated = db.prepare('UPDATE properties SET price = 12900000 WHERE price = 200000').run();
  assert.equal(updated.changes, 1);
  const snapshot = () => db.prepare('SELECT id, price FROM properties ORDER BY id').all();
  const before = snapshot();
  assert.equal(before.length, 30);
  seedDatabase();
  assert.deepEqual(snapshot(), before);
});
