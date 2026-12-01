// Each expanded branch carries its own game state so siblings can be explored independently.
function editorEncounter(state, subject, explicitLine) {
  const {scene, flags} = state;
  const route = trailRoute(scene, subject, flags);
  if (route) return editorPassage(state, route);
  const line = explicitLine ?? (subject === 'things' ? (heldItems(flags).length ? 'inBag' : 'emptyPocket') : lodgingEncounter(scene, subject, flags));
  const thoughts = new Set(state.thoughts);
  if (subject === 'traveller') thoughts.add(scene + '/' + line);
  return {...state, subject, line, thoughts};
}

function editorPassage(state, route) {
  const {scene, mark, read, approach} = lodgingPassages[route];
  const next = {...state, scene, subject:null, line:null, flags:new Set(state.flags)};
  if (mark) next.flags.add(mark);
  if (read) return editorEncounter(next, ...read);
  return approach ? editorEncounter(next, approach) : next;
}

function editorChoices(state) {
  const {scene, subject, flags, line, thoughts} = state;
  const topic = subject === 'traveller' ? lodgingEncounter(scene, subject, flags) : line;
  return Object.entries(encounterChoices(scene, subject, topic, flags)).filter(([,effect]) =>
    subject !== 'traveller' || !thoughts.has(scene + '/' + effect.next));
}

function editorFollow(state, effect) {
  const flags = new Set(state.flags);
  if (effect.mark) flags.add(effect.mark);
  if (effect.unmark) flags.delete(effect.unmark);
  const next = {...state, flags};
  if (effect.to) return editorPassage(next, effect.to);
  if (effect.approach) return editorEncounter(next, effect.approach);
  return editorEncounter(next, effect.deliverTo ?? state.subject, effect.next);
}

(() => {
  const $ = id => document.getElementById(id);
  const ui = lodgingLocales.da;
  const languages = ['en','da'];
  const storageKey = 'gallows-dialogue-drafts:' + location.pathname;
  const drafts = {en:{lines:{},actions:{}}, da:{lines:{},actions:{}}};
  const saving = new Set(), errors = new Map();
  let canSave = false, channel, selected;
  let storageAvailable = true;
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    for (const lang of languages) for (const group of ['lines','actions']) {
      for (const [id, edit] of Object.entries(stored?.[lang]?.[group] ?? {})) {
        if (Object.hasOwn(lodgingLocales[lang][group], id) && typeof edit?.value === 'string' &&
            typeof edit.base === 'string' && edit.value !== lodgingLocales[lang][group][id]) drafts[lang][group][id] = edit;
      }
    }
  } catch { storageAvailable = false; }

  function el(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function textFor(lang, group, id) {
    return drafts[lang][group][id]?.value ?? lodgingLocales[lang][group][id];
  }
  function updateCards(lang, group, id) {
    if (lang !== $('language').value) return;
    for (const button of $('tree').querySelectorAll('.card')) {
      if (button.dataset.group === group && button.dataset.id === id) button.lastElementChild.textContent = textFor(lang, group, id);
    }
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
      if (!response.ok || !result.saved) throw Error(result.error || 'Serveren kunne ikke gemme teksten.');
      lodgingLocales[lang][group][id] = value;
      if (edits[id].value === value) delete edits[id];
      else edits[id].base = value;
      persistDraft(lang, group, id);
      channel?.postMessage({lang, group, id, value});
    } catch (error) {
      if (edits[id].value === value) {
        const message = error instanceof TypeError ? 'Kunne ikke få forbindelse til serveren.' : error.message;
        errors.set(key, {lang, group, id, message});
      }
    } finally {
      saving.delete(key);
      updateStatus();
    }
  }
  function updateStatus() {
    let count = 0;
    for (const lang of languages) for (const edits of Object.values(drafts[lang])) {
      count += Object.keys(edits).length;
    }
    const conflicts = [...errors.values()].filter(error => error.current !== undefined);
    $('save').disabled = !canSave || saving.size > 0 || count === conflicts.length;
    let status = canSave ? 'Alle ændringer er gemt.' : 'Læsevisning.';
    if (count) status = count + (count === 1 ? ' ugemt ændring.' : ' ugemte ændringer.');
    if (saving.size) status = 'Gemmer…';
    $('draft-status').textContent = status + (count && !storageAvailable ? ' Hold fanen åben.' : '');
    $('save-errors').replaceChildren();
    for (const [key, {lang, group, id, current, message}] of errors) {
      const conflict = current !== undefined;
      const note = el('p', lang + ' · ' + id + ' — ' + (conflict ? 'Teksten i filen er ændret: ' + current : message));
      $('save-errors').append(note);
      if (!conflict) continue;
      const useDraft = el('button', 'Behold min kladde');
      useDraft.onclick = () => {
        lodgingLocales[lang][group][id] = current;
        drafts[lang][group][id].base = current;
        errors.delete(key);
        persistDraft(lang, group, id);
        updateStatus();
      };
      const useDisk = el('button', 'Brug teksten fra filen');
      useDisk.onclick = () => {
        lodgingLocales[lang][group][id] = current;
        delete drafts[lang][group][id];
        errors.delete(key);
        persistDraft(lang, group, id);
        updateCards(lang, group, id);
        if (selected?.group === group && selected.id === id) $(lang).value = current;
        updateStatus();
      };
      $('save-errors').append(useDraft, useDisk);
    }
  }

  $('save').onclick = async () => {
    if (!canSave || saving.size) return;
    const pending = [];
    for (const lang of languages) for (const [group, edits] of Object.entries(drafts[lang])) {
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
  function select(group, id, focus = false) {
    selected = id ? {group, id} : null;
    $('entry-name').textContent = id ? (group === 'actions' ? 'Spillerens valg' : ui.speakers[lodgingDialogue[id][0]]) + ' · ' + id : 'Vælg en tekst i træet.';
    for (const lang of languages) {
      $(lang).disabled = !id;
      $(lang).value = id ? textFor(lang, group, id) : '';
    }
    for (const button of $('tree').querySelectorAll('.card')) {
      button.setAttribute('aria-pressed', String(button.dataset.group === group && button.dataset.id === id));
    }
    if (focus) $($('language').value).focus();
  }
  function card(group, id) {
    const button = el('button', undefined, 'card');
    const speaker = group === 'lines' ? lodgingDialogue[id][0] : null;
    Object.assign(button.dataset, {group, id, speaker:speaker ?? ''});
    button.setAttribute('aria-pressed', String(selected?.group === group && selected?.id === id));
    const label = el('span', textFor($('language').value, group, id));
    label.lang = $('language').value;
    button.append(el('small', speaker ? ui.speakers[speaker] : 'Spillerens valg'), label);
    button.onclick = () => select(group, id, true);
    return button;
  }
  for (const lang of languages) $(lang).oninput = () => {
    const {group, id} = selected;
    const value = $(lang).value;
    const base = lodgingLocales[lang][group][id];
    const key = [lang, group, id].join('/');
    if (value === base && !saving.has(key) && !errors.has(key)) delete drafts[lang][group][id];
    else drafts[lang][group][id] = {base:drafts[lang][group][id]?.base ?? base, value};
    if (errors.get(key)?.current === undefined) errors.delete(key);
    persistDraft(lang, group, id);
    updateStatus();
    updateCards(lang, group, id);
  };

  function fold(label, build) {
    const details = el('details');
    details.append(el('summary', label));
    details.ontoggle = () => {
      if (details.open && details.childElementCount === 1) details.append(build());
    };
    return details;
  }
  function subjects(state) {
    return isEnding(state.scene) ? [] : [...lodgingSubjects(state.scene, state.flags), 'things'];
  }
  // Only fold a loop back when the player would have the same choices on returning.
  function stateKey({scene, flags, thoughts}, subject = null, line = null) {
    return JSON.stringify([scene, subject, line, [...flags].sort(), [...thoughts].sort()]);
  }
  function backLink(label, target) {
    const link = el('button', '↑ ' + label, 'back-link');
    link.onclick = () => {
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'center', inline:'nearest'});
    };
    return link;
  }
  function sceneMenu(state, label, ancestors) {
    const key = stateKey(state);
    if (ancestors.has(key)) return backLink('Tilbage til ' + ui.places[state.scene][0], ancestors.get(key));
    const menu = fold(label, () => {
      const path = new Map(ancestors).set(key, menu.firstElementChild);
      const list = el('div', undefined, 'branches');
      for (const id of subjects(state)) {
        list.append(fold(ui.subjects[id], () => renderNode(editorEncounter(state, id), true, path)));
      }
      return list;
    });
    return menu;
  }
  function updateEndingNarration(paragraph) {
    const lang = $('language').value;
    paragraph.lang = lang;
    paragraph.textContent = lodgingLocales[lang].places[paragraph.dataset.ending][1];
  }
  function renderNode(state, expanded, ancestors) {
    const node = el('div');
    if (!state.line) {
      node.append(el('p', ui.places[state.scene][0], 'scene-note'));
      if (isEnding(state.scene)) {
        const narration = el('p');
        narration.dataset.ending = state.scene;
        updateEndingNarration(narration);
        node.append(narration);
      } else node.append(sceneMenu(state, 'Udforsk scenen', ancestors));
      return node;
    }
    const key = stateKey(state, state.subject, state.line);
    if (ancestors.has(key)) return backLink('Til replikken ovenfor · ' + ui.subjects[state.subject], ancestors.get(key));
    const lineCard = card('lines', state.line);
    const path = new Map(ancestors).set(key, lineCard);
    node.append(lineCard);
    const choices = editorChoices(state);
    function branches() {
      const list = el('div', undefined, 'branches');
      for (const [id, effect] of choices) {
        const branch = el('div', undefined, 'branch');
        const next = editorFollow(state, effect);
        branch.append(card('actions', id));
        if (next.line && (next.subject !== state.subject || next.scene !== state.scene)) {
          branch.append(el('p', ui.places[next.scene][0] + ' · ' + ui.subjects[next.subject], 'scene-note'));
        }
        branch.append(renderNode(next, false, path));
        list.append(branch);
      }
      return list;
    }
    if (choices.length) node.append(expanded ? branches() : fold('Vis ' + choices.length + ' valg', branches));
    node.append(sceneMenu(state, 'Træd tilbage · ' + ui.places[state.scene][0], path));
    return node;
  }

  function startState() {
    const [scene,,initial] = lodgingStarts[$('checkpoint').value];
    return {scene, flags:new Set(initial), thoughts:new Set()};
  }
  function renderRoot() {
    const root = editorEncounter(startState(), $('subject').value);
    $('tree').replaceChildren(renderNode(root, true, new Map()));
    select('lines', root.line);
  }
  function changeStart(preferred) {
    const ids = subjects(startState());
    $('subject').replaceChildren(...ids.map(id => new Option(ui.subjects[id], id)));
    $('subject').value = ids.includes(preferred) ? preferred : ids[0];
    renderRoot();
  }
  for (const id of Object.keys(lodgingStarts)) $('checkpoint').add(new Option(ui.starts[id], id));
  $('checkpoint').onchange = () => changeStart($('subject').value);
  $('subject').onchange = renderRoot;
  $('language').onchange = () => {
    const lang = $('language').value;
    for (const button of $('tree').querySelectorAll('.card')) {
      button.lastElementChild.lang = lang;
      button.lastElementChild.textContent = textFor(lang, button.dataset.group, button.dataset.id);
    }
    for (const narration of $('tree').querySelectorAll('[data-ending]')) updateEndingNarration(narration);
  };

  changeStart();
  updateStatus();
  async function connectEditor() {
    if (location.protocol !== 'http:' || !['localhost','127.0.0.1'].includes(location.hostname)) return;
    try {
      const response = await fetch('/api/dialogue', {cache:'no-store'});
      if (!response.ok || (await response.json()).autosave !== true) return;
    } catch { return; }
    canSave = true;
    if ('BroadcastChannel' in window) channel = new BroadcastChannel('gallows-dialogue');
    for (const lang of languages) $(lang).readOnly = false;
    $('save-help').hidden = true;
    updateStatus();
  }
  connectEditor();
})();
