"""Servidor local de Recepción Delta. Solo escucha en loopback."""
import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from reconcile import DEMO, compare_payload

STATIC = Path(__file__).with_name("static")
ASSETS = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/app.js": ("app.js", "text/javascript; charset=utf-8"),
    "/style.css": ("style.css", "text/css; charset=utf-8"),
}
MAX_BODY = 386_000


class Handler(BaseHTTPRequestHandler):
    def send_data(self, code, content, media):
        self.send_response(code)
        self.send_header("Content-Type", media)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(content)

    def send_json(self, code, payload):
        self.send_data(code, json.dumps(payload, ensure_ascii=False).encode(), "application/json; charset=utf-8")

    def do_GET(self):
        if self.path == "/api/demo":
            self.send_json(200, DEMO)
        elif self.path in ASSETS:
            file, media = ASSETS[self.path]
            self.send_data(200, (STATIC / file).read_bytes(), media)
        else:
            self.send_json(404, {"errores": {"solicitud": "Ruta no disponible."}})

    do_HEAD = do_GET

    def do_POST(self):
        if self.path != "/api/compare":
            self.send_json(404, {"errores": {"solicitud": "Ruta no disponible."}})
            return
        if self.headers.get_content_type() != "application/json":
            self.send_json(415, {"errores": {"solicitud": "Se esperaba application/json."}})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if not 0 < length <= MAX_BODY:
            self.send_json(413 if length > MAX_BODY else 400, {"errores": {"solicitud": "La solicitud está vacía o es demasiado grande."}})
            return
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except (ValueError, RecursionError):
            self.send_json(400, {"errores": {"solicitud": "La solicitud no contiene JSON válido."}})
            return
        result, errors = compare_payload(payload)
        if errors:
            self.send_json(422, {"errores": errors})
            return
        self.send_json(200, result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4175)
    options = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", options.port), Handler) as server:
        print(f"Recepción Delta: http://127.0.0.1:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
