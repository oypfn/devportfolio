import json
from pathlib import Path
import random
import subprocess
import sys
import tempfile
import unittest

from auditar import auditar

AQUI = Path(__file__).resolve().parent
LIMITES = "particion\tdesde\thasta\n"
REGISTROS = "particion\tposicion\n"


class Pruebas(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.limites = Path(tmp.name) / "limites.tsv"
        self.registros = Path(tmp.name) / "registros.tsv"

    def ejecutar(self, limites, registros, *opciones):
        self.limites.write_text(LIMITES + limites, encoding="utf-8")
        self.registros.write_text(REGISTROS + registros, encoding="utf-8")
        return subprocess.run(
            [sys.executable, str(AQUI / "auditar.py"), str(self.limites),
             str(self.registros), "--json", *opciones],
            text=True, capture_output=True, timeout=5,
        )

    def assert_invalido(self, salida, motivo):
        self.assertEqual(salida.returncode, 2)
        self.assertEqual(salida.stdout, "")
        self.assertIn(motivo, salida.stderr)

    def test_demo_real(self):
        salida = subprocess.run(
            [sys.executable, "auditar.py", "limites.tsv", "registros.tsv"],
            cwd=AQUI, text=True, capture_output=True, timeout=5,
        )
        self.assertEqual(salida.returncode, 0)
        self.assertEqual(salida.stdout, "entrada · esperado 100–107\n"
                         "  Faltan: 102–103, 106\n  Repetidas: 105 ×2\n"
                         "salida · esperado 20–24\n  Faltan: ninguno\n  Repetidas: ninguna\n")

    def test_cota_grande_sin_materializar(self):
        tope = 2**63 - 1
        salida = self.ejecutar(f"x\t0\t{tope}\n", f"x\t{tope}\n")
        self.assertEqual(salida.returncode, 0)
        self.assertEqual(json.loads(salida.stdout)[0]["faltantes"], [[0, tope - 1]])

    def test_los_extremos_y_particion_vacia(self):
        salida = self.ejecutar("z\t1\t1\nx\t2\t6\n", "x\t3\nx\t5\n")
        self.assertEqual(salida.returncode, 0)
        x, z = json.loads(salida.stdout)
        self.assertEqual(x["faltantes"], [[2, 2], [4, 4], [6, 6]])
        self.assertEqual(z["faltantes"], [[1, 1]])

    def test_repeticion_aislada_por_particion_y_estricto(self):
        salida = self.ejecutar("b\t5\t5\na\t5\t5\n",
                               "a\t5\nb\t5\na\t5\na\t5\n", "--estricto")
        self.assertEqual(salida.returncode, 3)
        a, b = json.loads(salida.stdout)
        self.assertEqual(a["posiciones_repetidas"], [{"posicion": 5, "apariciones": 3}])
        self.assertEqual(b["posiciones_repetidas"], [])

    def test_auditoria_limpia_con_estricto(self):
        salida = self.ejecutar("x\t0\t1\n", "x\t1\nx\t0\n", "--estricto")
        self.assertEqual(salida.returncode, 0)
        self.assertEqual(json.loads(salida.stdout)[0]["faltantes"], [])

    def test_particion_no_declarada(self):
        self.assert_invalido(self.ejecutar("x\t1\t2\n", "z\t1\n"),
                             "registros.tsv:2: partición no declarada")

    def test_fuera_de_la_ventana_no_devuelve_resultado_parcial(self):
        self.assert_invalido(self.ejecutar("x\t1\t2\n", "x\t1\nx\t3\n"),
                             "registros.tsv:3: posición 3 fuera")

    def test_ventana_invalida_o_duplicada(self):
        for datos, motivo in [("x\t2\t1\n", "el inicio supera el fin"),
                              ("x\t1\t2\nx\t2\t3\n", "partición repetida"),
                              ("", "al menos una partición")]:
            with self.subTest(datos=datos):
                self.assert_invalido(self.ejecutar(datos, ""), motivo)

    def test_validacion_de_filas(self):
        for datos, motivo in [("x\t-1\n", "posición entera no válida"),
                              ("x\t9223372036854775808\n", "posición entera no válida"),
                              ("x\t\t3\n", "número de columnas incorrecto"),
                              ("x y\t3\n", "identificador de partición no válido")]:
            with self.subTest(datos=datos):
                self.assert_invalido(self.ejecutar("x\t1\t9\n", datos), motivo)

    def test_compara_con_enumeracion_en_ventanas_pequenas(self):
        rng = random.Random(367)
        for _ in range(100):
            inicio = rng.randrange(10)
            fin = inicio + rng.randrange(10)
            nums = [rng.randint(inicio, fin) for _ in range(rng.randrange(24))]
            self.limites.write_text(LIMITES + f"x\t{inicio}\t{fin}\n")
            self.registros.write_text(REGISTROS + "".join(f"x\t{i}\n" for i in nums))
            r = auditar(self.limites, self.registros)[0]
            self.assertEqual([i for a, b in r["faltantes"] for i in range(a, b + 1)],
                             sorted(set(range(inicio, fin + 1)) - set(nums)))
            self.assertEqual({d["posicion"]: d["apariciones"] for d in r["posiciones_repetidas"]},
                             {i: nums.count(i) for i in set(nums) if nums.count(i) > 1})


if __name__ == "__main__":
    unittest.main()
