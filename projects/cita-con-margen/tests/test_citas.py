import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from citas import buscar

RAIZ = Path(__file__).resolve().parents[1]
DEMO = json.loads((RAIZ / "agenda.json").read_text(encoding="utf-8"))


def args(**changes):
    return {**DEMO, **changes}


def cli(*options):
    return subprocess.run([sys.executable, str(RAIZ / "citas.py"), *map(str, options)],
                          text=True, capture_output=True, check=False)


class CitasTest(unittest.TestCase):
    def test_demo_margen_y_cambio_de_hora(self):
        self.assertEqual(buscar(DEMO), {"cita": ["11:00", "11:30"], "cabina": ["10:50", "11:40"]})

    def test_demo_ignorar_margen(self):
        self.assertEqual(buscar(DEMO, True), {"cita": ["10:05", "10:35"], "cabina": ["10:05", "10:35"]})

    def test_limites_exactos_y_tecnico_solo_durante_cita(self):
        d = args(apertura=["10:50", "11:40"], tecnico=[["10:55", "11:00"], ["11:30", "11:40"]],
                 cabina=[["10:35", "10:50"], ["11:40", "11:45"]])
        self.assertEqual(buscar(d)["cita"], ["11:00", "11:30"])

    def test_un_minuto_de_limpieza_impide_encajar(self):
        self.assertIsNone(buscar(args(apertura=["10:50", "11:39"], tecnico=[], cabina=[])))

    def test_redondea_en_rejilla_de_inicio(self):
        d = args(apertura=["09:02", "10:00"], tecnico=[], cabina=[])
        self.assertEqual(buscar(d)["cita"], ["09:15", "09:45"])

    def test_agendas_superpuestas_y_desordenadas(self):
        d = args(cabina=[["10:47", "10:55"], ["10:35", "10:50"], ["10:47", "10:55"]])
        self.assertEqual(buscar(d)["cabina"], ["10:55", "11:45"])

    def test_24_solo_como_fin_de_dia(self):
        d = args(apertura=["23:00", "24:00"], tecnico=[], cabina=[], duracion=40)
        self.assertEqual(buscar(d)["cabina"], ["23:00", "24:00"])
        with self.assertRaises(ValueError):
            buscar(args(apertura=["23:00", "24:01"]))

    def test_rechaza_numeros_invalidos_incluso_en_simulacion(self):
        for campo, valor in [("paso", 0), ("duracion", True), ("preparacion", -1), ("limpieza", 1.5)]:
            with self.subTest(campo=campo), self.assertRaises(ValueError):
                buscar(args(**{campo: valor}), True)

    def test_rechaza_intervalos_no_validos_y_campos_ausentes(self):
        for d in [args(tecnico=[["10:30", "09:30"]]), args(cabina="10:00"),
                  args(apertura=["9:00", "10:00"]), {"cabina": []}]:
            with self.subTest(datos=d), self.assertRaises(ValueError):
                buscar(d)

    def test_script_json_y_modo_humano(self):
        r = cli(RAIZ / "agenda.json", "--json")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(json.loads(r.stdout)["cita"], ["11:00", "11:30"])
        r = cli(RAIZ / "agenda.json", "--sin-margen")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("10:05–10:35", r.stdout)

    def test_script_sin_cita_no_es_error(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "agenda.json"
            p.write_text(json.dumps(args(apertura=["09:00", "09:05"])), encoding="utf-8")
            r = cli(p, "--json")
            self.assertEqual(r.returncode, 0)
            self.assertIsNone(json.loads(r.stdout))

    def test_script_error_no_imprime_resultado_parcial(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "agenda.json"
            p.write_text("{", encoding="utf-8")
            r = cli(p, "--json")
            self.assertEqual(r.returncode, 2)
            self.assertEqual(r.stdout, "")
            self.assertIn("Agenda no válida", r.stderr)


if __name__ == "__main__":
    unittest.main()
