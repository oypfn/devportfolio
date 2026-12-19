"""Revisión temporal local de pistas de subtítulos WebVTT."""
import argparse
from dataclasses import dataclass
import json
from pathlib import Path
import re
import sys

MARCA = r"(?:(?:[0-9]{2,9}):)?[0-9]{2}:[0-9]{2}\.[0-9]{3}"
TIEMPOS = re.compile(rf"({MARCA})[ \t]+-->[ \t]+({MARCA})(?:[ \t]+.*)?")
CABECERA = re.compile(r"WEBVTT(?:[ \t]+.*)?")
NOTA = re.compile(r"NOTE(?:[ \t]+.*)?")

@dataclass(frozen=True)
class Bloque:
    linea: int
    inicio_ms: int
    fin_ms: int

def a_ms(marca):
    partes = marca.split(":")
    segundos, milis = map(int, partes.pop().split("."))
    minutos = int(partes.pop())
    horas = int(partes.pop()) if partes else 0
    if minutos >= 60 or segundos >= 60:
        raise ValueError("minutos y segundos deben ser menores que 60")
    return ((horas * 60 + minutos) * 60 + segundos) * 1000 + milis

def incidencia(tipo, linea, detalle, **datos):
    return {"tipo": tipo, "linea": linea, "detalle": detalle, **datos}

def extraer(texto):
    lineas = texto.removeprefix("\ufeff").replace("\r\n", "\n").replace("\r", "\n").split("\n")
    if not CABECERA.fullmatch(lineas[0]) or "-->" in lineas[0]:
        raise ValueError("falta la cabecera WEBVTT (línea 1)")
    if len(lineas) > 1 and lineas[1].strip(" \t"):
        raise ValueError("deja una línea vacía tras la cabecera (línea 2)")
    bloques, incidencias = [], []
    i = 1
    while i < len(lineas):
        if not lineas[i].strip(" \t"):
            i += 1
            continue
        origen = i
        while i < len(lineas) and lineas[i].strip(" \t"):
            i += 1
        seccion = lineas[origen:i]
        primera = seccion[0]
        if NOTA.fullmatch(primera) or primera in {"STYLE", "REGION"}:
            continue
        offset = 0 if "-->" in primera else 1
        linea = origen + offset + 1
        m = TIEMPOS.fullmatch(seccion[offset]) if offset < len(seccion) else None
        if not m:
            incidencias.append(incidencia("formato", min(linea, i), "no se reconoce la línea de tiempos"))
            continue
        try:
            inicio, fin = map(a_ms, m.groups())
            if inicio >= fin:
                raise ValueError("el fin debe ser posterior al inicio")
        except ValueError as exc:
            incidencias.append(incidencia("formato", linea, str(exc)))
            continue
        if not seccion[offset+1:]:
            incidencias.append(incidencia("sin_texto", linea, "el bloque no contiene texto"))
            continue
        if any("-->" in contenido for contenido in seccion[offset+1:]):
            incidencias.append(incidencia("formato", linea, "posible separador vacío ausente entre bloques"))
            continue
        if bloques and inicio < bloques[-1].inicio_ms:
            incidencias.append(incidencia("orden", linea, "el inicio retrocede respecto al bloque anterior"))
        bloques.append(Bloque(linea, inicio, fin))
    return bloques, incidencias

def revisar(texto, duracion_ms):
    if not isinstance(duracion_ms, int) or isinstance(duracion_ms, bool) or duracion_ms <= 0:
        raise ValueError("la duración debe ser un número entero positivo de milisegundos")
    bloques, incidencias = extraer(texto)
    if not bloques:
        incidencias.append(incidencia("sin_bloques", 1, "no hay bloques de subtítulos utilizables"))
    activo = None
    cobertura = 0
    fin_tramo = 0
    for b in sorted(bloques, key=lambda x: (x.inicio_ms, x.linea)):
        if activo and b.inicio_ms < activo.fin_ms:
            ms = min(b.fin_ms, activo.fin_ms) - b.inicio_ms
            incidencias.append(incidencia("solapamiento", b.linea,
                f"{ms} ms compartidos con el bloque de la línea {activo.linea}",
                otra_linea=activo.linea, milisegundos=ms))
        if activo is None or b.fin_ms > activo.fin_ms:
            activo = b
        if b.fin_ms > duracion_ms:
            ms = b.fin_ms - max(b.inicio_ms, duracion_ms)
            incidencias.append(incidencia("fuera_de_video", b.linea,
                f"{ms} ms del bloque fuera del vídeo", milisegundos=ms))
        inicio, fin = max(b.inicio_ms, fin_tramo), min(b.fin_ms, duracion_ms)
        if fin > inicio:
            cobertura += fin - inicio
            fin_tramo = fin
    incidencias.sort(key=lambda i: (i["linea"], i["tipo"]))
    return {"duracion_ms": duracion_ms, "cobertura_ms": cobertura,
            "sin_subtitulos_ms": duracion_ms - cobertura,
            "bloques": [vars(b) for b in bloques], "incidencias": incidencias}

def informe(resultado):
    lineas = [f'{len(resultado["bloques"])} bloques · {len(resultado["incidencias"])} incidencias',
        f'Cobertura: {resultado["cobertura_ms"]} / {resultado["duracion_ms"]} ms',
        f'Sin subtítulos: {resultado["sin_subtitulos_ms"]} ms']
    lineas += [f'Línea {i["linea"]} [{i["tipo"]}]: {i["detalle"]}' for i in resultado["incidencias"]]
    return "\n".join(lineas)

def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("pista", type=Path, help="fichero .vtt local en UTF-8")
    p.add_argument("--duracion-ms", required=True, type=int, help="duración conocida del vídeo en milisegundos")
    p.add_argument("--json", action="store_true", help="emite el informe en JSON")
    args = p.parse_args(argv)
    try:
        resultado = revisar(args.pista.read_text(encoding="utf-8-sig"), args.duracion_ms)
    except (OSError, ValueError) as exc:
        print(f"No se pudo revisar: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(resultado, ensure_ascii=False, indent=2) if args.json else informe(resultado))
    return int(bool(resultado["incidencias"]))

if __name__ == "__main__":
    sys.exit(main())
