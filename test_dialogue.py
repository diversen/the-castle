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

    def test_invalid_edits_leave_source_intact(self):
        for changes in ({'value': ' '}, {'id': 'missing'}, {'lang': 'other'}, {'group': 'places'}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                save_dialogue(self.root, dict(lang='en', group='lines', id='ask',
                                              base='A question.', value='Edit') | changes)
        self.assertEqual(self.path.read_bytes(), self.source)
