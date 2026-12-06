import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrderAmount, getNextOrderStatus } from '../utils/order.js';

test('calculateOrderAmount uses exact quantity and unit price', () => {
  assert.equal(calculateOrderAmount(98.25, 100), 9825);
  assert.equal(calculateOrderAmount(0.1, 3), 0.3);
});

test('getNextOrderStatus permits forward lifecycle transitions', () => {
  assert.equal(getNextOrderStatus('Pending', 'Confirmed'), 'Confirmed');
  assert.equal(getNextOrderStatus('Confirmed', 'Processing'), 'Processing');
  assert.equal(getNextOrderStatus('Processing', 'Shipped'), 'Shipped');
  assert.equal(getNextOrderStatus('Shipped', 'Delivered'), 'Delivered');
});

test('getNextOrderStatus rejects skipped and invalid transitions', () => {
  assert.equal(getNextOrderStatus('Pending', 'Shipped'), null);
  assert.equal(getNextOrderStatus('Delivered', 'Cancelled'), null);
  assert.equal(getNextOrderStatus('Unknown', 'Confirmed'), null);
});
