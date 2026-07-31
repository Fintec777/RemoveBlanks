const rawInput = document.getElementById('raw-input');
const openBtn = document.getElementById('open-btn');
const clearBtn = document.getElementById('clear-btn');
const dropZone = document.getElementById('drop-zone');
const urlList = document.getElementById('url-list');
const count = document.getElementById('count');
const status = document.getElementById('status');
const macSettings = document.getElementById('mac-settings');
const showInDockToggle = document.getElementById('show-in-dock');
const dockSettingStatus = document.getElementById('dock-setting-status');

function extractUrlCandidates(text) {
  const deduped = [];
  const seen = new Set();

  const schemeMatches = [...text.matchAll(/https?:\/\//gi)];

  if (schemeMatches.length > 0) {
    const starts = schemeMatches.map((m) => m.index ?? 0);
    for (let i = 0; i < starts.length; i += 1) {
      const start = starts[i];
      const end = i + 1 < starts.length ? starts[i + 1] : text.length;
      const segment = text.slice(start, end);
      const candidate = segment.replace(/\s+/g, '');
      if (candidate && !seen.has(candidate)) {
        seen.add(candidate);
        deduped.push(candidate);
      }
    }
    return deduped;
  }

  const lines = text
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, ''))
    .filter(Boolean);

  for (const line of lines) {
    if (!seen.has(line)) {
      seen.add(line);
      deduped.push(line);
    }
  }

  return deduped;
}

function normalizeUrl(url) {
  const hasScheme = /^https?:\/\//i.test(url);
  const candidate = hasScheme ? url : `https://${url}`;

  try {
    return new URL(candidate).toString();
  } catch {
    return null;
  }
}

function render() {
  const candidates = extractUrlCandidates(rawInput.value);
  const normalized = candidates.map(normalizeUrl).filter(Boolean);

  urlList.innerHTML = '';
  for (const url of normalized) {
    const li = document.createElement('li');
    li.textContent = url;
    urlList.appendChild(li);
  }

  count.textContent = `Detected: ${normalized.length}`;
  openBtn.disabled = normalized.length === 0;

  return normalized;
}

async function initializeDockPreference() {
  if (!window.removeBlanksApi || typeof window.removeBlanksApi.getDockPreference !== 'function') {
    return;
  }

  try {
    const preference = await window.removeBlanksApi.getDockPreference();
    if (!preference.supported) {
      return;
    }

    showInDockToggle.checked = preference.showInDock;
    showInDockToggle.disabled = false;
    macSettings.hidden = false;
  } catch (error) {
    macSettings.hidden = false;
    dockSettingStatus.textContent = `Could not load the Dock setting: ${String(error)}`;
  }
}

async function updateDockPreference() {
  const requestedValue = showInDockToggle.checked;
  const previousValue = !requestedValue;
  showInDockToggle.disabled = true;
  dockSettingStatus.textContent = 'Saving…';

  try {
    const result = await window.removeBlanksApi.setDockPreference(requestedValue);
    if (!result.ok) {
      throw new Error(result.error || 'The Dock setting could not be saved.');
    }

    showInDockToggle.checked = result.showInDock;
    dockSettingStatus.textContent = result.showInDock
      ? 'RemoveBlanks now appears in the Dock.'
      : 'RemoveBlanks is now running from the menu bar only.';
  } catch (error) {
    showInDockToggle.checked = previousValue;
    dockSettingStatus.textContent = `Could not save the Dock setting: ${String(error)}`;
  } finally {
    showInDockToggle.disabled = false;
  }
}

async function openUrls() {
  const urls = render();
  if (urls.length === 0) {
    status.textContent = 'No valid URLs found.';
    return;
  }

  try {
    if (window.removeBlanksApi && typeof window.removeBlanksApi.openUrls === 'function') {
      const result = await window.removeBlanksApi.openUrls(urls);
      if (result.failed > 0) {
        status.textContent = `Opened ${result.opened} link(s), ${result.failed} failed.`;
      } else {
        status.textContent = `Opened ${result.opened} link(s).`;
      }
      return;
    }

    // Fallback path if preload bridge is unavailable.
    for (const url of urls) {
      window.open(url, '_blank');
    }
    status.textContent = `Opened ${urls.length} link(s) via fallback.`;
  } catch (error) {
    status.textContent = `Failed to open URL(s): ${String(error)}`;
  }
}

async function handleDrop(event) {
  event.preventDefault();
  dropZone.classList.remove('drag-over');

  const dt = event.dataTransfer;
  const parts = [];

  const textUriList = dt.getData('text/uri-list');
  if (textUriList) {
    parts.push(textUriList);
  }

  const plainText = dt.getData('text/plain');
  if (plainText) {
    parts.push(plainText);
  }

  if (dt.files && dt.files.length > 0) {
    for (const file of dt.files) {
      if (file.path && window.removeBlanksApi && typeof window.removeBlanksApi.readTextFile === 'function') {
        const fileRead = await window.removeBlanksApi.readTextFile(file.path);
        if (fileRead.ok && fileRead.content) {
          parts.push(fileRead.content);
        }
      }
    }
  }

  if (parts.length > 0) {
    const prefix = rawInput.value.trim().length ? '\n' : '';
    rawInput.value += `${prefix}${parts.join('\n')}`;
    render();
  }
}

rawInput.addEventListener('input', render);
openBtn.addEventListener('click', openUrls);
clearBtn.addEventListener('click', () => {
  rawInput.value = '';
  status.textContent = '';
  render();
});

rawInput.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropZone.classList.add('drag-over');
});

rawInput.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});

rawInput.addEventListener('drop', handleDrop);

dropZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', handleDrop);

showInDockToggle.addEventListener('change', updateDockPreference);

render();
initializeDockPreference();
