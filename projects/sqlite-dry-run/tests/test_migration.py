from contextlib import closing
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
import json
import sqlite3
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import urlopen
from migration import create_demo, migrate, snapshot
from server import Handler

class Migration(unittest.TestCase):
    def test_trial_rolls_back_ddl_and_rows(self):
        with closing(create_demo()) as db:
            old=snapshot(db); result=migrate(db)
            self.assertEqual(result['state'],'rolled_back')
            self.assertEqual(result['after'],old)
            self.assertEqual(result['during']['columns'],['id','ref','ref_normal'])
            self.assertEqual(result['during']['indexes'],['products_ref_normal_unique'])
            self.assertEqual(db.execute('SELECT ref FROM products WHERE id=1').fetchone()[0],' bolt-07 ')
    def test_real_apply_has_unique_index_and_backfill(self):
        with closing(create_demo()) as db:
            result=migrate(db, apply=True)
            self.assertEqual(result['state'],'applied')
            self.assertEqual(db.execute('SELECT ref_normal FROM products ORDER BY id').fetchall(),[('BOLT-07',),('PAD-02',),('CLIP-12',)])
            with self.assertRaises(sqlite3.IntegrityError):
                db.execute("INSERT INTO products(id,ref,ref_normal) VALUES(4,'b','BOLT-07')")
    def test_collision_prevents_apply(self):
        with closing(create_demo(True)) as db:
            old=snapshot(db); result=migrate(db, apply=True)
            self.assertEqual(result['state'],'blocked')
            self.assertEqual(result['issues'],[{'ref':'BOLT-07','ids':[1,3],'reason':'Duplicado'}])
            self.assertEqual(snapshot(db),old)
    def test_empty_normalized_reference(self):
        with closing(create_demo()) as db:
            db.execute("UPDATE products SET ref='  ' WHERE id=1")
            self.assertEqual(migrate(db)['issues'],[{'ref':'','ids':[1],'reason':'Vacío'}])
    def test_existing_migration_unchanged(self):
        with closing(create_demo()) as db:
            migrate(db,apply=True)
            old=snapshot(db)
            with self.assertRaisesRegex(ValueError,'instalada'): migrate(db)
            self.assertEqual(snapshot(db),old)
    def test_open_transaction_not_stolen(self):
        with closing(create_demo()) as db:
            db.execute('BEGIN')
            with self.assertRaisesRegex(ValueError,'transacción'): migrate(db)
            self.assertTrue(db.in_transaction)
    def test_ddl_error_does_not_leave_column(self):
        with closing(create_demo()) as db:
            db.execute('CREATE INDEX products_ref_normal_unique ON products(ref)')
            old=snapshot(db)
            with self.assertRaises(sqlite3.OperationalError): migrate(db,apply=True)
            self.assertEqual(snapshot(db),old)

class Http(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler=partial(Handler,directory=Path(__file__).resolve().parents[1])
        cls.server=ThreadingHTTPServer(('127.0.0.1',0),handler)
        cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True);cls.thread.start()
        cls.base=f'http://127.0.0.1:{cls.server.server_port}'
    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown();cls.thread.join();cls.server.server_close()
    def get(self,path):
        with urlopen(self.base+path,timeout=3) as response:
            return response.headers,response.read()
    def test_clean_twice_is_stable(self):
        a,b=self.get('/api/demo'),self.get('/api/demo')
        self.assertEqual(a[1],b[1]); self.assertEqual(json.loads(a[1])['state'],'rolled_back')
        self.assertEqual(a[0]['Cache-Control'],'no-store')
    def test_conflict(self):
        _,data=self.get('/api/demo?sample=conflict')
        self.assertEqual(json.loads(data)['state'],'blocked')
    def test_invalid_mode(self):
        with self.assertRaises(HTTPError) as error:self.get('/api/demo?sample=unknown')
        self.assertEqual(error.exception.code,400)
    def test_entry_point(self):
        _,data=self.get('/')
        self.assertIn(b'Migraci\xc3\xb3n en seco',data)
