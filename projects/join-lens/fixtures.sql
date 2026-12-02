-- Datos ficticios. Ejecutar en una base SQL vacía; SQLite >= 3.39 para RIGHT/FULL.
CREATE TABLE clientes (fila TEXT PRIMARY KEY, nombre TEXT NOT NULL, cliente_id TEXT);
CREATE TABLE pedidos (fila TEXT PRIMARY KEY, nombre TEXT NOT NULL, cliente_id TEXT);
CREATE TABLE inscripciones (fila TEXT PRIMARY KEY, nombre TEXT NOT NULL, taller_id TEXT);
CREATE TABLE sesiones (fila TEXT PRIMARY KEY, nombre TEXT NOT NULL, taller_id TEXT);
INSERT INTO clientes VALUES
 ('A1','Ana Ríos','C01'), ('A2','Bilal Amrani','C02'), ('A3','Celia Martín','C03'),
 ('A4','Dani Soler','C04'), ('A5','Eva Costa',NULL);
INSERT INTO pedidos VALUES
 ('B1','Pedido 1042','C01'), ('B2','Pedido 1043','C01'), ('B3','Pedido 1044','C02'),
 ('B4','Pedido 1045','C99'), ('B5','Pedido 1046',NULL);
INSERT INTO inscripciones VALUES
 ('A1','Aitana','T01'), ('A2','Amir','T01'), ('A3','Marta','T02'), ('A4','Joana',NULL);
INSERT INTO sesiones VALUES
 ('B1','T01 · Mañana','T01'), ('B2','T01 · Tarde','T01'), ('B3','T03 · Mañana','T03'),
 ('B4','Por asignar',NULL);
