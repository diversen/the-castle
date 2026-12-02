import json
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory

from main import Conflict, save_dialogue


class DialogueSaveTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        (self.root / 'locales').mkdir()
        self.path = self.root / 'locales/en.js'
        self.source = (
            "// Source note\r\n  actions:{\r\n    ask:'Ask.', reply:'Reply.'\r\n  },\r\n"
            "  lines:{\r\n    ask:'A question.', reply:\"An answer.\"\r\n  }\r\n"
        ).encode()
        self.path.write_bytes(self.source)

    def save(self, key, base, value):
        save_dialogue(self.root, dict(lang='en', group='lines', id=key, base=base, value=value))

    def test_round_trip_and_stale_draft(self):
        text = '“Hvad?”\nEt æble og en "pære".'
        self.save('ask', 'A question.', text)
        self.save('ask', 'A question.', text)
        with self.assertRaises(Conflict):
            self.save('ask', 'A question.', 'Stale draft')
        literal = json.dumps(text, ensure_ascii=False).encode()
        self.assertEqual(self.path.read_bytes(), self.source.replace(b"'A question.'", literal))
        self.save('ask', text, 'Done.')

    def test_concurrent_entries(self):
        with ThreadPoolExecutor(max_workers=2) as pool:
            a = pool.submit(self.save, 'ask', 'A question.', 'One')
            b = pool.submit(self.save, 'reply', 'An answer.', 'Two')
            a.result()
            b.result()
        self.assertEqual(self.path.read_bytes(), self.source.replace(b"'A question.'", b'"One"')
                         .replace(b'"An answer."', b'"Two"'))

    def test_scene_fields_only_replace_the_selected_literal_and_language(self):
        source = (
            "  places:{\n    walk:['Road', 'Snow'], yard:[\"Yard\", \"Snow\"]\n  },\n"
            "  winterTitle:'Winter',\n  subjects:{road:'Road'},\n"
            "  condition:{hungry:'Hungry'},\n  items:{bell:'Whistle'}\n"
        )
        self.path.write_text(source)
        danish = self.root / 'locales/da.js'
        danish.write_text(source)
        expected = source
        for group, key, base in [('places', 'walk.description', 'Snow'), ('places', 'yard.title', 'Yard'),
                                 ('opening', 'winterTitle', 'Winter'), ('subjects', 'road', 'Road'),
                                 ('condition', 'hungry', 'Hungry'), ('items', 'bell', 'Whistle')]:
            edit = dict(lang='da', group=group, id=key, base=base, value='Ny ' + key)
            save_dialogue(self.root, edit)
            with self.assertRaises(Conflict):
                save_dialogue(self.root, edit | {'value': 'Ældre kladde'})
            literal = json.dumps(edit['value'])
            if group == 'subjects':
                expected = expected.replace("road:'Road'", 'road:' + literal)
            else:
                token = json.dumps(base) if key == 'yard.title' else repr(base)
                expected = expected.replace(token, literal, 1)
            self.assertEqual(danish.read_text(), expected)
        self.assertEqual(self.path.read_text(), source)

    def test_invalid_edits_leave_source_intact(self):
        for changes in ({'value': ' '}, {'id': 'missing'}, {'lang': 'other'}, {'group': 'places'}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                save_dialogue(self.root, dict(lang='en', group='lines', id='ask',
                                              base='A question.', value='Edit') | changes)
        self.assertEqual(self.path.read_bytes(), self.source)
