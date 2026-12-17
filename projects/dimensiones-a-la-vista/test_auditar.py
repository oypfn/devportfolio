import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from auditar import auditar

HERE = Path(__file__).parent


def ejecutar(*args):
    return subprocess.run(
        [sys.executable, str(HERE / "auditar.py"), *map(str, args)],
        cwd=HERE, capture_output=True, text=True, timeout=5,
    )


class AuditoriaTests(unittest.TestCase):
    def test_demo_cli_exacta(self):
        clic = ejecutar("demo.html", "--json")
        self.assertEqual(clic.returncode, 0)
        data = json.loads(clic.stdout)
        self.assertEqual((data["total"], data["revisar"], data["fuentes_responsivas"]), (4, 2, 1))
        self.assertEqual([im["linea"] for im in data["imagenes"]], [6, 7, 8, 11])
        self.assertEqual([im["columna"] for im in data["imagenes"]], [1, 1, 1, 3])
        self.assertEqual(data["imagenes"][0]["dimensiones"], {"width": "falta", "height": "falta"})
        self.assertEqual(data["imagenes"][1]["dimensiones"], {"width": "correcto", "height": "inválido"})

    def test_cero_negativo_porcentaje_decimal(self):
        for valor in ("0", "00", "-3", "50%", "1.5", "auto", ""):
            with self.subTest(valor=valor):
                fila, = auditar(f'<img width="{valor}" height>')["imagenes"]
                self.assertEqual(fila["dimensiones"], {"width": "inválido", "height": "inválido"})

    def test_tipos_de_comillas_y_mayusculas(self):
        fila, = auditar("<IMG HEIGHT='040' WIDTH=60 />")["imagenes"]
        self.assertEqual(fila["estado"], "atributos correctos")

    def test_atributo_duplicado(self):
        fila, = auditar('<img width="80" WIDTH="80" height="60">')["imagenes"]
        self.assertEqual(fila["dimensiones"]["width"], "duplicado")

    def test_ignora_plantilla_comentario_y_texto(self):
        fuente = '<!-- <img> --><script>const x = "<img>";</script><style>x{content:"<img>"}</style>'
        fuente += '<template><template><img></template><img></template><noscript><img></noscript>'
        fuente += '<textarea><img></textarea><title><img></title><img width=1 height=1>'
        self.assertEqual(auditar(fuente)["total"], 1)

    def test_responsive_no_invalida_atributos(self):
        data = auditar('<picture><img width=5 height=6></picture><img width=8 height=9 srcset="a 1x, b 2x">')
        self.assertEqual(data["fuentes_responsivas"], 2)
        self.assertEqual(data["revisar"], 0)

    def test_css_no_se_interpreta(self):
        html = '<img style="aspect-ratio: 16/9"><img width=640 height=360 style="height:0">'
        a, b = auditar(html)["imagenes"]
        # CSS puede reservar espacio sin atributos o anular la reserva esperada.
        self.assertEqual(a["estado"], "revisar atributos")
        self.assertEqual(b["estado"], "atributos correctos")

    def test_vacio(self):
        self.assertEqual(auditar("<main>Sin imágenes</main>")["total"], 0)

    def test_salida_estricta(self):
        self.assertEqual(ejecutar("demo.html", "--estricto").returncode, 1)
        with tempfile.TemporaryDirectory() as carpeta:
            archivo = Path(carpeta) / "ok.html"
            archivo.write_text("<img width=60 height=40>", encoding="utf-8")
            self.assertEqual(ejecutar(archivo, "--estricto").returncode, 0)
            archivo.write_bytes(b"\xff")
            self.assertEqual(ejecutar(archivo).returncode, 2)
            self.assertEqual(ejecutar(archivo.with_suffix(".missing")).returncode, 2)


if __name__ == "__main__":
    unittest.main()
