// HookRelay dashboard: log simulated webhooks, filter, replay and delete events.
(async function () {
  'use strict';

  const L = window.WebhookRelayLogic;

  const els = {
    path: document.getElementById('path'),
    method: document.getElementById('method'),
    headers: document.getElementById('headers'),
    body: document.getElementById('body'),
    send: document.getElementById('send'),
    clear: document.getElementById('clear'),
    status: document.getElementById('status'),
    filterPath: document.getElementById('filter-path'),
    filterAction: document.getElementById('filter-action'),
    replayResult: document.getElementById('replay-result'),
    list: document.getElementById('list')
  };

  let events = [];

  async function send(message) {
    return await chrome.runtime.sendMessage(message);
  }

  function render() {
    const filtered = L.filterEvents(events, { path: els.filterPath.value, action: els.filterAction.value });
    els.list.textContent = '';

    if (!filtered.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = events.length
        ? 'No events match the filters.'
        : 'No events yet. Send a simulated webhook to start.';
      els.list.append(empty);
      return;
    }

    for (const event of filtered) {
      const card = document.createElement('article');
      card.className = 'card';

      const head = document.createElement('div');
      head.className = 'head';
      const title = document.createElement('strong');
      title.textContent = event.method + ' ' + event.path;
      const meta = document.createElement('span');
      meta.textContent = new Date(event.receivedAt).toLocaleString();
      head.append(title, meta);

      const action = document.createElement('p');
      action.className = 'action';
      action.textContent = event.action ? 'Action: ' + event.action : 'Action: (none)';

      const info = document.createElement('p');
      info.className = 'info';
      info.textContent = L.formatBytes(event.size) + ' \u00b7 ' + (event.isJson ? 'JSON' : 'text');

      const actions = document.createElement('div');
      actions.className = 'actions';

      const replay = document.createElement('button');
      replay.type = 'button';
      replay.textContent = 'Replay';
      replay.addEventListener('click', async () => {
        const result = await send({ type: 'replay-event', event: event });
        if (result && result.ok) {
          els.replayResult.textContent = 'Replayed ' + event.method + ' ' + event.path + ' \u2192 ' +
            result.replay.result.status + ' at ' + new Date(result.replay.replayedAt).toLocaleTimeString();
        } else {
          els.replayResult.textContent = (result && result.error) || 'Replay failed.';
        }
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = 'Delete';
      del.addEventListener('click', async () => {
        const result = await send({ type: 'delete-events', ids: [event.id] });
        if (result && result.ok) {
          events = result.events;
          render();
        }
      });

      actions.append(replay, del);
      card.append(head, action, info, actions);
      els.list.append(card);
    }
  }

  async function loadEvents() {
    const result = await send({ type: 'list-events' });
    events = result && result.ok ? result.events : [];
    render();
  }

  els.send.addEventListener('click', async () => {
    const result = await send({
      type: 'log-event',
      path: els.path.value || '/',
      method: els.method.value,
      headers: L.parseHeaders(els.headers.value),
      body: els.body.value
    });

    if (result && result.ok) {
      els.status.textContent = 'Logged ' + result.event.method + ' ' + result.event.path +
        ' (' + result.count + ' total).';
      els.path.value = '';
      await loadEvents();
    } else {
      els.status.textContent = (result && result.error) || 'Could not log event.';
    }
  });

  els.filterPath.addEventListener('input', render);
  els.filterAction.addEventListener('input', render);

  els.clear.addEventListener('click', async () => {
    const result = await send({ type: 'clear-events' });
    if (result && result.ok) {
      events = result.events;
      els.replayResult.textContent = '';
      render();
    }
  });

  await loadEvents();
})();
