function localTextEditorHost() {
  return ['http:', 'https:'].includes(location.protocol) &&
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
}

function localeSlot(lang, group, id) {
  const copy = lodgingLocales[lang];
  if (!copy || typeof id !== 'string') return [];
  if (group === 'places') {
    const [scene, field] = id.split('.');
    return [copy.places[scene], {title:0, description:1}[field]];
  }
  if (group === 'opening') return [copy, id === 'winterTitle' ? id : undefined];
  if (['lines','actions','subjects','condition','items'].includes(group)) return [copy[group], id];
  return [];
}
function localeText(lang, group, id) {
  const [object, key] = localeSlot(lang, group, id);
  if (object && Object.hasOwn(object, key)) return object[key];
}
function setLocaleText(lang, group, id, value) {
  const [object, key] = localeSlot(lang, group, id);
  if (object && Object.hasOwn(object, key)) object[key] = value;
}
function editorElement(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function createTextEditor({languages, groups, storageKey, getLabels, activeLanguages = () => languages, acceptsDraft = () => true, onInput, onReady, onSaved = () => {}}) {
  const $ = id => document.getElementById(id);
  const drafts = Object.fromEntries(languages.map(lang =>
    [lang, Object.fromEntries(groups.map(group => [group, {}]))]));
  const saving = new Set(), errors = new Map();
  let canSave = false, channel;
  let storageAvailable = true;
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    for (const lang of languages) for (const group of groups) {
      for (const [id, edit] of Object.entries(stored?.[lang]?.[group] ?? {})) {
        if (acceptsDraft(group, id) && typeof localeText(lang, group, id) === 'string' && typeof edit?.value === 'string' &&
            typeof edit.base === 'string' && edit.value !== localeText(lang, group, id)) drafts[lang][group][id] = edit;
      }
    }
  } catch { storageAvailable = false; }

  function textFor(lang, group, id) {
    return drafts[lang][group][id]?.value ?? localeText(lang, group, id);
  }
  function persistDraft(lang, group, id) {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey)) ?? {};
      stored[lang] ??= {};
      stored[lang][group] ??= {};
      stored[lang][group][id] = drafts[lang][group][id];
      localStorage.setItem(storageKey, JSON.stringify(stored));
      storageAvailable = true;
    }
    catch { storageAvailable = false; }
  }
  async function save({lang, group, id, key, base, value}) {
    const labels = getLabels();
    const edits = drafts[lang][group];
    try {
      const response = await fetch('/api/dialogue', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({lang, group, id, base, value})
      });
      const result = await response.json();
      if (response.status === 409) {
        errors.set(key, {lang, group, id, current:result.current});
        return;
      }
      if (!response.ok || !result.saved) throw Error(result.error || labels.failed);
      setLocaleText(lang, group, id, value);
      if (edits[id].value === value) delete edits[id];
      else edits[id].base = value;
      persistDraft(lang, group, id);
      onSaved({lang, group, id, value});
      channel?.postMessage({lang, group, id, value});
    } catch (error) {
      if (edits[id]?.value === value) {
        const message = error instanceof TypeError ? labels.offline : error.message;
        errors.set(key, {lang, group, id, message});
      }
    } finally {
      saving.delete(key);
      updateStatus();
    }
  }
  function updateStatus() {
    const labels = getLabels();
    let count = 0;
    for (const lang of activeLanguages()) for (const edits of Object.values(drafts[lang])) {
      count += Object.keys(edits).length;
    }
    const conflicts = [...errors.values()].filter(error => activeLanguages().includes(error.lang) && error.current !== undefined);
    $('save').disabled = !canSave || saving.size > 0 || count === conflicts.length;
    let status = canSave ? labels.saved : labels.readOnly;
    if (count) status = count + ' ' + (count === 1 ? labels.change : labels.changes);
    if (saving.size) status = labels.saving;
    $('draft-status').textContent = status + (count && !storageAvailable ? ' ' + labels.keepOpen : '');
    $('save-errors').replaceChildren();
    for (const [key, {lang, group, id, current, message}] of errors) {
      if (!activeLanguages().includes(lang)) continue;
      const conflict = current !== undefined;
      const note = editorElement('p', lang + ' · ' + id + ' — ' + (conflict ? labels.conflict + ' ' + current : message));
      $('save-errors').append(note);
      if (!conflict) continue;
      const useDraft = editorElement('button', labels.keepDraft);
      useDraft.onclick = () => {
        setLocaleText(lang, group, id, current);
        drafts[lang][group][id].base = current;
        errors.delete(key);
        persistDraft(lang, group, id);
        updateStatus();
      };
      const useDisk = editorElement('button', labels.useFile);
      useDisk.onclick = () => {
        setLocaleText(lang, group, id, current);
        delete drafts[lang][group][id];
        errors.delete(key);
        persistDraft(lang, group, id);
        onInput(lang, group, id);
        onSaved({lang, group, id, value:current});
        updateStatus();
      };
      $('save-errors').append(useDraft, useDisk);
    }
  }

  $('save').onclick = async () => {
    if (!canSave || saving.size) return;
    const pending = [];
    for (const lang of activeLanguages()) for (const [group, edits] of Object.entries(drafts[lang])) {
      for (const [id, edit] of Object.entries(edits)) {
        const key = [lang, group, id].join('/');
        if (errors.get(key)?.current !== undefined) continue;
        errors.delete(key);
        pending.push({lang, group, id, key, ...edit});
        saving.add(key);
      }
    }
    updateStatus();
    for (const edit of pending) await save(edit);
  };
  function edit(lang, group, id, value) {
    const base = localeText(lang, group, id);
    const key = [lang, group, id].join('/');
    if (value === base && !saving.has(key) && !errors.has(key)) delete drafts[lang][group][id];
    else drafts[lang][group][id] = {base:drafts[lang][group][id]?.base ?? base, value};
    if (errors.get(key)?.current === undefined) errors.delete(key);
    persistDraft(lang, group, id);
    updateStatus();
    onInput(lang, group, id);
  }

  updateStatus();
  async function connectEditor() {
    if (!localTextEditorHost()) return;
    try {
      const response = await fetch('/api/dialogue', {cache:'no-store'});
      if (!response.ok || (await response.json()).autosave !== true) return;
    } catch { return; }
    canSave = true;
    if ('BroadcastChannel' in window) channel = new BroadcastChannel('gallows-dialogue');
    onReady();
    $('save-help').hidden = true;
    updateStatus();
  }
  connectEditor();
  return {textFor, edit, updateStatus, get writable() { return canSave; }};
}
