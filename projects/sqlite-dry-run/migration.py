"""Add normalized unique product references. Caller owns the connection."""
from collections import defaultdict
import sqlite3

def create_demo(conflict=False):
    db = sqlite3.connect(':memory:', isolation_level=None)
    db.execute('CREATE TABLE products (id INTEGER PRIMARY KEY, ref TEXT NOT NULL)')
    db.executemany('INSERT INTO products VALUES (?,?)', [
        (1,' bolt-07 '),(2,'pAd-02'),(3,' BOLT-07' if conflict else 'clip-12'),
    ])
    return db

def inspect(db):
    keys = defaultdict(list)
    rows = []
    for row_id, raw in db.execute('SELECT id, ref FROM products ORDER BY id'):
        key = raw.strip().upper()
        rows.append({'id':row_id,'original':raw,'normal':key})
        keys[key].append(row_id)
    issues = [{'ref':key,'ids':ids,'reason':'Duplicado' if key else 'Vacío'}
              for key,ids in keys.items() if not key or len(ids)>1]
    return rows, issues

def snapshot(db):
    cols=[column[1] for column in db.execute('PRAGMA table_info(products)')]
    indexes=[row[1] for row in db.execute('PRAGMA index_list(products)')]
    return {'columns':cols,'indexes':indexes,'raw':list(db.execute('SELECT id,ref FROM products ORDER BY id'))}

def migrate(db, *, apply=False):
    if db.in_transaction:
        raise ValueError('Se requiere una conexión sin transacción abierta.')
    db.execute('BEGIN IMMEDIATE')
    try:
        before=snapshot(db)
        rows,issues=inspect(db)
        if 'ref_normal' in before['columns']:
            raise ValueError('La migración ya está instalada.')
        if issues:
            db.rollback()
            return {'state':'blocked','rows':rows,'issues':issues,'before':before,'during':before,'after':snapshot(db)}
        db.execute("ALTER TABLE products ADD COLUMN ref_normal TEXT NOT NULL DEFAULT ''")
        db.executemany('UPDATE products SET ref_normal=? WHERE id=?', ((r['normal'],r['id']) for r in rows))
        db.execute('CREATE UNIQUE INDEX products_ref_normal_unique ON products(ref_normal)')
        during=snapshot(db)
        if apply:
            db.commit()
        else:
            db.rollback()
        return {'state':'applied' if apply else 'rolled_back','rows':rows,'issues':[], 'before':before,'during':during,'after':snapshot(db)}
    except BaseException:
        db.rollback()
        raise
