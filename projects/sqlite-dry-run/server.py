"""Local read-only HTTP demonstration: every request gets a fresh synthetic SQLite database."""
import json
from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs,urlsplit
from migration import create_demo, migrate

class Handler(SimpleHTTPRequestHandler):
    def demo(self):
        mode=parse_qs(urlsplit(self.path).query).get('sample',['clean'])
        if mode not in (['clean'],['conflict']):
            self.send_error(400,'Unknown scenario')
            return
        with closing(create_demo(mode==['conflict'])) as db:
            report=migrate(db)
        body=json.dumps(report,ensure_ascii=False).encode()
        self.send_response(200)
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers();self.wfile.write(body)
    def do_GET(self):
        if urlsplit(self.path).path=='/api/demo':
            return self.demo()
        return super().do_GET()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',8000), partial(Handler, directory=Path(__file__).resolve().parent)) as server:
        print('http://127.0.0.1:8000',flush=True)
        server.serve_forever()
