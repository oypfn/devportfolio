"use strict";
(() => {
  const select = document.getElementById("categoria");
  const lista = document.getElementById("lista");
  const estado = document.getElementById("estado");
  const anterior = document.getElementById("anterior");
  const siguiente = document.getElementById("siguiente");
  const enlace = document.getElementById("enlace");
  let actual;
  function pintar(s) {
    actual = s;
    const v = Catalogo.vista(s);
    select.value = v.categoria;
    lista.replaceChildren(...v.filas.map(a => {
      const li = document.createElement("li");
      li.textContent = a.nombre;
      return li;
    }));
    estado.textContent = `Página ${v.pagina} de ${v.paginas} · ${v.total} artículos`;
    anterior.disabled = v.pagina <= 1;
    siguiente.disabled = v.pagina >= v.paginas;
    enlace.textContent = location.pathname + location.search + location.hash;
    enlace.href = location.href;
  }
  function cambiar(categoria, pagina) {
    const nuevo = Catalogo.normalizar(categoria, pagina);
    if (actual.categoria === nuevo.categoria && actual.pagina === nuevo.pagina) {
      pintar(actual);
      return;
    }
    history.pushState(null, "", Catalogo.escribir(location.href, nuevo));
    pintar(nuevo);
  }
  select.addEventListener("change", () => cambiar(select.value, select.value === actual.categoria ? actual.pagina : 1));
  anterior.addEventListener("click", () => cambiar(actual.categoria, actual.pagina - 1));
  siguiente.addEventListener("click", () => cambiar(actual.categoria, actual.pagina + 1));
  window.addEventListener("popstate", () => pintar(Catalogo.leer(location.href)));
  const inicial = Catalogo.leer(location.href);
  const canonica = Catalogo.escribir(location.href, inicial);
  if (canonica !== location.href) history.replaceState(null, "", canonica);
  pintar(inicial);
})();
