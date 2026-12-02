if (localTextEditorHost()) window.sceneTextEditor = (() => {
  const panel = document.getElementById('scene-editor');
  const fields = document.getElementById('scene-fields');
  const inputs = new Map();
  let copy, scene, catalog, editor;

  function updateField({lang, group, id}) {
    if (lang !== copy?.lang) return;
    const input = inputs.get(group + '/' + id);
    if (!input && group !== 'subjects') return;
    const value = editor.textFor(lang, group, id);
    if (input && input.value !== value) input.value = value;
    if (group === 'places' && id === scene + '.title') {
      panel.querySelector('summary').textContent = copy.editing.title + ' · ' + value;
    }
    if (group === 'subjects') {
      const heading = fields.querySelector('[data-section="' + id + '"]');
      if (heading) heading.textContent = value;
    }
  }

  function show(nextScene, language, flags, onSaved, histories) {
    if (scene === nextScene && copy === language) return;
    const labels = language.editing;
    scene = nextScene;
    copy = language;
    if (!editor) editor = createTextEditor({
      languages:['en','da'], groups:sceneTextGroups, acceptsDraft:isSceneText,
      storageKey:'gallows-scene-drafts:' + location.pathname,
      activeLanguages:() => [copy.lang], getLabels:() => copy.editing,
      onReady() { for (const input of inputs.values()) input.readOnly = false; },
      onInput(lang, group, id) { updateField({lang, group, id}); },
      onSaved
    });
    if (!catalog || !catalog.has(scene)) {
      catalog = indexSceneTexts([...Object.values(lodgingStarts), [scene, null, flags]]);
    }
    // Older saved games can contain passages that no longer appear on a new playthrough.
    const sections = catalog.get(scene);
    for (const [path, entries] of histories) {
      for (const {action, line, source} of entries) {
        const [place, subject] = (typeof source === 'string' ? source : path).split('/');
        if (place !== scene || !sections.has(subject)) continue;
        const group = action ? 'actions' : 'lines', id = action || line;
        if (isSceneText(group, id)) sections.get(subject).add(group + '/' + id);
      }
    }
    panel.hidden = false;
    document.getElementById('save').textContent = labels.save;
    document.getElementById('save-help').textContent = labels.help;
    inputs.clear();
    fields.replaceChildren();
    for (const [section, entries] of sections) {
      const uniqueEntries = [...entries].filter(entry => !inputs.has(entry));
      if (!uniqueEntries.length) continue;
      const heading = editorElement('h3', section === 'scene' ? labels.scene : editor.textFor(copy.lang, 'subjects', section));
      heading.dataset.section = section;
      fields.append(heading);
      for (const entry of uniqueEntries) {
        const [group, id] = entry.split('/');
        const value = editor.textFor(copy.lang, group, id);
        let caption = labels[group];
        if (group === 'places') caption = id.endsWith('.title') ? labels.placeTitle : labels.description;
        if (group === 'lines' && lodgingDialogue[id]) caption = copy.speakers[lodgingDialogue[id][0]];
        const label = editorElement('label', caption);
        const input = editorElement('textarea');
        input.value = value;
        input.rows = value.length > 100 ? 3 : value.length > 50 ? 2 : 1;
        input.lang = copy.lang;
        input.readOnly = !editor.writable;
        input.dataset.text = entry;
        input.oninput = () => editor.edit(language.lang, group, id, input.value);
        label.append(input);
        fields.append(label);
        inputs.set(entry, input);
      }
    }
    updateField({lang:copy.lang, group:'places', id:scene + '.title'});
    editor.updateStatus();
  }
  return {show, updateField};
})();
