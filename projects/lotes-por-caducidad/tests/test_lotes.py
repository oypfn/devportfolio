import json
from pathlib import Path
import random
import subprocess
import sys
import tempfile
import unittest

from lotes import analizar

DIR = Path(__file__).resolve().parents[1]


def datos():
    return json.loads((DIR / "ejemplo.json").read_text(encoding="utf-8"))


def cli(*args):
    return subprocess.run([sys.executable, str(DIR / "lotes.py"), *map(str, args)],
                          text=True, capture_output=True, cwd=DIR)


class TestLotes(unittest.TestCase):
    def test_demo_cli(self):
        r = cli("ejemplo.json")
        self.assertEqual(r.returncode, 0)
        self.assertEqual(r.stderr, "")
        for marca in ("FIFO: A17 × 6 + B29 × 1", "FEFO: B29 × 4 + C31 × 3",
                      "2026-12-14 (B29 × 3)", "2026-12-26 (A17 × 6)"):
            self.assertIn(marca, r.stdout)

    def test_cli_json(self):
        r = cli("ejemplo.json", "--json")
        self.assertEqual(r.returncode, 0)
        self.assertEqual(json.loads(r.stdout), analizar(datos()))

    def test_margen_inclusivo(self):
        informe = analizar(datos())
        self.assertIn("B29", [x["lote"] for x in informe["planes"]["FEFO"]["selecciones"]])
        self.assertEqual(informe["excluidos"], [
            {"lote": "D40", "motivos": ["margen insuficiente"]},
            {"lote": "E42", "motivos": ["cuarentena"]},
        ])

    def test_caduca_en_salida_con_margen_cero(self):
        d = datos()
        d["pedido"]["dias_minimos"] = 0
        d["lotes"][3]["caducidad"] = d["pedido"]["salida"]
        self.assertEqual(analizar(d)["excluidos"][0]["motivos"], ["caduca el día de salida o antes"])

    def test_exclusiones_acumuladas(self):
        d = datos()
        d["lotes"][4].update(entrada="2026-12-12", caducidad="2026-12-10", unidades=0)
        self.assertEqual(analizar(d)["excluidos"][1]["motivos"],
                         ["cuarentena", "entrada futura", "caduca el día de salida o antes", "sin existencias"])

    def test_no_mezcla_referencias(self):
        d = datos()
        d["lotes"].append(dict(d["lotes"][0], id="OTRO", referencia="AGUA-02", unidades=900))
        self.assertEqual(analizar(d), analizar(datos()))

    def test_desempate_fefo_y_fifo_estable_al_reordenar(self):
        d = datos()
        for lote in d["lotes"][:3]:
            lote.update(caducidad="2026-12-20", entrada="2026-12-05")
        esperado = analizar(d)
        d["lotes"].reverse()
        self.assertEqual(analizar(d), esperado)
        self.assertEqual(esperado["planes"]["FEFO"]["selecciones"][0]["lote"], "A17")
        self.assertEqual(esperado["planes"]["FIFO"]["selecciones"][0]["lote"], "A17")

    def test_fefo_desempata_por_entrada_antes_del_id(self):
        d = datos()
        d["lotes"][1]["caducidad"] = d["lotes"][0]["caducidad"]
        d["lotes"][2]["caducidad"] = d["lotes"][0]["caducidad"]
        d["lotes"][1]["entrada"] = "2026-12-01"
        self.assertEqual(analizar(d)["planes"]["FEFO"]["selecciones"][0]["lote"], "B29")

    def test_faltante_sin_plan_parcial(self):
        d = datos()
        d["pedido"]["unidades"] = 14
        with tempfile.TemporaryDirectory() as tmp:
            archivo = Path(tmp) / "faltante.json"
            archivo.write_text(json.dumps(d), encoding="utf-8")
            r = cli(archivo)
        self.assertEqual(r.returncode, 1)
        self.assertIn("Faltan 1 u.; no se genera un plan parcial.", r.stdout)
        self.assertEqual(analizar(d)["planes"], {})

    def test_stock_exacto(self):
        d = datos()
        d["pedido"]["unidades"] = 13
        for plan in analizar(d)["planes"].values():
            self.assertEqual(plan["restante_elegible"], [])
            self.assertEqual(sum(x["unidades"] for x in plan["selecciones"]), 13)

    def test_id_duplicado(self):
        d = datos()
        d["lotes"].append(dict(d["lotes"][0]))
        with self.assertRaisesRegex(ValueError, "lote duplicado"):
            analizar(d)

    def test_valores_invalidos_sin_conversion(self):
        for campo, valor in (("unidades", True), ("unidades", 1.5), ("unidades", 0),
                             ("dias_minimos", -1), ("salida", "2026-02-30"),
                             ("salida", "20261211"), ("referencia", " SKU ")):
            with self.subTest(campo=campo, valor=valor):
                d = datos()
                d["pedido"][campo] = valor
                with self.assertRaisesRegex(ValueError, f"pedido.{campo}"):
                    analizar(d)

    def test_cli_error_no_escribe_plan(self):
        with tempfile.TemporaryDirectory() as tmp:
            archivo = Path(tmp) / "invalido.json"
            archivo.write_text('{"pedido":', encoding="utf-8")
            r = cli(archivo)
        self.assertEqual(r.returncode, 2)
        self.assertEqual(r.stdout, "")
        self.assertIn("Error:", r.stderr)
        self.assertNotIn("Traceback", r.stderr)

    def test_conservacion_y_orden_fefo_en_100_casos(self):
        rng = random.Random(240)
        for _ in range(100):
            d = datos()
            d["lotes"] = d["lotes"][:3]
            for lote in d["lotes"]:
                lote["unidades"] = rng.randint(1, 30)
            originales = {lote["id"]: lote["unidades"] for lote in d["lotes"]}
            cantidad = rng.randint(1, sum(originales.values()))
            d["pedido"]["unidades"] = cantidad
            informe = analizar(d)
            for plan in informe["planes"].values():
                self.assertEqual(sum(f["unidades"] for f in plan["selecciones"]), cantidad)
                for id_lote, n in originales.items():
                    self.assertEqual(sum(f["unidades"] for f in plan["selecciones"] + plan["restante_elegible"]
                                         if f["lote"] == id_lote), n)
            plan_fefo = informe["planes"]["FEFO"]
            if plan_fefo["restante_elegible"]:
                self.assertLessEqual(plan_fefo["selecciones"][-1]["caducidad"],
                                     plan_fefo["restante_elegible"][0]["caducidad"])


if __name__ == "__main__":
    unittest.main()
