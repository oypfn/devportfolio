from pathlib import Path
import random
import subprocess
import sys
import tempfile
import unittest

from subtitulos import revisar

ROOT = Path(__file__).parent

def pista(*rangos):
    return "WEBVTT\n\n" + "\n\n".join(
        f"00:00.{inicio:03} --> 00:00.{fin:03}\nTexto de prueba"
        for inicio, fin in rangos
    )

def ejecutar(*args):
    return subprocess.run([sys.executable, str(ROOT / "subtitulos.py"), *args],
                          capture_output=True, text=True, check=False)

class SubtitulosTest(unittest.TestCase):
    def test_sin_doble_conteo(self):
        r = revisar(pista((1, 7), (3, 10)), 12)
        self.assertEqual((r["cobertura_ms"], r["sin_subtitulos_ms"]), (9, 3))
        self.assertEqual(r["incidencias"][0]["milisegundos"], 4)

    def test_limites_contiguos_no_solapan(self):
        r = revisar(pista((0, 5), (5, 10)), 10)
        self.assertEqual(r["incidencias"], [])
        self.assertEqual(r["cobertura_ms"], 10)

    def test_anidamiento_conserva_intervalo_largo(self):
        r = revisar(pista((1, 9), (2, 4), (5, 7)), 10)
        self.assertEqual(r["cobertura_ms"], 8)
        self.assertEqual([(i["otra_linea"], i["milisegundos"]) for i in r["incidencias"]], [(3, 2), (3, 2)])

    def test_fuera_completo_y_parcial(self):
        r = revisar(pista((4, 8), (9, 12)), 6)
        self.assertEqual([i["milisegundos"] for i in r["incidencias"]], [2, 3])
        self.assertEqual(r["cobertura_ms"], 2)

    def test_orden_y_cobertura(self):
        r = revisar(pista((9, 22), (2, 8)), 30)
        self.assertEqual(r["incidencias"][0]["tipo"], "orden")
        self.assertEqual(r["cobertura_ms"], 19)

    def test_bom_crlf_id_horas_y_ajustes(self):
        texto = "\ufeffWEBVTT edición\r\n\r\nid\r\n00:00:00.001 --> 00:00:00.005 line:90%\r\nUna línea\r\notra línea"
        r = revisar(texto, 6)
        self.assertEqual(r["bloques"], [{"linea": 4, "inicio_ms": 1, "fin_ms": 5}])

    def test_no_interpreta_note_style_region(self):
        texto = "WEBVTT\n\nNOTE ejemplo\n00:00.000 --> 00:00.004\n\nSTYLE\n::cue {color:red;}\n\nREGION\nid:sub\n\n00:00.001 --> 00:00.005\nHola"
        self.assertEqual(revisar(texto, 6)["cobertura_ms"], 4)

    def test_rechaza_minutos_o_segundos_invalidos(self):
        for marca in ["60:00.001", "00:60.001", "00:0.001", "00:00,001"]:
            with self.subTest(marca=marca):
                r = revisar(f"WEBVTT\n\n{marca} --> 00:00.005\nHola", 6)
                self.assertIn("formato", [i["tipo"] for i in r["incidencias"]])
                self.assertEqual(r["cobertura_ms"], 0)

    def test_rechaza_fin_igual_o_anterior(self):
        for inicio, fin in [(5, 5), (8, 2)]:
            with self.subTest(inicio=inicio, fin=fin):
                r = revisar(pista((inicio, fin)), 20)
                self.assertEqual(r["bloques"], [])
                self.assertIn("formato", [i["tipo"] for i in r["incidencias"]])

    def test_rechaza_bloque_sin_texto(self):
        r = revisar("WEBVTT\n\n00:00.001 --> 00:00.005", 6)
        self.assertIn("sin_texto", [i["tipo"] for i in r["incidencias"]])

    def test_avisos_localizados_y_recupera_tras_bloque_malo(self):
        texto = "WEBVTT\n\nerror --> mal\nTexto\n\n00:00.001 --> 00:00.005\nHola"
        r = revisar(texto, 6)
        self.assertEqual(r["incidencias"][0]["linea"], 3)
        self.assertEqual(r["cobertura_ms"], 4)

    def test_separacion_ausente(self):
        texto = "WEBVTT\n\n00:00.001 --> 00:00.005\nHola\n00:00.005 --> 00:00.010\nAdiós"
        self.assertIn("formato", [i["tipo"] for i in revisar(texto, 20)["incidencias"]])

    def test_cobertura_contra_referencia_por_milisegundo(self):
        azar = random.Random(19)
        for _ in range(100):
            rangos = [tuple(sorted(azar.sample(range(21), 2))) for _ in range(10)]
            duracion = azar.randrange(1, 21)
            esperado = sum(any(a <= t < b for a, b in rangos) for t in range(duracion))
            self.assertEqual(revisar(pista(*rangos), duracion)["cobertura_ms"], esperado)

    def test_cli_exportado(self):
        demo = ROOT / "demo"
        proceso = ejecutar(str(demo / "exportado.vtt"), "--duracion-ms", "7000")
        self.assertEqual(proceso.returncode, 1)
        self.assertEqual(proceso.stdout, (demo / "esperado.txt").read_text())
        self.assertEqual(proceso.stderr, "")

    def test_cli_corregido(self):
        proceso = ejecutar(str(ROOT / "demo/corregido.vtt"), "--duracion-ms", "7000")
        self.assertEqual(proceso.returncode, 0)
        self.assertIn("0 incidencias", proceso.stdout)

    def test_cli_cabecera_invalida_y_argumento(self):
        with tempfile.TemporaryDirectory() as carpeta:
            archivo = Path(carpeta) / "mal.vtt"
            archivo.write_text("WRONG\n\n")
            proceso = ejecutar(str(archivo), "--duracion-ms", "7000")
            self.assertEqual((proceso.returncode, proceso.stdout), (2, ""))
            self.assertIn("cabecera WEBVTT", proceso.stderr)
        proceso = ejecutar(str(ROOT / "demo/exportado.vtt"), "--duracion-ms", "0")
        self.assertEqual((proceso.returncode, proceso.stdout), (2, ""))
        self.assertIn("entero positivo", proceso.stderr)

if __name__ == "__main__":
    unittest.main()
