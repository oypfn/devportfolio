import json, sqlite3, subprocess, sys, tempfile, unittest
from pathlib import Path
from historico import auditar

def demo():
    return json.loads(Path("demo.json").read_text())

class Historico(unittest.TestCase):
    def test_limite_exclusivo(self):
        self.assertEqual([x["centimos"] for x in auditar(demo())[:2]], [900,1100])

    def test_solape_no_elige(self):
        self.assertEqual(auditar(demo())[2]["resultado"], "Tarifas solapadas")
        self.assertIsNone(auditar(demo())[2]["centimos"])

    def test_hueco_no_aplica_tarifa_futura(self):
        self.assertEqual(auditar(demo())[3]["resultado"], "Sin tarifa")
        self.assertIsNone(auditar(demo())[3]["centimos"])

    def test_tarifa_sin_fin(self):
        d = demo()
        d["pedidos"] = [{"id":"P","dia":"2030-01-01"}]
        self.assertEqual(auditar(d)[0]["centimos"], 1300)

    def test_fechas_invalidas(self):
        for valor in ("20260509", "2026-02-31"):
            with self.subTest(valor=valor), self.assertRaises(ValueError):
                d = demo()
                d["pedidos"][0]["dia"] = valor
                auditar(d)

    def test_intervalo_vacio(self):
        d = demo()
        d["tarifas"][0]["hasta"] = d["tarifas"][0]["desde"]
        with self.assertRaises(ValueError):
            auditar(d)

    def test_pedido_repetido(self):
        d = demo()
        d["pedidos"].append(d["pedidos"][0])
        with self.assertRaises(sqlite3.IntegrityError):
            auditar(d)

    def test_cli_no_emite_resultado_parcial(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)/"rotura.json"
            p.write_text("{}")
            r = subprocess.run([sys.executable,"historico.py",p],capture_output=True)
            self.assertEqual(r.returncode,1)
            self.assertEqual(r.stdout,b"")
            self.assertIn(b"No se pudo auditar", r.stderr)
