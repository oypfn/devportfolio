import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest

from asignaciones import abrir, agregar, iniciar, estado, resumen, reemplazar, demostrar


class AsignacionesTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.ruta = Path(self.tmp.name) / "test.db"
        self.db = abrir(self.ruta)
        iniciar(self.db)

    def tearDown(self):
        self.db.close()
        self.tmp.cleanup()

    def base(self):
        agregar(self.db, "A1", "R1", 0)
        agregar(self.db, "A2", "R1", 0)
        agregar(self.db, "A3", "R1", 1)

    def test_historial_multiple(self):
        self.base()
        self.assertEqual(resumen(self.db), [
            {"recurso": "R1", "activa": "A3", "historicas": 2}])

    def test_recurso_sin_activa(self):
        agregar(self.db, "A1", "R1", 0)
        self.assertIsNone(resumen(self.db)[0]["activa"])

    def test_duplicada_insert(self):
        self.base()
        antes = estado(self.db)
        with self.assertRaises(sqlite3.IntegrityError) as cm:
            agregar(self.db, "A4", "R1", 1)
        self.assertEqual(cm.exception.sqlite_errorname, "SQLITE_CONSTRAINT_UNIQUE")
        self.assertEqual(estado(self.db), antes)

    def test_duplicada_update(self):
        self.base()
        before = estado(self.db)
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("UPDATE asignaciones SET activa=1 WHERE id='A2'")
        self.assertEqual(estado(self.db), before)

    def test_distintos_recursos(self):
        self.base()
        agregar(self.db, "B1", "R2", 1)
        self.assertEqual([r["activa"] for r in resumen(self.db)], ["A3", "B1"])

    def test_estado_no_nulo(self):
        with self.assertRaises(sqlite3.IntegrityError):
            agregar(self.db, "A1", "R1", None)

    def test_estado_fuera_de_rango(self):
        for invalido in (-1, 2, "activo"):
            with self.subTest(invalido=invalido), self.assertRaises(sqlite3.IntegrityError):
                agregar(self.db, "A1", "R1", invalido)

    def test_recurso_no_nulo(self):
        with self.assertRaises(sqlite3.IntegrityError):
            agregar(self.db, "A1", None, 1)

    def test_recurso_vacio(self):
        with self.assertRaises(sqlite3.IntegrityError):
            agregar(self.db, "A1", " ", 1)

    def test_id_no_nulo(self):
        with self.assertRaises(sqlite3.IntegrityError):
            agregar(self.db, None, "R1", 1)

    def test_id_vacio(self):
        with self.assertRaises(sqlite3.IntegrityError):
            agregar(self.db, "", "R1", 1)

    def test_reemplazo_retenido(self):
        self.base()
        reemplazar(self.db, "R1", "A4")
        self.assertEqual(resumen(self.db)[0], {
            "recurso": "R1", "activa": "A4", "historicas": 3})
        self.assertEqual([r["activa"] for r in estado(self.db)], [False, False, False, True])

    def test_reemplazo_rollback(self):
        self.base()
        antes = estado(self.db)
        with self.assertRaises(sqlite3.IntegrityError) as cm:
            reemplazar(self.db, "R1", "A1")
        self.assertEqual(cm.exception.sqlite_errorname, "SQLITE_CONSTRAINT_PRIMARYKEY")
        self.assertEqual(estado(self.db), antes)
        self.assertFalse(self.db.in_transaction)

    def test_reemplazo_sin_activa(self):
        agregar(self.db, "A1", "R1", 0)
        antes = estado(self.db)
        with self.assertRaises(ValueError):
            reemplazar(self.db, "R1", "A2")
        self.assertEqual(estado(self.db), antes)
        self.assertFalse(self.db.in_transaction)

    def test_reemplazo_otro_recurso_intacto(self):
        self.base()
        agregar(self.db, "B1", "R2", 1)
        reemplazar(self.db, "R1", "A4")
        self.assertEqual(resumen(self.db)[1], {"recurso": "R2", "activa": "B1", "historicas": 0})

    def test_persistencia(self):
        self.base()
        reemplazar(self.db, "R1", "A4")
        otra = abrir(self.ruta)
        try:
            self.assertEqual(estado(otra), estado(self.db))
        finally:
            otra.close()

    def test_restriccion_en_otra_conexion(self):
        self.base()
        otra = abrir(self.ruta)
        try:
            with self.assertRaises(sqlite3.IntegrityError):
                agregar(otra, "A4", "R1", 1)
            self.assertEqual(estado(otra), estado(self.db))
        finally:
            otra.close()

    def test_cli_json(self):
        resultado = subprocess.run(
            [sys.executable, str(Path(__file__).with_name("asignaciones.py")), "--json"],
            check=True, capture_output=True, text=True)
        pasos = json.loads(resultado.stdout)
        self.assertEqual(pasos, demostrar())
        self.assertTrue(pasos[1]["sin_cambios"])
        self.assertTrue(pasos[2]["sin_cambios"])
        self.assertEqual(pasos[-1]["resumen"][0]["activa"], "A04")
        self.assertEqual(len(pasos[-1]["filas"]), 5)

    def test_cli_texto(self):
        resultado = subprocess.run(
            [sys.executable, str(Path(__file__).with_name("asignaciones.py"))],
            check=True, capture_output=True, text=True)
        self.assertIn("SQLITE_CONSTRAINT_UNIQUE | sin cambios: sí", resultado.stdout)
        self.assertIn("SQLITE_CONSTRAINT_PRIMARYKEY | sin cambios: sí", resultado.stdout)
        self.assertIn("Reapertura:\n  R-01 | activa: A04 | históricas: 3", resultado.stdout)


if __name__ == "__main__":
    unittest.main()
