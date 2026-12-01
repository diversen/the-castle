// Each expanded branch carries its own game state so siblings can be explored independently.
function editorEncounter(state, subject, explicitLine) {
  const {scene, flags} = state;
  const route = subject === 'yardTrail' && flags.has('knowsRoad') ? 'straightToDoor' : lodgingObjects[subject]?.routes?.[scene];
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

// Patch only the string literals being edited. Keep source notes and surrounding formatting.
function exportDialogue(source, lang, edits) {
  if (!source.includes('lodgingLocales.' + lang + ' = {')) throw Error('Vælg spillets ' + lang + '.js.');
  for (const group of ['lines', 'actions']) {
    const changes = new Map(Object.entries(edits[group]));
    if (!changes.size) continue;
    const block = new RegExp('(^  ' + group + ':\\s*\\{)([\\s\\S]*?)(^  \\})', 'm');
    source = source.replace(block, (whole, open, body, close) => {
      const pairs = /(\w+)(\s*:\s*)("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g;
      return open + body.replace(pairs, (entry, id, colon, literal) => {
        if (!changes.has(id)) return entry;
        const {base, value} = changes.get(id);
        const original = literal[0] === '"' ? JSON.parse(literal) : literal.slice(1,-1).replace(/\\(['\\])/g, '$1');
        if (original !== base && original !== value) throw Error('Teksten ' + id + ' er ændret i sprogfilen. Tjek originalen før eksport.');
        if (!value.trim()) throw Error('Udfyld den tomme tekst i ' + id + '.');
        changes.delete(id);
        return id + colon + JSON.stringify(value);
      }) + close;
    });
    if (changes.size) throw Error('Kunne ikke finde ' + [...changes.keys()].join(', ') + ' i sprogfilen.');
  }
  return source;
}

(() => {
  const $ = id => document.getElementById(id);
  const ui = lodgingLocales.da;
  const languages = ['en','da'];
  const storageKey = 'gallows-dialogue-drafts:' + location.pathname;
  const drafts = {en:{lines:{},actions:{}}, da:{lines:{},actions:{}}};
  let selected, pendingLanguage;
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
  function updateStatus() {
    let count = 0;
    for (const lang of languages) {
      const edits = Object.values(drafts[lang]).flatMap(Object.values);
      count += edits.length;
      $('export-' + lang).disabled = !edits.length;
    }
    $('draft-status').textContent = count
      ? count + (count === 1 ? ' tekstændring' : ' tekstændringer') + (storageAvailable ? ' i browserens kladde.' : ' i denne fane. Hent sprogfilen, før du lukker.')
      : 'Ingen tekstændringer.';
  }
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
    if (value === base) delete drafts[lang][group][id];
    else drafts[lang][group][id] = {base:drafts[lang][group][id]?.base ?? base, value};
    try { localStorage.setItem(storageKey, JSON.stringify(drafts)); storageAvailable = true; }
    catch { storageAvailable = false; }
    updateStatus();
    $('export-status').textContent = '';
    if (lang === $('language').value) {
      for (const button of $('tree').querySelectorAll('.card')) {
        if (button.dataset.group === group && button.dataset.id === id) button.lastElementChild.textContent = value;
      }
    }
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
  function renderNode(state, expanded, ancestors) {
    const node = el('div');
    if (!state.line) {
      node.append(el('p', ui.places[state.scene][0], 'scene-note'));
      if (isEnding(state.scene)) node.append(el('p', ui.places[state.scene][1]));
      else node.append(sceneMenu(state, 'Udforsk scenen', ancestors));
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
  };

  function download(lang, source) {
    const data = exportDialogue(source, lang, drafts[lang]);
    const url = URL.createObjectURL(new Blob([data], {type:'text/javascript;charset=utf-8'}));
    const link = el('a');
    link.href = url;
    link.download = lang + '.js';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    $('export-status').textContent = 'Læg ' + lang + '.js i locales-mappen, og genindlæs spillet.';
  }
  $('source-file').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try { download(pendingLanguage, await file.text()); }
    catch (error) { $('export-status').textContent = error.message; }
  };
  if (location.protocol === 'file:') {
    $('save-help').textContent = 'Ved hentning skal du vælge den oprindelige fil fra locales-mappen. Læg den hentede kopi tilbage i mappen for at bruge rettelserne i spillet.';
  }
  for (const lang of languages) $('export-' + lang).onclick = async () => {
    if (location.protocol === 'file:') {
      pendingLanguage = lang;
      $('export-status').textContent = 'Vælg locales/' + lang + '.js som grundlag for den nye fil.';
      $('source-file').value = '';
      $('source-file').click();
      return;
    }
    try {
      const response = await fetch('locales/' + lang + '.js', {cache:'no-store'});
      if (!response.ok) throw Error('Kunne ikke hente sprogfilen.');
      download(lang, await response.text());
    } catch (error) { $('export-status').textContent = error.message; }
  };
  changeStart();
  updateStatus();
})();
