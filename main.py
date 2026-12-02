"""Serve Gallows Hill and save dialogue edits to the local language files."""

import argparse
import json
import re
import socket
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import NamedTemporaryFile
from threading import Lock

ROOT = Path(__file__).resolve().parent
WRITE_LOCK = Lock()
LITERAL = r""""(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'"""
ENTRY = re.compile(rf"(?P<id>\w+)\s*:\s*(?P<text>{LITERAL})")
PLACE = re.compile(rf"(?P<id>\w+)\s*:\s*\[\s*(?P<title>{LITERAL})\s*,\s*(?P<description>{LITERAL})\s*\]")
TRIVIA = re.compile(r"(?:[\s,]+|//[^\n]*|/\*[\s\S]*?\*/)*")
ASSET = re.compile(r"/(?:[\w-]+\.(?:html|css|js|svg)|locales/(?:en|da)\.js|fonts/typefaces\.css|audio/[\w-]+\.(?:ogg|mp3|wav))")


class Conflict(Exception):
    pass


def find_text(source, group, key):
    field = 'text'
    if group == 'opening' and key == 'winterTitle':
        match = re.search(rf'^  winterTitle:\s*(?P<text>{LITERAL})', source, re.M)
        if match:
            return match, field
    pattern = ENTRY
    if group == 'places':
        key, _, field = key.partition('.')
        if field not in ('title', 'description'):
            raise ValueError('Ukendt scenetekst.')
        pattern = PLACE
    block = re.search(rf'^  {group}:\s*\{{', source, re.M)
    if not block:
        raise ValueError('Tekstgruppen blev ikke fundet.')
    pos = block.end()
    while match := pattern.match(source, TRIVIA.match(source, pos).end()):
        pos = match.end()
        if match['id'] == key:
            return match, field
    raise ValueError('Teksten blev ikke fundet i sprogfilen.')


def replace_text(source, group, key, base, value):
    match, field = find_text(source, group, key)
    literal = match[field]
    current = (json.loads(literal) if literal.startswith('"')
               else re.sub(r"\\(['\\])", r"\1", literal[1:-1]))
    if current == value:
        return source
    if current != base:
        raise Conflict(current)
    start, end = match.span(field)
    return source[:start] + json.dumps(value, ensure_ascii=False) + source[end:]


def save_dialogue(directory, edit):
    fields = ('lang', 'group', 'id', 'base', 'value')
    if not isinstance(edit, dict) or not all(isinstance(edit.get(k), str) for k in fields):
        raise ValueError('Ugyldig tekstændring.')
    lang, group, key, base, value = (edit[k] for k in fields)
    groups = ('lines', 'actions', 'places', 'opening', 'subjects', 'items', 'condition')
    if lang not in ('en', 'da') or group not in groups or not value.strip():
        raise ValueError('Vælg en scenetekst, og udfyld teksten.')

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
        names = ('localhost', '127.0.0.1', '[::1]')
        allowed = {f'{name}:{port}' for name in names}
        if port == 80:
            allowed.update(names)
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
            return self.json_reply(400, error='Vælg en eksisterende scenetekst, og udfyld teksten.')
        except OSError:
            return self.json_reply(500, error='Serveren kunne ikke skrive til sprogfilen.')
        self.json_reply(200, saved=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--bind', choices=['127.0.0.1', '::1'], default='127.0.0.1')
    args = parser.parse_args()
    class LocalServer(ThreadingHTTPServer):
        address_family = socket.AF_INET6 if args.bind == '::1' else socket.AF_INET

    with LocalServer((args.bind, args.port), partial(EditorHandler, directory=ROOT)) as server:
        host = '[::1]' if args.bind == '::1' else 'localhost'
        print(f'Gallows Hill: http://{host}:{server.server_port}/', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
