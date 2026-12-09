import csv
import io
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from reservar import ErrorDatos, agrupar, exportar


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "reservar.py"


def contar(texto):
    return agrupar(io.StringIO(texto, newline=""))


def ejecutar(*args):
    return subprocess.run([sys.executable, str(SCRIPT), *map(str, args)],
                          capture_output=True, check=False)


class TestReservar(unittest.TestCase):
    def test_umbral_inclusivo(self):
        grupos = contar("centro,categoria\nN,A\nN,A\nN,B\nN,C\nN,C\nN,C\n")
        salida = list(csv.DictReader(io.StringIO(exportar(grupos, 2))))
        self.assertEqual([(r["categoria"], r["recuento"], r["estado"]) for r in salida],
                         [("A", "2", "publicado"), ("B", "", "reservado"),
                          ("C", "3", "publicado")])

    def test_sin_totales(self):
        grupos = contar("centro,categoria\nN,A\nS,A\n")
        salida = list(csv.DictReader(io.StringIO(exportar(grupos, 2))))
        self.assertEqual(len(salida), 2)
        self.assertTrue(all(not r["recuento"] for r in salida))
        self.assertFalse(any("total" in str(r).lower() for r in salida))

    def test_orden_estable(self):
        grupos = contar("centro,categoria\nSur,A\nNorte,B\nNorte,A\n")
        self.assertEqual(exportar(grupos, 2).splitlines()[1:],
                         ["Norte,A,,reservado", "Norte,B,,reservado", "Sur,A,,reservado"])

    def test_cabecera_invertida_y_lineas_vacias(self):
        self.assertEqual(contar('categoria,centro\n\n"A",N\n'), {("N", "A"): 1})

    def test_reconciliacion_unicode(self):
        self.assertEqual(contar("centro,categoria\nN,Café\nN, Café \n"),
                         {("N", "Café"): 2})

    def test_cabecera_no_permite_columnas_extra_ni_repetidas(self):
        for cabecera in ("centro,categoria,nota", "centro,centro", "categoria"):
            with self.subTest(cabecera=cabecera), self.assertRaisesRegex(ErrorDatos, "cabecera"):
                contar(cabecera + "\n")

    def test_diagnostico_fila_corta(self):
        with self.assertRaisesRegex(ErrorDatos, "Línea 4"):
            contar("centro,categoria\nN,A\n\nS\n")

    def test_sintaxis_csv(self):
        with self.assertRaisesRegex(ErrorDatos, "CSV mal formado"):
            contar('centro,categoria\n"N,A\n')

    def test_etiqueta_vacia_o_no_valida(self):
        for valor in ("", "      ", "@nota", "N" * 61):
            with self.subTest(valor=valor), self.assertRaisesRegex(ErrorDatos, "etiqueta"):
                contar(f"centro,categoria\nN,{valor}\n")

    def test_archivo_sin_registros(self):
        with self.assertRaisesRegex(ErrorDatos, "no contiene registros"):
            contar("centro,categoria\n\n")

    def test_cli_ejemplo_real(self):
        resultado = ejecutar(ROOT / "ejemplo.csv", "--umbral", 5)
        self.assertEqual(resultado.returncode, 0)
        self.assertEqual(resultado.stderr, b"")
        self.assertEqual(resultado.stdout.decode().splitlines(), [
            "centro,categoria,recuento,estado",
            "Norte,Consultas,5,publicado",
            "Norte,Incidencias,,reservado",
            "Sur,Consultas,,reservado",
            "Sur,Incidencias,8,publicado",
        ])

    def test_cli_bom_crlf_y_salida_utf8(self):
        with tempfile.TemporaryDirectory() as d:
            archivo = Path(d) / "entrada.csv"
            archivo.write_bytes("centro,categoria\r\nNorte,Envíos\r\n".encode("utf-8-sig"))
            resultado = ejecutar(archivo, "--umbral", 2)
        self.assertEqual(resultado.returncode, 0)
        self.assertIn("Norte,Envíos,,reservado", resultado.stdout.decode("utf-8"))

    def test_cli_no_emite_salida_parcial_si_hay_error(self):
        with tempfile.TemporaryDirectory() as d:
            archivo = Path(d) / "entrada.csv"
            archivo.write_text("centro,categoria\nN,A\nN,A\nMal\n", encoding="utf-8")
            resultado = ejecutar(archivo, "--umbral", 2)
        self.assertEqual(resultado.returncode, 2)
        self.assertEqual(resultado.stdout, b"")
        self.assertIn("Línea 4", resultado.stderr.decode("utf-8"))

    def test_cli_umbral_invalido(self):
        for n in ("1", "5.5", "100001"):
            with self.subTest(n=n):
                resultado = ejecutar(ROOT / "ejemplo.csv", "--umbral", n)
                self.assertEqual(resultado.returncode, 2)
                self.assertEqual(resultado.stdout, b"")
                self.assertIn(b"El umbral debe ser", resultado.stderr)

    def test_cli_rechaza_codificacion_invalida(self):
        with tempfile.TemporaryDirectory() as d:
            archivo = Path(d) / "entrada.csv"
            archivo.write_bytes(b"centro,categoria\nN,\xff\n")
            resultado = ejecutar(archivo)
        self.assertEqual(resultado.returncode, 2)
        self.assertEqual(resultado.stdout, b"")
        self.assertIn(b"no es UTF-8", resultado.stderr)
