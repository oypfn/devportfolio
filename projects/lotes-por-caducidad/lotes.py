"""Compara dos planes de preparación, sin modificar las existencias."""
import argparse
from dataclasses import dataclass
from datetime import date
import json
from pathlib import Path
import re
import sys


@dataclass(frozen=True)
class Lote:
    id: str
    referencia: str
    entrada: date
    caducidad: date
    unidades: int
    estado: str


def requerido(obj, campo, contexto):
    if not isinstance(obj, dict) or campo not in obj:
        raise ValueError(f"{contexto}: falta {campo}")
    return obj[campo]


def identificador(valor, campo):
    if not isinstance(valor, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,63}", valor):
        raise ValueError(f"{campo}: se espera un identificador (letras, números, punto, guion o barra baja)")
    return valor


def entero(valor, minimo, campo):
    if type(valor) is not int or valor < minimo:
        raise ValueError(f"{campo}: se espera un entero ≥ {minimo}")
    return valor


def fecha(valor, campo):
    if isinstance(valor, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", valor):
        try:
            return date.fromisoformat(valor)
        except ValueError:
            pass
    raise ValueError(f"{campo}: se espera una fecha válida AAAA-MM-DD")


def leer_lotes(filas):
    if not isinstance(filas, list):
        raise ValueError("lotes: se espera una lista")
    vistos = set()
    resultado = []
    for i, fila in enumerate(filas, 1):
        ctx = f"lotes[{i}]"
        obtener = lambda campo: requerido(fila, campo, ctx)
        id_lote = identificador(obtener("id"), f"{ctx}.id")
        if id_lote in vistos:
            raise ValueError(f"{ctx}.id: lote duplicado {id_lote}")
        estado = obtener("estado")
        if estado not in ("disponible", "cuarentena"):
            raise ValueError(f"{ctx}.estado: debe ser disponible o cuarentena")
        resultado.append(Lote(
            id_lote, identificador(obtener("referencia"), f"{ctx}.referencia"),
            fecha(obtener("entrada"), f"{ctx}.entrada"),
            fecha(obtener("caducidad"), f"{ctx}.caducidad"),
            entero(obtener("unidades"), 0, f"{ctx}.unidades"), estado,
        ))
        vistos.add(id_lote)
    return resultado


def causas(lote, salida, minimo):
    motivos = []
    dias = (lote.caducidad - salida).days
    if lote.estado == "cuarentena":
        motivos.append("cuarentena")
    if lote.entrada > salida:
        motivos.append("entrada futura")
    if dias <= 0:
        motivos.append("caduca el día de salida o antes")
    elif dias < minimo:
        motivos.append("margen insuficiente")
    if lote.unidades == 0:
        motivos.append("sin existencias")
    return motivos


def plan(ordenados, unidades):
    selecciones = []
    restante = []
    por_asignar = unidades
    for lote in ordenados:
        tomadas = min(lote.unidades, por_asignar)
        if tomadas:
            selecciones.append({"lote": lote.id, "unidades": tomadas, "caducidad": lote.caducidad.isoformat()})
            por_asignar -= tomadas
        if lote.unidades > tomadas:
            restante.append({"lote": lote.id, "unidades": lote.unidades - tomadas, "caducidad": lote.caducidad.isoformat()})
    assert por_asignar == 0
    restante.sort(key=lambda fila: (fila["caducidad"], fila["lote"]))
    return {"selecciones": selecciones, "restante_elegible": restante}


def analizar(datos):
    pedido = requerido(datos, "pedido", "raíz")
    referencia = identificador(requerido(pedido, "referencia", "pedido"), "pedido.referencia")
    salida = fecha(requerido(pedido, "salida", "pedido"), "pedido.salida")
    unidades = entero(requerido(pedido, "unidades", "pedido"), 1, "pedido.unidades")
    minimo = entero(requerido(pedido, "dias_minimos", "pedido"), 0, "pedido.dias_minimos")
    lotes = leer_lotes(requerido(datos, "lotes", "raíz"))
    elegibles, excluidos = [], []
    for lote in sorted(lotes, key=lambda l: l.id):
        if lote.referencia != referencia:
            continue
        motivos = causas(lote, salida, minimo)
        if motivos:
            excluidos.append({"lote": lote.id, "motivos": motivos})
        else:
            elegibles.append(lote)
    disponibles = sum(lote.unidades for lote in elegibles)
    informe = {
        "referencia": referencia, "salida": salida.isoformat(), "dias_minimos": minimo,
        "unidades_pedidas": unidades, "unidades_elegibles": disponibles,
        "faltan": max(0, unidades - disponibles), "excluidos": excluidos, "planes": {},
    }
    if disponibles >= unidades:
        informe["planes"] = {
            "FIFO": plan(sorted(elegibles, key=lambda l: (l.entrada, l.id)), unidades),
            "FEFO": plan(sorted(elegibles, key=lambda l: (l.caducidad, l.entrada, l.id)), unidades),
        }
    return informe


def texto(informe):
    filas = [
        f"{informe['referencia']} · salida {informe['salida']} · margen {informe['dias_minimos']} días",
        f"Pedido: {informe['unidades_pedidas']} u. / elegibles: {informe['unidades_elegibles']} u.",
    ]
    for entrada in informe["excluidos"]:
        filas.append(f"Excluido {entrada['lote']}: {', '.join(entrada['motivos'])}")
    if informe["faltan"]:
        filas.append(f"Faltan {informe['faltan']} u.; no se genera un plan parcial.")
    for modo, plan_modo in informe["planes"].items():
        filas.append(f"{modo}: " + " + ".join(f"{s['lote']} × {s['unidades']}" for s in plan_modo["selecciones"]))
        sobrantes = plan_modo["restante_elegible"]
        if sobrantes:
            s = sobrantes[0]
            filas.append(f"  Próxima caducidad del resto elegible: {s['caducidad']} ({s['lote']} × {s['unidades']})")
        else:
            filas.append("  Sin unidades elegibles restantes.")
    return "\n".join(filas)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("archivo", type=Path, help="pedido y lotes en JSON UTF-8")
    cli.add_argument("--json", action="store_true", help="mostrar un informe JSON en lugar de texto")
    args = cli.parse_args()
    try:
        informe = analizar(json.loads(args.archivo.read_text(encoding="utf-8")))
    except (OSError, ValueError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(informe, ensure_ascii=False, indent=2) if args.json else texto(informe))
    return 1 if informe["faltan"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
