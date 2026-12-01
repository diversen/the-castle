"""Serve Gallows Hill and save dialogue edits to the local language files."""

import argparse
import json
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import NamedTemporaryFile
from threading import Lock

ROOT = Path(__file__).resolve().parent
WRITE_LOCK = Lock()
ENTRY = re.compile(r"""(?P<id>\w+)\s*:\s*(?P<text>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')""")
TRIVIA = re.compile(r"(?:[\s,]+|//[^\n]*|/\*[\s\S]*?\*/)*")
ASSET = re.compile(r"/(?:[\w-]+\.(?:html|css|js|svg)|locales/(?:en|da)\.js|fonts/typefaces\.css|audio/[\w-]+\.(?:ogg|mp3|wav))")


class Conflict(Exception):
    pass


def replace_text(source, group, key, base, value):
    block = re.search(rf'^  {group}:\s*\{{', source, re.M)
    if not block:
        raise ValueError('Tekstgruppen blev ikke fundet.')
    pos = block.end()
    while match := ENTRY.match(source, TRIVIA.match(source, pos).end()):
        pos = match.end()
        if match['id'] != key:
            continue
        literal = match['text']
        current = (json.loads(literal) if literal.startswith('"')
                   else re.sub(r"\\(['\\])", r"\1", literal[1:-1]))
        if current == value:
            return source
        if current != base:
            raise Conflict(current)
        return source[:match.start('text')] + json.dumps(value, ensure_ascii=False) + source[pos:]
    raise ValueError('Teksten blev ikke fundet i sprogfilen.')


def save_dialogue(directory, edit):
    fields = ('lang', 'group', 'id', 'base', 'value')
    if not isinstance(edit, dict) or not all(isinstance(edit.get(k), str) for k in fields):
        raise ValueError('Ugyldig tekstændring.')
    lang, group, key, base, value = (edit[k] for k in fields)
    if lang not in ('en', 'da') or group not in ('lines', 'actions') or not value.strip():
        raise ValueError('Vælg en replik eller et valg, og udfyld teksten.')

    path = directory / 'locales' / f'{lang}.js'
    with WRITE_LOCK:
        source = path.read_bytes().decode('utf-8')
        changed = replace_text(source, group, key, base, value)
        if changed == source:
            return
        temp = NamedTemporaryFile(dir=path.parent, delete=False)
        tmp = Path(temp.name)
        try:
            with temp:
                temp.write(changed.encode('utf-8'))
            tmp.chmod(path.stat().st_mode)
            tmp.replace(path)
        finally:
            tmp.unlink(missing_ok=True)


class EditorHandler(SimpleHTTPRequestHandler):
    def json_reply(self, status, **body):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def send_head(self):
        path = self.path.partition('?')[0]
        if path != '/' and not ASSET.fullmatch(path):
            self.send_error(404)
            return
        return super().send_head()

    def do_GET(self):
        if self.path == '/api/dialogue':
            self.json_reply(200, autosave=True)
        else:
            super().do_GET()

    def do_POST(self):
        if self.path != '/api/dialogue':
            return self.json_reply(404)
        port = self.server.server_port
        host = self.headers.get('Host')
        allowed = {f'{name}:{port}' for name in ('localhost', '127.0.0.1')}
        if port == 80:
            allowed.update(('localhost', '127.0.0.1'))
        if host not in allowed or self.headers.get('Origin') != f'http://{host}':
            return self.json_reply(403, error='Åbn editoren på den lokale server.')
        if self.headers.get_content_type() != 'application/json':
            return self.json_reply(415, error='Send rettelsen som JSON.')
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 1024 * 1024:
                return self.json_reply(413, error='Tekstændringen har en ugyldig størrelse.')
            save_dialogue(Path(self.directory), json.loads(self.rfile.read(length)))
        except Conflict as error:
            return self.json_reply(409, current=error.args[0])
        except (ValueError, RecursionError):
            return self.json_reply(400, error='Rettelsen skal være en eksisterende replik eller et valg med tekst.')
        except OSError:
            return self.json_reply(500, error='Serveren kunne ikke skrive til sprogfilen.')
        self.json_reply(200, saved=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8000)
    args = parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1', args.port), partial(EditorHandler, directory=ROOT)) as server:
        print(f'Dialogeditor: http://localhost:{server.server_port}/editor.html', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
