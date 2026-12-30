// SubTrack popup: add/edit subscriptions, mark paid, delete, and reschedule alarms.
(function () {
  'use strict';

  const L = window.SubTrackLogic;
  const KEY = 'subtrack';

  const els = {
    form: document.getElementById('form'),
    name: document.getElementById('name'),
    amount: document.getElementById('amount'),
    currency: document.getElementById('currency'),
    interval: document.getElementById('interval'),
    remind: document.getElementById('remind'),
    nextDue: document.getElementById('next-due'),
    note: document.getElementById('note'),
    save: document.getElementById('save'),
    cancel: document.getElementById('cancel'),
    list: document.getElementById('subs'),
    empty: document.getElementById('empty'),
    status: document.getElementById('status')
  };

  const state = {
    subs: {},
    settings: { defaultRemindDays: 0, currency: 'USD' },
    editingId: null
  };

  function setStatus(message) {
    els.status.textContent = message || '';
  }

  function persist() {
    return chrome.storage.local.set({ [KEY]: state });
  }

  function reschedule() {
    return chrome.runtime.sendMessage({ type: 'reschedule' }).catch(() => {});
  }

  function resetForm() {
    state.editingId = null;
    els.form.reset();
    els.interval.value = 'monthly';
    els.currency.value = state.settings.currency || 'USD';
    els.remind.value = String(state.settings.defaultRemindDays || 0);
    els.nextDue.value = L.toDateTimeInput(Date.now() + 7 * 86400000);
    els.save.textContent = 'Add subscription';
    els.cancel.hidden = true;
  }

  function actionButton(label, act, id) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'secondary';
    btn.dataset.act = act;
    btn.dataset.id = id;
    btn.textContent = label;
    return btn;
  }

  function render() {
    els.list.textContent = '';
    const items = L.listUpcoming(state.subs, Date.now());
    els.empty.hidden = items.length > 0;

    for (const sub of items) {
      const li = document.createElement('li');

      const info = document.createElement('div');
      info.className = 'info';
      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = sub.name;
      const meta = document.createElement('div');
      meta.className = 'meta';
      const interval = L.INTERVALS[sub.interval] ? L.INTERVALS[sub.interval].label : sub.interval;
      meta.textContent = L.formatAmount(sub.amount, sub.currency) + ' · ' + interval +
        ' · due ' + L.formatDue(sub.nextDue) + ' · ' + L.daysLabel(sub.daysUntil);
      info.append(name, meta);

      const actions = document.createElement('div');
      actions.className = 'actions';
      actions.append(
        actionButton('Edit', 'edit', sub.id),
        actionButton('Mark paid', 'paid', sub.id),
        actionButton('Delete', 'delete', sub.id)
      );

      li.append(info, actions);
      els.list.append(li);
    }
  }

  els.form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const wasEditing = Boolean(state.editingId);

    const input = {
      name: els.name.value,
      amount: els.amount.value,
      currency: els.currency.value,
      interval: els.interval.value,
      remindDaysBefore: els.remind.value,
      nextDue: els.nextDue.value,
      note: els.note.value
    };

    const result = wasEditing
      ? L.updateSubscription(state.subs, state.editingId, input)
      : L.addSubscription(state.subs, input, Date.now());

    if (!result.ok) {
      setStatus(result.error);
      return;
    }

    state.subs = result.subs;
    await persist();
    await reschedule();
    resetForm();
    render();
    setStatus((wasEditing ? 'Updated' : 'Added') + ' ' + result.subscription.name + '.');
  });

  els.cancel.addEventListener('click', () => {
    resetForm();
    render();
    setStatus('Edit cancelled.');
  });

  els.list.addEventListener('click', async (event) => {
    const btn = event.target.closest('button[data-act]');
    if (!btn) return;
    const id = btn.dataset.id;
    const sub = state.subs[id];
    if (!sub) return;

    if (btn.dataset.act === 'edit') {
      state.editingId = id;
      els.name.value = sub.name;
      els.amount.value = String(sub.amount);
      els.currency.value = sub.currency;
      els.interval.value = sub.interval;
      els.remind.value = String(sub.remindDaysBefore);
      els.nextDue.value = L.toDateTimeInput(sub.nextDue);
      els.note.value = sub.note || '';
      els.save.textContent = 'Save changes';
      els.cancel.hidden = false;
      els.status.textContent = 'Editing ' + sub.name + '.';
      return;
    }

    if (btn.dataset.act === 'paid') {
      const next = L.advanceDue(sub.nextDue, sub.interval);
      if (!next) {
        setStatus('Could not advance the due date.');
        return;
      }
      state.subs[id] = Object.assign({}, sub, { nextDue: next, updatedAt: Date.now() });
      await persist();
      await reschedule();
      render();
      setStatus('Next due advanced for ' + sub.name + '.');
      return;
    }

    if (btn.dataset.act === 'delete') {
      const result = L.removeSubscription(state.subs, id);
      if (!result.ok) {
        setStatus(result.error);
        return;
      }
      state.subs = result.subs;
      if (state.editingId === id) resetForm();
      await persist();
      await reschedule();
      render();
      setStatus('Deleted ' + sub.name + '.');
    }
  });

  chrome.storage.local.get(KEY).then((data) => {
    const store = data[KEY] || {};
    state.subs = store.subs || {};
    state.settings = Object.assign({ defaultRemindDays: 0, currency: 'USD' }, store.settings || {});
    resetForm();
    render();
  }).catch(() => setStatus('Could not load subscriptions.'));
})();
