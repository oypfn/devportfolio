import json
import sqlite3
import sys
from datetime import date
from pathlib import Path

ESQUEMA = """
CREATE TABLE tarifas (desde TEXT PRIMARY KEY, hasta TEXT, centimos INTEGER NOT NULL);
CREATE TABLE pedidos (id TEXT PRIMARY KEY, dia TEXT NOT NULL);
"""
CONSULTA = """
SELECT p.id, p.dia, CASE COUNT(t.desde)
    WHEN 0 THEN 'Sin tarifa'
    WHEN 1 THEN 'Una tarifa'
    ELSE 'Tarifas solapadas'
  END AS resultado,
  CASE WHEN COUNT(t.desde) = 1 THEN MAX(t.centimos) END AS centimos
FROM pedidos AS p LEFT JOIN tarifas AS t
  ON t.desde <= p.dia AND (p.dia < t.hasta OR t.hasta IS NULL)
GROUP BY p.id, p.dia ORDER BY p.dia, p.id
"""

def dia(valor):
    if not isinstance(valor, str) or date.fromisoformat(valor).isoformat() != valor:
        raise ValueError("Fecha no válida; usa AAAA-MM-DD")
    return valor

def auditar(datos):
    tarifas, pedidos = [], []
    for t in datos["tarifas"]:
        inicio, final, importe = dia(t["desde"]), t["hasta"], t["centimos"]
        if final is not None and dia(final) <= inicio:
            raise ValueError("Fin anterior o igual al inicio")
        if type(importe) is not int or not 0 <= importe <= 10**12:
            raise ValueError("Importe en céntimos fuera de rango")
        tarifas.append((inicio, final, importe))
    for p in datos["pedidos"]:
        if not isinstance(p["id"], str) or not p["id"].strip():
            raise ValueError("Identificador de pedido vacío o no válido")
        pedidos.append((p["id"], dia(p["dia"])))
    with sqlite3.connect(":memory:") as db:
        db.row_factory = sqlite3.Row
        db.executescript(ESQUEMA)
        db.executemany("INSERT INTO tarifas VALUES (?, ?, ?)", tarifas)
        db.executemany("INSERT INTO pedidos VALUES (?, ?)", pedidos)
        return [dict(f) for f in db.execute(CONSULTA)]

def main():
    if len(sys.argv) != 2:
        print("Uso: python3 historico.py demo.json", file=sys.stderr)
        return 2
    try:
        filas = auditar(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")))
    except (OSError, ValueError, TypeError, KeyError, sqlite3.Error) as e:
        print(f"No se pudo auditar: {e}", file=sys.stderr)
        return 1
    print(json.dumps(filas, ensure_ascii=False, indent=2))
    return 0

if __name__ == "__main__":
    sys.exit(main())
