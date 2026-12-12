import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDeviceCopies } from '../public/device-copy.js';

const row = (quantity) => ({id: 'chai-100', name: 'chai', pack: 100, unit: 'g', quantity});

test('one copy per record holds the rows and, for a customer, the details', () => {
  const copies = createDeviceCopies();
  assert.equal(copies.read('restock'), null);
  copies.written('restock', {rows: [row(4)]});
  copies.written('uid-1', {rows: [row(2)], name: 'Anita', note: 'Tomorrow'});
  assert.equal(copies.read('restock').rows[0].quantity, 4);
  assert.equal(copies.read('restock').name, undefined);
  assert.equal(copies.read('uid-1').name, 'Anita');
  assert.equal(copies.read('uid-1').note, 'Tomorrow');
  copies.forget('uid-1');
  assert.equal(copies.read('uid-1'), null, 'a delete removes only its own record');
  assert.equal(copies.read('restock').rows[0].quantity, 4);
  copies.clear();
  assert.equal(copies.read('restock'), null);
});

test('a written copy and a read copy cannot be moved by the caller', () => {
  const copies = createDeviceCopies();
  const rows = [row(4)];
  copies.written('restock', {rows});
  rows[0].quantity = 9;
  assert.equal(copies.read('restock').rows[0].quantity, 4, 'the write kept a clone');
  const read = copies.read('restock');
  read.rows[0].quantity = 7;
  read.name = 'Ravi';
  assert.equal(copies.read('restock').rows[0].quantity, 4, 'the read returned a clone');
  assert.equal(copies.read('restock').name, undefined);
});
