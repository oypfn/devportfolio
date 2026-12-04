"""Normalización y reconciliación de inventario, sin persistencia."""
import csv
import io
import json
import re
from xml.etree import ElementTree as ET

MAX_CHARS = 32_000
MAX_ROWS = 500
MAX_QUANTITY = 999_999
SKU_PATTERN = re.compile(r"[A-Z0-9][A-Z0-9_-]{0,31}")
STATUSES = ("cambio", "falta", "nuevo", "igual")


class InputError(ValueError):
    """Diagnóstico seguro que puede mostrarse junto a la entrada."""


def _unique_pairs(pairs):
    built = {}
    for key, value in pairs:
        if key in built:
            raise InputError("Hay un campo repetido en un objeto JSON.")
        built[key] = value
    return built


def _json_rows(text):
    rows = json.loads(text, object_pairs_hook=_unique_pairs)
    if not isinstance(rows, list):
        raise InputError("El JSON debe ser una lista de objetos.")
    for number, item in enumerate(rows, 1):
        if not isinstance(item, dict) or set(item) != {"sku", "qty"}:
            raise InputError(f"Registro {number}: se esperan solo sku y qty.")
        yield number, item["sku"], item["qty"]


def _csv_rows(text):
    rows = csv.reader(io.StringIO(text, newline=""), strict=True)
    if next(rows, []) != ["sku", "qty"]:
        raise InputError("La cabecera CSV debe ser sku,qty.")
    for item in rows:
        number = rows.line_num
        if not item:
            continue
        if len(item) != 2:
            raise InputError(f"Línea {number}: se esperan dos columnas.")
        yield number, item[0], item[1]


def _xml_rows(text):
    if "<!" in text:
        raise InputError("El XML no admite declaraciones DTD, comentarios ni CDATA.")
    root = ET.fromstring(text)
    if root.tag != "snapshot" or root.attrib or (root.text or "").strip():
        raise InputError("La raíz XML debe ser <snapshot>.")
    for number, item in enumerate(root, 1):
        if (
            item.tag != "item"
            or set(item.attrib) != {"sku", "qty"}
            or len(item)
            or (item.text or "").strip()
            or (item.tail or "").strip()
        ):
            raise InputError(f"Registro {number}: se espera <item sku='…' qty='…' />.")
        yield number, item.attrib["sku"], item.attrib["qty"]


def normalize(format_name, text):
    parsers = {"csv": _csv_rows, "json": _json_rows, "xml": _xml_rows}
    kind = format_name if isinstance(format_name, str) else ""
    if kind not in parsers:
        raise InputError("Selecciona CSV, JSON o XML.")
    if not isinstance(text, str) or not text.strip():
        raise InputError("Pega un documento con el formato seleccionado.")
    if len(text) > MAX_CHARS:
        raise InputError("El documento supera el límite de 32 000 caracteres.")
    source = text.removeprefix("\ufeff")
    by_sku = {}
    try:
        for index, (number, sku, quantity) in enumerate(parsers[kind](source), 1):
            if index > MAX_ROWS:
                raise InputError("El documento supera el límite de 500 referencias.")
            trimmed_sku = sku.strip() if isinstance(sku, str) else ""
            normalized = trimmed_sku.upper() if trimmed_sku.isascii() else ""
            location = "Línea" if kind == "csv" else "Registro"
            if not SKU_PATTERN.fullmatch(normalized):
                raise InputError(f"{location} {number}: SKU no válido.")
            if normalized in by_sku:
                raise InputError(f"{location} {number}: SKU duplicado ({normalized}).")
            if kind != "json" and isinstance(quantity, str):
                trimmed = quantity.strip()
                if re.fullmatch(r"[0-9]{1,6}", trimmed):
                    quantity = int(trimmed)
            if type(quantity) is not int or not 0 <= quantity <= MAX_QUANTITY:
                raise InputError(f"{location} {number}: qty debe ser un entero de 0 a 999 999.")
            by_sku[normalized] = quantity
    except json.JSONDecodeError as error:
        raise InputError(f"JSON no válido (línea {error.lineno}, columna {error.colno}).") from None
    except csv.Error:
        raise InputError("CSV no válido; revisa delimitadores y comillas.") from None
    except ET.ParseError as error:
        line, column = error.position
        raise InputError(f"XML no válido (línea {line}, columna {column + 1}).") from None
    except (RecursionError, ValueError) as error:
        if isinstance(error, InputError):
            raise
        raise InputError("El documento contiene un número o una estructura no válidos.") from None
    return by_sku


def compare(expected, received):
    counts = dict.fromkeys(STATUSES, 0)
    rows = []
    for sku in expected.keys() | received.keys():
        before, after = expected.get(sku), received.get(sku)
        if before is None:
            status = "nuevo"
        elif after is None:
            status = "falta"
        elif before != after:
            status = "cambio"
        else:
            status = "igual"
        counts[status] += 1
        rows.append({
            "sku": sku,
            "esperada": before,
            "recibida": after,
            "delta": None if before is None or after is None else after - before,
            "estado": status,
        })
    rows.sort(key=lambda row: (STATUSES.index(row["estado"]), row["sku"]))
    return {"resumen": counts, "filas": rows}


DEMO = {
    "esperado": {"format": "json", "text": '[\n  {"sku": "BOX-01", "qty": 12},\n  {"sku": "TAPE-02", "qty": 6},\n  {"sku": "LABEL-03", "qty": 20}\n]'},
    "recibido": {"format": "csv", "text": "sku,qty\nBOX-01,10\nTAPE-02,6\nWRAP-04,5"},
}


def compare_payload(payload):
    if not isinstance(payload, dict) or set(payload) != {"esperado", "recibido"}:
        return None, {"solicitud": "Se esperan los documentos esperado y recibido."}
    normalized, errors = {}, {}
    for side in ("esperado", "recibido"):
        data = payload[side]
        if not isinstance(data, dict) or set(data) != {"format", "text"}:
            errors[side] = "Falta el formato o el documento."
            continue
        try:
            normalized[side] = normalize(data["format"], data["text"])
        except InputError as error:
            errors[side] = str(error)
    if errors:
        return None, errors
    return compare(normalized["esperado"], normalized["recibido"]), None
