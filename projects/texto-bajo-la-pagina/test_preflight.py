from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch

from pypdf import PdfReader, PdfWriter
from pypdf.errors import PdfReadError

from generar_demo import demo
from preflight import ERROR, NO_TEXT, TEXT, estado, informe, main


class PreflightTest(unittest.TestCase):
    def setUp(self):
        self.temporal = TemporaryDirectory()
        self.addCleanup(self.temporal.cleanup)
        self.pdf = Path(self.temporal.name) / "test.pdf"

    def run_cli(self):
        tool = Path(__file__).with_name("preflight.py")
        return subprocess.run([sys.executable, str(tool), str(self.pdf)],
                              capture_output=True, text=True, timeout=10)

    def detalle(self, *tipos):
        demo(self.pdf, tipos)
        return informe(PdfReader(self.pdf))["detalle"]

    def test_solo_texto(self):
        self.assertEqual(self.detalle("texto"), [{"pagina": 1, "estado": TEXT}])

    def test_solo_imagen_tiene_contenido_visual_pero_no_texto(self):
        self.assertEqual(self.detalle("imagen"), [{"pagina": 1, "estado": NO_TEXT}])
        self.assertEqual(len(PdfReader(self.pdf).pages[0].images), 1)

    def test_blanca_y_solo_espacios(self):
        self.assertEqual(self.detalle("blanca", "espacios"),
                         [{"pagina": 1, "estado": NO_TEXT},
                          {"pagina": 2, "estado": NO_TEXT}])

    def test_caracteres_invisibles_o_sustitucion(self):
        self.assertEqual(estado(" \u200b\ufffd\t"), NO_TEXT)
        self.assertEqual(estado(" \u200bñ\t"), TEXT)

    def test_cli_mezcla_conserva_orden_y_no_imprime_texto(self):
        demo(self.pdf, ("imagen", "texto", "blanca"))
        r = self.run_cli()
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(r.stderr, "")
        self.assertNotIn("Pedido", r.stdout)
        self.assertEqual(json.loads(r.stdout), {
            "paginas": 3, "con_texto": 1, "sin_texto": 2, "con_error": 0,
            "detalle": [{"pagina": 1, "estado": NO_TEXT},
                        {"pagina": 2, "estado": TEXT},
                        {"pagina": 3, "estado": NO_TEXT}],
        })

    def test_error_de_una_pagina_no_es_ausencia_de_texto(self):
        one, two = Mock(), Mock()
        one.extract_text.side_effect = PdfReadError("contenido de prueba dañado")
        two.extract_text.return_value = "Hola"
        reader = Mock(pages=[one, two])
        self.assertEqual(informe(reader), {
            "paginas": 2, "con_texto": 1, "sin_texto": 0, "con_error": 1,
            "detalle": [{"pagina": 1, "estado": ERROR}, {"pagina": 2, "estado": TEXT}],
        })

    def test_codigo_de_informe_parcial(self):
        demo(self.pdf, ("texto",))
        pagina = Mock()
        pagina.extract_text.side_effect = PdfReadError("contenido corrupto")
        reader = Mock(is_encrypted=False, pages=[pagina])
        out = StringIO()
        with patch("preflight.PdfReader", return_value=reader), redirect_stdout(out):
            self.assertEqual(main([str(self.pdf)]), 3)
        self.assertEqual(json.loads(out.getvalue())["detalle"],
                         [{"pagina": 1, "estado": ERROR}])

    def test_cli_sin_texto_no_es_un_error(self):
        demo(self.pdf, ("imagen", "blanca"))
        r = self.run_cli()
        self.assertEqual(r.returncode, 0)
        self.assertEqual(json.loads(r.stdout)["sin_texto"], 2)

    def test_archivo_corrupto_o_inexistente_no_genera_informe(self):
        for datos in (None, b"No es un PDF"):
            with self.subTest(datos=datos):
                if datos is not None:
                    self.pdf.write_bytes(datos)
                r = self.run_cli()
                self.assertEqual(r.returncode, 2)
                self.assertEqual(r.stdout, "")
                self.assertIn("no se pudo abrir o interpretar", r.stderr)

    def test_rechaza_pdf_cifrado_incluso_si_la_clave_es_vacia(self):
        w = PdfWriter()
        w.add_blank_page(80, 80)
        w.encrypt("")
        w.write(self.pdf)
        r = self.run_cli()
        self.assertEqual(r.returncode, 2)
        self.assertEqual(r.stdout, "")
        self.assertIn("PDF cifrados", r.stderr)


if __name__ == "__main__":
    unittest.main()
