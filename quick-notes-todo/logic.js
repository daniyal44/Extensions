// Pure helpers shared by the content script and the node test suite.
(function (root) {
  'use strict';

  const MAX_TEXT = 300;

  function newId() {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
    return 'n_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function domainOf(url) {
    try {
      return new URL(url).hostname || 'about:blank';
    } catch (err) {
      return 'about:blank';
    }
  }

  function cleanText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  // Returns { ok: true, todo } or { ok: false, error }.
  function createTodo(text, now) {
    const clean = cleanText(text);
    if (!clean) return { ok: false, error: 'To-do text is required.' };
    if (clean.length > MAX_TEXT) return { ok: false, error: 'To-do is too long (max 300 characters).' };
    return {
      ok: true,
      todo: {
        id: newId(),
        text: clean,
        done: false,
        createdAt: now || Date.now()
      }
    };
  }

  function addTodo(todos, text, now) {
    const result = createTodo(text, now);
    if (!result.ok) return { ok: false, error: result.error, todos: todos || [] };
    return { ok: true, todos: (todos || []).concat(result.todo) };
  }

  function toggleTodo(todos, id) {
    return (todos || []).map((todo) => (todo.id === id ? Object.assign({}, todo, { done: !todo.done }) : todo));
  }

  function removeTodo(todos, id) {
    return (todos || []).filter((todo) => todo.id !== id);
  }

  function clearCompleted(todos) {
    return (todos || []).filter((todo) => !todo.done);
  }

  function todoCounts(todos) {
    const list = todos || [];
    const done = list.filter((todo) => todo.done).length;
    return { total: list.length, done: done, open: list.length - done };
  }

  const api = {
    MAX_TEXT: MAX_TEXT,
    newId: newId,
    domainOf: domainOf,
    cleanText: cleanText,
    createTodo: createTodo,
    addTodo: addTodo,
    toggleTodo: toggleTodo,
    removeTodo: removeTodo,
    clearCompleted: clearCompleted,
    todoCounts: todoCounts
  };

  root.QuickNotesLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
