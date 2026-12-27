import copy
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

from saldo import informe, fecha, MAX_CENTS

ROOT = pathlib.Path(__file__).parent
DATOS = json.loads((ROOT / "demo/movimientos.json").read_text())
CORTE = "2026-12-31"

class SaldoTests(unittest.TestCase):
    def calcular(self, datos=DATOS, corte=CORTE, conocido=CORTE):
        return informe(datos, corte, conocido)

    def test_informe_original(self):
        r = self.calcular()
        self.assertEqual((r["movimientos"], r["saldo_centimos"], r["ids"]),
                         (3, 110000, ["M01", "M02", "M03"]))

    def test_registro_tardio(self):
        r = self.calcular(conocido="2027-01-05")
        self.assertEqual((r["movimientos"], r["saldo_centimos"], r["ids"]),
                         (4, 92000, ["M01", "M02", "M03", "M04"]))

    def test_efectiva_futura_aunque_conocida(self):
        self.assertNotIn("M05", self.calcular(conocido="2027-02-01")["ids"])

    def test_ambos_limites_inclusivos(self):
        r = self.calcular(corte="2026-12-29", conocido="2027-01-04")
        self.assertIn("M04", r["ids"])

    def test_antes_del_registro(self):
        self.assertNotIn("M04", self.calcular(conocido="2027-01-03")["ids"])

    def test_corte_enero(self):
        self.assertEqual(self.calcular(corte="2027-01-02", conocido="2027-01-05")["saldo_centimos"], 162000)

    def test_vacio(self):
        self.assertEqual(self.calcular([])["saldo_centimos"], 0)

    def test_sin_coincidencias(self):
        self.assertEqual(self.calcular(corte="2026-11-30")["movimientos"], 0)

    def test_conocimiento_previo_al_corte_permitido(self):
        self.assertEqual(self.calcular(conocido="2026-12-09")["ids"], ["M01"])

    def test_orden_estable(self):
        self.assertEqual(self.calcular(list(reversed(DATOS))), self.calcular())

    def test_saldo_negativo(self):
        self.assertEqual(self.calcular([DATOS[2]])["saldo_centimos"], -15000)

    def test_centimos_exactos(self):
        a,b = copy.deepcopy(DATOS[:2])
        a["centimos"], b["centimos"] = 1, 2
        self.assertEqual(self.calcular([a,b])["saldo_centimos"], 3)

    def test_fecha_invalida(self):
        for v in ("2026-2-01", "2026-02-30", "20261231", None):
            with self.subTest(v=v), self.assertRaises(ValueError):
                fecha(v)

    def test_identidad_duplicada(self):
        with self.assertRaisesRegex(ValueError, "duplicado"):
            self.calcular([DATOS[0], DATOS[0]])

    def test_importe_invalido(self):
        for v in (1.25, True, "1000", MAX_CENTS + 1):
            with self.subTest(v=v), self.assertRaises(ValueError):
                self.calcular([dict(DATOS[0], centimos=v)])

    def test_campos_desconocidos(self):
        with self.assertRaises(ValueError):
            self.calcular([dict(DATOS[0], extra=True)])

    def ejecutar(self, archivo, conocido=CORTE):
        return subprocess.run([sys.executable, "-B", str(ROOT / "saldo.py"), str(archivo),
                               "--corte", CORTE, "--conocido", conocido],
                              capture_output=True, text=True, check=False)

    def test_cli_exito(self):
        r = self.ejecutar(ROOT / "demo/movimientos.json", "2027-01-05")
        self.assertEqual(r.returncode, 0)
        self.assertEqual(json.loads(r.stdout)["saldo_centimos"], 92000)

    def test_cli_error_sin_salida(self):
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d) / "mal.json"
            f.write_text(json.dumps(DATOS + [DATOS[0]]), encoding="utf-8")
            r = self.ejecutar(f)
            self.assertEqual((r.returncode, r.stdout), (2, ""))
            self.assertIn("duplicado", r.stderr)

    def test_cli_clave_duplicada(self):
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d) / "mal.json"
            f.write_text('[{"id":"M1","id":"M2"}]', encoding="utf-8")
            r = self.ejecutar(f)
            self.assertEqual((r.returncode, r.stdout), (2, ""))
            self.assertIn("clave JSON duplicada", r.stderr)

if __name__ == "__main__":
    unittest.main()
