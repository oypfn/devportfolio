from datetime import date
import io
import json
from pathlib import Path
import subprocess
import sys
import unittest

from semanas import auditar, codigo, lunes

RAIZ = Path(__file__).resolve().parents[1]
CABECERA = "serie,semana,filas\n"


def caso(texto="", inicio="2026-W52", fin="2027-W01", series=None):
    if series is None:
        series = ["pedidos", "envios"]
    return auditar(io.StringIO(CABECERA + texto), inicio, fin, series)


class SemanasTest(unittest.TestCase):
    def test_fecha_de_enero_ejercicio_previo(self):
        self.assertEqual(codigo(date(2027, 1, 1)), "2026-W53")
        self.assertEqual(lunes("2027-W01"), date(2027, 1, 4))

    def test_enumeracion_frontera_con_semana_53_real(self):
        r = caso()
        self.assertEqual([c["semana"] for c in r["celdas"][::2]], ["2026-W52", "2026-W53", "2027-W01"])
        self.assertEqual(r["resumen"]["faltantes"], 6)

    def test_ano_de_52_semanas(self):
        r = caso(inicio="2027-W52", fin="2028-W01", series=["pedidos"])
        self.assertEqual([c["semana"] for c in r["celdas"]], ["2027-W52", "2028-W01"])

    def test_semana_53_inexistente_rechazada(self):
        r = caso("pedidos,2027-W53,4\n")
        self.assertEqual(r["rechazadas"], [{"linea": 2, "motivo": "'2027-W53': semana ISO inexistente"}])

    def test_cero_valido_no_equivale_a_falta(self):
        r = caso("envios,2026-W53,0\n")
        self.assertEqual([(c["estado"], c["filas"]) for c in r["celdas"][2:4]],
                         [("falta", None), ("correcta", 0)])
        self.assertEqual(r["resumen"]["correctas_con_cero"], 1)

    def test_duplicadas_no_se_suman_ni_se_elije_la_primera(self):
        r = caso("envios,2027-W01,94\nenvios,2027-W01,94\n")
        self.assertEqual(r["celdas"][-1], {"semana": "2027-W01", "serie": "envios",
                         "estado": "duplicada", "lineas": [2, 3], "filas": None})

    def test_rechazadas_con_lineas(self):
        r = caso("stock,2026-W52,1\npedidos,2026-W52,-1\npedidos,2026-W52\n")
        self.assertEqual([i["linea"] for i in r["rechazadas"]], [2, 3, 4])

    def test_fuera_del_intervalo_no_bloquea(self):
        r = caso("pedidos,2026-W51,7\npedidos,2026-W52,2\n",
                 inicio="2026-W52", fin="2026-W52", series=["pedidos"])
        self.assertTrue(r["completo"])
        self.assertEqual(r["fuera_del_intervalo"], 1)

    def test_inversion_intervalo_y_limite(self):
        for args in [("2027-W01", "2026-W52"), ("2026-W52", "2038-W01")]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                caso(inicio=args[0], fin=args[1])

    def test_series_duplicadas(self):
        with self.assertRaises(ValueError):
            caso(series=["pedidos", "pedidos"])

    def test_cabecera_invalida(self):
        with self.assertRaisesRegex(ValueError, "Cabecera"):
            auditar(io.StringIO("serie,semana,total\n"), "2026-W52", "2027-W01", ["pedidos"])

    @staticmethod
    def cli(nombre, *extra):
        return subprocess.run([sys.executable, "semanas.py", f"datos/{nombre}.csv",
            "--inicio", "2026-W52", "--fin", "2027-W01", "--serie", "pedidos",
            "--serie", "envios", *extra], cwd=RAIZ, capture_output=True, text=True, check=False)

    def test_cli_de_entrada_sintetica(self):
        proceso = self.cli("demo", "--json")
        self.assertEqual(proceso.returncode, 1, proceso.stderr)
        r = json.loads(proceso.stdout)
        self.assertEqual(r["resumen"], {"correctas": 4, "faltantes": 1, "duplicadas": 1,
                                       "correctas_con_cero": 1})
        self.assertEqual(r["celdas"][-1]["lineas"], [6, 7])

    def test_cli_exito_y_error_de_lectura(self):
        ok = self.cli("completo")
        self.assertEqual(ok.returncode, 0)
        self.assertIn("6 correctas (1 con 0)", ok.stdout)
        error = self.cli("no-existe")
        self.assertEqual(error.returncode, 2)
        self.assertIn("No se pudo auditar", error.stderr)


if __name__ == "__main__":
    unittest.main()
