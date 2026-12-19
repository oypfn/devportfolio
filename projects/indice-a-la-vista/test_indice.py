import json
from pathlib import Path
import subprocess
import sys
import unittest
from datetime import date

from indice import comparar, fecha_iso, limite_valido, formato_texto, NOMBRE_INDICE
from argparse import ArgumentTypeError

RUTA = Path(__file__).with_name("indice.py")


class LaboratorioTest(unittest.TestCase):
    def resultado(self, area="inventario", desde=date(2026, 12, 18), limite=5):
        return comparar(area, desde, limite)

    def test_fixture_y_salida(self):
        r = self.resultado()
        self.assertEqual(r["registros_fixture"], 240)
        self.assertTrue(r["salida_identica"])
        self.assertEqual(r["antes"]["filas"], r["despues"]["filas"])

    def test_desempate_exacto(self):
        r = self.resultado()
        self.assertEqual([f["id"] for f in r["despues"]["filas"]],
                         [239, 236, 233, 230, 227])

    def test_limite_maximo_y_fecha_inclusiva(self):
        ids = [f["id"] for f in self.resultado(desde=date(2026, 12, 20), limite=100)["antes"]["filas"]]
        self.assertEqual(ids, [239, 236, 233, 230])

    def test_fecha_sin_resultados(self):
        r = self.resultado(desde=date(2026, 12, 21))
        self.assertTrue(r["salida_identica"])
        self.assertEqual(r["despues"]["filas"], [])

    def test_otra_area(self):
        self.assertEqual(self.resultado(area="salidas", limite=1)["antes"]["filas"][0],
                         {"id": 240, "fecha": "2026-12-20", "referencia": "L-0240"})

    def test_plan_sin_indice(self):
        plan = self.resultado()["antes"]["plan"]
        self.assertTrue(any("SCAN" in detalle for detalle in plan), plan)
        self.assertTrue(any("TEMP B-TREE" in detalle for detalle in plan), plan)

    def test_plan_con_indice(self):
        plan = self.resultado()["despues"]["plan"]
        self.assertTrue(any(NOMBRE_INDICE in detalle for detalle in plan), plan)
        self.assertFalse(any("TEMP B-TREE" in detalle for detalle in plan), plan)

    def test_fecha_no_canonica(self):
        for valor in ("20261218", "2026-W51-5", "2026-02-29"):
            with self.subTest(valor=valor), self.assertRaises(ArgumentTypeError):
                fecha_iso(valor)

    def test_limite_invalido(self):
        for valor in ("0", "101", "a", "1.5"):
            with self.subTest(valor=valor), self.assertRaises(ArgumentTypeError):
                limite_valido(valor)

    def test_cli_json(self):
        p = subprocess.run([sys.executable, RUTA, "--json", "--limite", "1"],
                           capture_output=True, text=True, check=True)
        salida = json.loads(p.stdout)
        self.assertTrue(salida["salida_identica"])
        self.assertEqual(salida["despues"]["filas"][0]["id"], 239)
        self.assertEqual(len(salida["antes"]["filas"]), 1)

    def test_cli_argumento_invalido(self):
        p = subprocess.run([sys.executable, RUTA, "--limite", "0"],
                           capture_output=True, text=True)
        self.assertEqual(p.returncode, 2)
        self.assertEqual(p.stdout, "")
        self.assertIn("entero de 1 a 100", p.stderr)

    def test_cli_texto(self):
        p = subprocess.run([sys.executable, RUTA], capture_output=True, text=True, check=True)
        self.assertEqual(p.stdout, formato_texto(self.resultado()) + "\n")
        self.assertIn("Salida idéntica (filas y orden): sí", p.stdout)


if __name__ == "__main__":
    unittest.main()
