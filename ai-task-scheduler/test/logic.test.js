const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

const settings = { workStart: '09:00', workEnd: '17:00', breakMinutes: 0 };
const task = (over) => Object.assign({
  id: 't1',
  title: 'Task',
  estimateMinutes: 30,
  deadline: null,
  priority: 2,
  createdAt: 1
}, over);

const morning = new Date(2026, 0, 15, 8, 0).getTime();

test('parseTimeToMinutes accepts HH:MM and rejects junk', () => {
  assert.equal(L.parseTimeToMinutes('09:00'), 540);
  assert.equal(L.parseTimeToMinutes('23:59'), 1439);
  assert.equal(L.parseTimeToMinutes('9:00'), 540);
  assert.equal(L.parseTimeToMinutes('24:00'), null);
  assert.equal(L.parseTimeToMinutes('09:60'), null);
  assert.equal(L.parseTimeToMinutes('morning'), null);
});

test('minutesToTime wraps and pads', () => {
  assert.equal(L.minutesToTime(540), '09:00');
  assert.equal(L.minutesToTime(0), '00:00');
  assert.equal(L.minutesToTime(1440 + 5), '00:05');
});

test('validateTask rejects empty titles and non-positive minutes', () => {
  assert.equal(L.validateTask({ title: '', estimateMinutes: 30 }).ok, false);
  assert.equal(L.validateTask({ title: '   ', estimateMinutes: 30 }).ok, false);
  assert.equal(L.validateTask({ title: 'Task', estimateMinutes: 0 }).ok, false);
  assert.equal(L.validateTask({ title: 'Task', estimateMinutes: -5 }).ok, false);
  assert.equal(L.validateTask({ title: 'Task', estimateMinutes: 'soon' }).ok, false);
});

test('validateTask rejects an invalid deadline', () => {
  assert.equal(L.validateTask({ title: 'Task', estimateMinutes: 30, deadline: 'not-a-date' }).ok, false);
});

test('validateTask builds a task with sane defaults', () => {
  const result = L.validateTask({ title: '  Write report  ', estimateMinutes: '45', priority: '3' });
  assert.equal(result.ok, true);
  assert.equal(result.task.title, 'Write report');
  assert.equal(result.task.estimateMinutes, 45);
  assert.equal(result.task.priority, 3);
  assert.equal(result.task.deadline, null);
  assert.ok(result.task.id);
});

test('validateTask falls back to normal priority for junk values', () => {
  const result = L.validateTask({ title: 'Task', estimateMinutes: 10, priority: '9' });
  assert.equal(result.ok, true);
  assert.equal(result.task.priority, 2);
});

test('scheduleDay fills the day and inserts a break between tasks', () => {
  const tasks = [
    task({ id: 'a', estimateMinutes: 45 }),
    task({ id: 'b', estimateMinutes: 30 })
  ];
  const plan = L.scheduleDay(tasks, { workStart: '09:00', workEnd: '17:00', breakMinutes: 10 }, morning);
  assert.equal(plan.blocks.length, 3);
  assert.equal(plan.blocks[0].kind, 'task');
  assert.equal(L.formatTime(plan.blocks[0].start), '09:00');
  assert.equal(L.formatTime(plan.blocks[0].end), '09:45');
  assert.equal(plan.blocks[1].kind, 'break');
  assert.equal(L.formatTime(plan.blocks[1].start), '09:45');
  assert.equal(L.formatTime(plan.blocks[1].end), '09:55');
  assert.equal(L.formatTime(plan.blocks[2].start), '09:55');
  assert.equal(plan.unscheduled.length, 0);
  assert.equal(plan.warnings.length, 0);
});

test('scheduleDay orders by deadline then priority', () => {
  const tasks = [
    task({ id: 'later', title: 'Later', estimateMinutes: 10, priority: 1, deadline: new Date(2026, 0, 20, 12, 0).getTime() }),
    task({ id: 'urgent', title: 'Urgent', estimateMinutes: 10, priority: 3, deadline: null })
  ];
  const plan = L.scheduleDay(tasks, settings, morning);
  assert.equal(plan.blocks[0].taskId, 'later');
  assert.equal(plan.blocks[1].taskId, 'urgent');
});

test('scheduleDay reports tasks that do not fit', () => {
  const tasks = [task({ id: 'big', estimateMinutes: 600 })];
  const plan = L.scheduleDay(tasks, { workStart: '09:00', workEnd: '09:30', breakMinutes: 0 }, morning);
  assert.equal(plan.blocks.length, 0);
  assert.equal(plan.unscheduled.length, 1);
  assert.equal(plan.unscheduled[0].id, 'big');
});

test('scheduleDay warns when a task misses its deadline', () => {
  const tasks = [task({ id: 'x', estimateMinutes: 30, deadline: new Date(2026, 0, 15, 9, 10).getTime() })];
  const plan = L.scheduleDay(tasks, { workStart: '09:00', workEnd: '17:00', breakMinutes: 0 }, morning);
  assert.equal(plan.blocks.length, 1);
  assert.equal(plan.warnings.length, 1);
});

test('scheduleDay handles empty input and invalid windows', () => {
  assert.deepEqual(L.scheduleDay([], settings, morning).blocks, []);
  const invalid = L.scheduleDay([task({ id: 'x' })], { workStart: '17:00', workEnd: '09:00', breakMinutes: 0 }, morning);
  assert.equal(invalid.blocks.length, 0);
  assert.equal(invalid.unscheduled.length, 1);
  assert.ok(invalid.warnings.length > 0);
});

test('formatTime and formatDuration render human values', () => {
  assert.equal(L.formatTime(new Date(2026, 0, 15, 9, 5).getTime()), '09:05');
  assert.equal(L.formatDuration(45), '45m');
  assert.equal(L.formatDuration(90), '1h 30m');
});

test('describeDue marks today, tomorrow and overdue', () => {
  const now = new Date(2026, 0, 15, 12, 0).getTime();
  assert.equal(L.describeDue(new Date(2026, 0, 15, 18, 0).getTime(), now), 'Today 18:00');
  assert.equal(L.describeDue(new Date(2026, 0, 16, 9, 0).getTime(), now), 'Tomorrow 09:00');
  assert.equal(L.describeDue(new Date(2026, 0, 15, 10, 0).getTime(), now), 'Overdue');
  assert.equal(L.describeDue(null, now), '');
});
