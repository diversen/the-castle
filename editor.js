// Each expanded branch carries its own game state so siblings can be explored independently.
function editorEncounter(state, subject, explicitLine) {
  const {scene, flags} = state;
  const route = trailRoute(scene, subject);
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
  let selected;
  const el = editorElement;
  const {textFor, edit} = createTextEditor({
    languages, groups:['lines','actions'], getLabels:() => ui.editing,
    storageKey:'gallows-dialogue-drafts:' + location.pathname,
    onInput(lang, group, id) {
      if (lang === $('language').value) for (const button of $('tree').querySelectorAll('.card')) {
        if (button.dataset.group === group && button.dataset.id === id) button.lastElementChild.textContent = textFor(lang, group, id);
      }
      if (selected?.group === group && selected.id === id && $(lang).value !== textFor(lang, group, id)) {
        $(lang).value = textFor(lang, group, id);
      }
    },
    onReady() { for (const lang of languages) $(lang).readOnly = false; }
  });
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
    edit(lang, group, id, value);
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
})();
