const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('domainOf extracts the hostname and falls back safely', () => {
  assert.equal(L.domainOf('https://example.com/page?x=1'), 'example.com');
  assert.equal(L.domainOf('not a url'), 'about:blank');
});

test('addTodo rejects blank text and trims valid text', () => {
  const blank = L.addTodo([], '   ');
  assert.equal(blank.ok, false);
  assert.equal(blank.error, 'To-do text is required.');

  const result = L.addTodo([], '  Buy milk  ');
  assert.equal(result.ok, true);
  assert.equal(result.todos.length, 1);
  assert.equal(result.todos[0].text, 'Buy milk');
  assert.equal(result.todos[0].done, false);
});

test('addTodo enforces the 300 character limit', () => {
  const long = 'x'.repeat(301);
  assert.equal(L.addTodo([], long).ok, false);
  const ok = L.addTodo([], 'y'.repeat(300));
  assert.equal(ok.ok, true);
  assert.equal(ok.todos[0].text.length, 300);
});

test('toggleTodo flips only the targeted todo', () => {
  const todos = [
    { id: 'a', text: 'One', done: false, createdAt: 1 },
    { id: 'b', text: 'Two', done: true, createdAt: 2 }
  ];
  const toggled = L.toggleTodo(todos, 'a');
  assert.equal(toggled[0].done, true);
  assert.equal(toggled[1].done, true);
  assert.equal(toggled[1].text, 'Two');
  assert.equal(todos[0].done, false, 'original array must not be mutated');
});

test('removeTodo and clearCompleted behave as expected', () => {
  const todos = [
    { id: 'a', text: 'One', done: false, createdAt: 1 },
    { id: 'b', text: 'Two', done: true, createdAt: 2 },
    { id: 'c', text: 'Three', done: false, createdAt: 3 }
  ];
  assert.deepEqual(L.removeTodo(todos, 'b').map((t) => t.id), ['a', 'c']);
  assert.deepEqual(L.clearCompleted(todos).map((t) => t.id), ['a', 'c']);
  assert.deepEqual(L.todoCounts(todos), { total: 3, done: 1, open: 2 });
});
