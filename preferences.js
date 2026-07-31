const fs = require('fs/promises');
const path = require('path');

const DEFAULT_PREFERENCES = Object.freeze({
  showInDock: true
});

function normalizePreferences(value) {
  return {
    showInDock: typeof value?.showInDock === 'boolean'
      ? value.showInDock
      : DEFAULT_PREFERENCES.showInDock
  };
}

async function readPreferences(filePath) {
  try {
    const contents = await fs.readFile(filePath, 'utf8');
    return normalizePreferences(JSON.parse(contents));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

async function writePreferences(filePath, preferences) {
  const normalized = normalizePreferences(preferences);
  const directory = path.dirname(filePath);
  const temporaryPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;

  await fs.mkdir(directory, { recursive: true });

  try {
    await fs.writeFile(temporaryPath, `${JSON.stringify(normalized, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600
    });
    await fs.rename(temporaryPath, filePath);
  } catch (error) {
    await fs.unlink(temporaryPath).catch(() => {});
    throw error;
  }

  return normalized;
}

module.exports = {
  DEFAULT_PREFERENCES,
  normalizePreferences,
  readPreferences,
  writePreferences
};
