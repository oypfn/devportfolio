"use strict";
const Catalogo = (() => {
  const articulos = Object.freeze([
    ["Teclado", "tecnologia"], ["Ratón", "tecnologia"], ["Monitor", "tecnologia"],
    ["Cable USB", "tecnologia"], ["Atlas", "libros"], ["Guía de SQL", "libros"],
    ["Diseño web", "libros"], ["Cuaderno", "papeleria"], ["Lápiz", "papeleria"]
  ].map(([nombre, categoria]) => Object.freeze({nombre, categoria})));
  const categorias = ["todos", "tecnologia", "libros", "papeleria"];
  const porPagina = 2;
  const coincide = categoria => articulos.filter(a => categoria === "todos" || a.categoria === categoria);
  function normalizar(categoria, pagina) {
    categoria = categorias.includes(categoria) ? categoria : "todos";
    pagina = String(pagina);
    const numero = /^[1-9]\d*$/.test(pagina) && Number.isSafeInteger(Number(pagina)) ? Number(pagina) : 1;
    return {categoria, pagina: Math.min(numero, Math.max(1, Math.ceil(coincide(categoria).length / porPagina)))};
  }
  function leer(url) {
    const p = new URL(url).searchParams;
    return normalizar(p.get("categoria"), p.get("pagina"));
  }
  function escribir(url, estado) {
    const u = new URL(url);
    const s = normalizar(estado.categoria, estado.pagina);
    u.searchParams.delete("categoria");
    u.searchParams.delete("pagina");
    if (s.categoria !== "todos") u.searchParams.set("categoria", s.categoria);
    if (s.pagina !== 1) u.searchParams.set("pagina", s.pagina);
    return u.href;
  }
  function vista(estado) {
    const s = normalizar(estado.categoria, estado.pagina);
    const lista = coincide(s.categoria);
    return { ...s, total: lista.length, paginas: Math.max(1, Math.ceil(lista.length / porPagina)), filas: lista.slice((s.pagina-1)*porPagina, s.pagina*porPagina) };
  }
  return {leer, escribir, vista, normalizar};
})();
if (typeof module !== "undefined") module.exports = Catalogo;
