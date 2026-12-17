"""Informe local, sin OCR, sobre lo que pypdf extrae de cada página."""
import argparse
import json
import sys
from pathlib import Path

from pypdf import PdfReader
from pypdf.errors import PyPdfError

TEXT = "texto_extraible"
NO_TEXT = "sin_texto_extraible"
ERROR = "error_de_extraccion"


def estado(texto):
    return TEXT if any(c.isprintable() and not c.isspace() and c != "\ufffd"
                       for c in (texto or "")) else NO_TEXT


def informe(reader):
    datos = []
    for numero, pagina in enumerate(reader.pages, start=1):
        try:
            status = estado(pagina.extract_text())
        except (PyPdfError, ValueError):
            status = ERROR
        datos.append({"pagina": numero, "estado": status})
    return {"paginas": len(datos),
            "con_texto": sum(p["estado"] == TEXT for p in datos),
            "sin_texto": sum(p["estado"] == NO_TEXT for p in datos),
            "con_error": sum(p["estado"] == ERROR for p in datos),
            "detalle": datos}


def main(argv=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("pdf", type=Path, help="PDF local de confianza")
    args = cli.parse_args(argv)
    try:
        # Keep the file open for lazy object reads, then discard extracted text.
        with args.pdf.open("rb") as archivo:
            reader = PdfReader(archivo, strict=True)
            if reader.is_encrypted:
                cli.exit(2, "Error: no se admiten PDF cifrados.\n")
            result = informe(reader)
    except (OSError, PyPdfError, ValueError):
        cli.exit(2, "Error: no se pudo abrir o interpretar el PDF.\n")
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 3 if result["con_error"] else 0


if __name__ == "__main__":
    sys.exit(main())
