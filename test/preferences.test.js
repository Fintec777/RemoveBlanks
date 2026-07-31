const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  DEFAULT_PREFERENCES,
  normalizePreferences,
  readPreferences,
  writePreferences
} = require('../preferences');

test('normalizes missing or invalid Dock preferences to visible', () => {
  assert.deepEqual(normalizePreferences(), DEFAULT_PREFERENCES);
  assert.deepEqual(normalizePreferences({ showInDock: 'false' }), DEFAULT_PREFERENCES);
});

test('persists and reloads a hidden Dock preference', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'removeblanks-preferences-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const filePath = path.join(directory, 'preferences.json');

  await writePreferences(filePath, { showInDock: false });

  assert.deepEqual(await readPreferences(filePath), { showInDock: false });
  assert.equal((await fs.readdir(directory)).length, 1);
});

test('uses defaults when the preferences file is missing or malformed', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'removeblanks-preferences-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const filePath = path.join(directory, 'preferences.json');

  assert.deepEqual(await readPreferences(filePath), DEFAULT_PREFERENCES);

  await fs.writeFile(filePath, '{invalid json', 'utf8');
  assert.deepEqual(await readPreferences(filePath), DEFAULT_PREFERENCES);
});
