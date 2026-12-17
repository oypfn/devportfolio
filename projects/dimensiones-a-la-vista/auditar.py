"""Auditoría estática y local de las dimensiones de elementos img."""
import argparse
from collections import Counter
import json
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

DIMENSIONES = ("width", "height")


def dimension(attrs, nombre):
    valores = [valor for clave, valor in attrs if clave == nombre]
    if not valores:
        return "falta"
    if len(valores) != 1:
        return "duplicado"
    valor = valores[0] or ""
    if not re.fullmatch(r"[0-9]+", valor) or not valor.lstrip("0"):
        return "inválido"
    return "correcto"


class Imagenes(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.filas = []
        self.profundidad = Counter()

    def handle_starttag(self, tag, attrs):
        if tag in {"template", "noscript", "picture", "textarea", "title"}:
            self.profundidad[tag] += 1
        if tag != "img" or any(
            self.profundidad[tag] > 0 for tag in ("template", "noscript", "textarea", "title")
        ):
            return
        detalle = {nombre: dimension(attrs, nombre) for nombre in DIMENSIONES}
        mapa = dict(attrs)
        responsive = self.profundidad["picture"] > 0 or bool(mapa.get("srcset"))
        linea, columna = self.getpos()
        self.filas.append(dict(
            linea=linea,
            columna=columna + 1,
            dimensiones=detalle,
            estado="atributos correctos" if set(detalle.values()) == {"correcto"} else "revisar atributos",
            revisar_fuentes_responsivas=responsive,
        ))

    def handle_endtag(self, tag):
        if self.profundidad[tag]:
            self.profundidad[tag] -= 1

    def handle_startendtag(self, tag, attrs):
        if tag == "img":
            self.handle_starttag(tag, attrs)
        elif tag in {"template", "noscript", "picture", "textarea", "title"}:
            # La barra no autocierra estos elementos en sintaxis HTML.
            self.handle_starttag(tag, attrs)


def auditar(texto):
    lector = Imagenes()
    lector.feed(texto)
    lector.close()
    filas = lector.filas
    return dict(
        total=len(filas),
        revisar=sum(f["estado"] == "revisar atributos" for f in filas),
        fuentes_responsivas=sum(f["revisar_fuentes_responsivas"] for f in filas),
        imagenes=filas,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path, help="archivo HTML local en UTF-8")
    parser.add_argument("--json", action="store_true", help="salida estructurada")
    parser.add_argument("--estricto", action="store_true", help="devuelve 1 si hay atributos por revisar")
    args = parser.parse_args()
    try:
        reporte = auditar(args.html.read_text(encoding="utf-8-sig"))
    except (OSError, UnicodeError) as error:
        print(f"No se pudo leer el HTML: {error}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(reporte, ensure_ascii=False, indent=2))
    else:
        print(f'{reporte["total"]} imágenes · {reporte["revisar"]} por revisar · '
              f'{reporte["fuentes_responsivas"]} con fuentes responsivas')
        for fila in reporte["imagenes"]:
            detalle = ", ".join(f"{nombre}: {estado}" for nombre, estado in fila["dimensiones"].items())
            variantes = " · comprobar cada variante" if fila["revisar_fuentes_responsivas"] else ""
            print(f'L{fila["linea"]}:{fila["columna"]}  {detalle}{variantes}')
    return 1 if args.estricto and reporte["revisar"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
