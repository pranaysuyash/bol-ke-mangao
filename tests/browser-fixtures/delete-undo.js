// Test-only fixture: seeds two saved customer orders and one saved restock
// draft, then shortens the ten-second undo window to 1.2 s so its expiry can be
// watched. Never loaded by the app.
const row = (id, name, pack, unit, quantity) => ({id, name, pack, unit, quantity});
localStorage.setItem('bol-ke-mangao-customer-orders', JSON.stringify([
  {uid: 'fixture-anita', id: 'customer-draft', rows: [row('chai-100', 'chai', 100, 'g', 4)], name: 'Anita', note: ''},
  {uid: 'fixture-ravi', id: 'customer-draft', rows: [row('chini-1000', 'chini', 1000, 'g', 2)], name: 'Ravi', note: 'Collect tomorrow'},
]));
localStorage.setItem('bol-ke-mangao-draft', JSON.stringify({
  id: 'sharma-draft',
  rows: [row('chai-500', 'chai', 500, 'g', 1)],
}));
const realTimeout = window.setTimeout.bind(window);
window.setTimeout = (callback, delay, ...args) =>
  realTimeout(callback, delay === 10000 ? 1200 : delay, ...args);
