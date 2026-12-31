"use strict";
const CLAVE = "inveraCajaV1";
const METODOS = { efectivo: "Efectivo", transferencia: "Transferencia", tarjeta: "Tarjeta externa" };
function pagosDeVenta(v) {
  if (v.pagos) return v.pagos;
  const pagos = { efectivo: 0, transferencia: 0, tarjeta: 0 };
  if (Object.prototype.hasOwnProperty.call(METODOS, v.metodo)) pagos[v.metodo] = v.totalCentavos;
  return pagos;
}
function etiquetaPago(v) {
  const pagos = pagosDeVenta(v);
  const partes = Object.keys(METODOS).filter((m) => pagos[m] > 0).map((m) => METODOS[m] + " " + dinero(pagos[m]));
  return partes.length ? partes.join(" + ") : "Sin pago";
}

function dinero(centavos) {
  const signo = centavos < 0 ? "-" : "";
  return signo + "$" + (Math.abs(centavos) / 100).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function parsePesos(valor) {
  if (typeof valor === "number") valor = String(valor);
  if (typeof valor !== "string") return null;
  const limpio = valor.trim().replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  const [pesos, decimales = ""] = limpio.split(".");
  const centavos = Number(pesos) * 100 + Number(decimales.padEnd(2, "0"));
  return Number.isSafeInteger(centavos) ? centavos : null;
}
function esEnteroEnRango(v, min, max) { return Number.isInteger(v) && v >= min && v <= max; }
function fechaValida(v) {
  if (typeof v !== "string") return false;
  const f = new Date(v);
  return !Number.isNaN(f.getTime()) && f.getTime() <= Date.now() + 86400000 && f.getFullYear() >= 2020;
}
function validarEstado(e) {
  if (!e || typeof e !== "object" || Array.isArray(e)) return "El archivo no contiene un respaldo válido.";
  if (e.version !== 1) return "Versión de respaldo no reconocida.";
  if (typeof e.negocio !== "string" || e.negocio.length > 80) return "Nombre del negocio inválido.";
  if (typeof e.mensajeTicket !== "string" || e.mensajeTicket.length > 120) return "Mensaje del ticket inválido.";
  if (!esEnteroEnRango(e.siguienteFolio, 1, 100000000)) return "Folio inválido.";
  if (!Array.isArray(e.productos) || e.productos.length > 5000) return "Lista de productos inválida.";
  if (!Array.isArray(e.ventas) || e.ventas.length > 100000) return "Lista de ventas inválida.";
  if (!Array.isArray(e.cortes) || e.cortes.length > 10000) return "Lista de cortes inválida.";
  const ids = new Set(), codigos = new Set();
  for (const p of e.productos) {
    if (!p || typeof p.id !== "string" || !p.id || ids.has(p.id)) return "Producto con identificador inválido o repetido.";
    ids.add(p.id);
    if (typeof p.nombre !== "string" || !p.nombre.trim() || p.nombre.length > 80) return "Producto con nombre inválido.";
    if (p.codigo !== undefined && (typeof p.codigo !== "string" || p.codigo.length > 40)) return "Producto con código inválido.";
    if ((p.codigo || "").trim()) { const cod = p.codigo.trim().toLowerCase(); if (codigos.has(cod)) return "Hay productos con el mismo código."; codigos.add(cod); }
    if (!esEnteroEnRango(p.precioCentavos, 1, 100000000)) return "Producto con precio inválido.";
    if (!(p.costoCentavos === null || esEnteroEnRango(p.costoCentavos, 0, 100000000))) return "Producto con costo inválido.";
    if (!esEnteroEnRango(p.existencia, 0, 1000000)) return "Producto con existencia inválida.";
    if (!esEnteroEnRango(p.minimo, 0, 1000000)) return "Producto con mínimo inválido.";
    if (typeof p.activo !== "boolean") return "Producto con estado inválido.";
  }
  const folios = new Set(), ventaIds = new Set();
  for (const v of e.ventas) {
    if (!v || typeof v.id !== "string" || !v.id || ventaIds.has(v.id) || !esEnteroEnRango(v.folio, 1, 100000000) || folios.has(v.folio)) return "Venta con folio o identificador inválido o repetido.";
    folios.add(v.folio); ventaIds.add(v.id);
    if (!fechaValida(v.fecha)) return "Venta con fecha inválida.";
    if (!(Object.prototype.hasOwnProperty.call(METODOS, v.metodo) || v.metodo === "mixto")) return "Venta con método inválido.";
    if (!["completada", "cancelada"].includes(v.estado)) return "Venta con estado inválido.";
    if (!Array.isArray(v.lineas) || !v.lineas.length || v.lineas.length > 500) return "Venta sin líneas válidas.";
    let total = 0;
    for (const l of v.lineas) {
      if (!l || typeof l.productoId !== "string" || typeof l.nombre !== "string" || !l.nombre || l.nombre.length > 80) return "Línea de venta inválida.";
      if (!esEnteroEnRango(l.cantidad, 1, 100000) || !esEnteroEnRango(l.precioCentavos, 1, 100000000)) return "Línea de venta con cantidad o precio inválido.";
      total += l.cantidad * l.precioCentavos;
      if (!Number.isSafeInteger(total)) return "Total de venta fuera de rango.";
    }
    if (v.subtotalCentavos !== undefined || v.descuentoCentavos !== undefined) {
      if (!esEnteroEnRango(v.subtotalCentavos, 0, 1000000000) || v.subtotalCentavos !== total) return "El subtotal de una venta no coincide con sus líneas.";
      if (!esEnteroEnRango(v.descuentoCentavos, 0, v.subtotalCentavos)) return "Descuento de venta inválido.";
      if (v.totalCentavos !== v.subtotalCentavos - v.descuentoCentavos) return "El total de una venta no coincide con subtotal menos descuento.";
    } else if (v.totalCentavos !== total) return "El total de una venta no coincide con sus líneas.";
    total = v.totalCentavos;
    if (v.pagos !== undefined) {
      if (!v.pagos || typeof v.pagos !== "object" || Array.isArray(v.pagos)) return "Venta con pagos inválidos.";
      let sumaPagos = 0;
      for (const m of Object.keys(METODOS)) {
        if (!esEnteroEnRango(v.pagos[m], 0, 1000000000)) return "Venta con monto de pago inválido.";
        sumaPagos += v.pagos[m];
      }
      if (sumaPagos !== total) return "Los pagos de una venta no suman el total.";
      const usados = Object.keys(METODOS).filter((m) => v.pagos[m] > 0);
      const metodoEsperado = usados.length === 1 ? usados[0] : "mixto";
      if (total === 0 && usados.length === 0 && v.metodo === "mixto") { /* descuento del 100%: sin pago */ }
      else if (v.metodo !== metodoEsperado) return "El método de una venta no coincide con sus pagos.";
      if (v.pagos.efectivo > 0) {
        if (!esEnteroEnRango(v.recibidoCentavos, v.pagos.efectivo, 1000000000)) return "Efectivo recibido inválido.";
        if (v.cambioCentavos !== v.recibidoCentavos - v.pagos.efectivo) return "El cambio de una venta no coincide.";
      } else if (v.recibidoCentavos !== null || v.cambioCentavos !== null) return "Venta sin efectivo con datos de cambio inválidos.";
    } else if (v.metodo === "mixto") return "Venta mixta sin desglose de pagos.";
    else if (v.metodo === "efectivo") {
      if (!esEnteroEnRango(v.recibidoCentavos, total, 1000000000)) return "Efectivo recibido inválido.";
      if (v.cambioCentavos !== v.recibidoCentavos - total) return "El cambio de una venta no coincide.";
    } else if (v.recibidoCentavos !== null || v.cambioCentavos !== null) return "Venta no en efectivo con datos de cambio inválidos.";
  }
  if (folios.size && e.siguienteFolio <= Math.max(...folios)) return "El siguiente folio repetiría un folio ya usado.";
  const corteIds = new Set();
  for (const c of e.cortes) {
    if (c && typeof c.id === "string") { if (corteIds.has(c.id)) return "Corte con identificador repetido."; corteIds.add(c.id); }
    if (!c || typeof c.id !== "string" || !c.id || !fechaValida(c.fecha)) return "Corte inválido.";
    if (!esEnteroEnRango(c.esperadoCentavos, 0, 1000000000) || !esEnteroEnRango(c.contadoCentavos, 0, 1000000000)) return "Corte con montos inválidos.";
    if (c.diferenciaCentavos !== c.contadoCentavos - c.esperadoCentavos) return "La diferencia de un corte no coincide.";
    if (typeof c.nota !== "string" || c.nota.length > 120) return "Nota de corte inválida.";
    if (c.folioDesde !== undefined && !esEnteroEnRango(c.folioDesde, 1, 100000000)) return "Corte con folio inicial inválido.";
    if (c.folioHasta !== undefined && !esEnteroEnRango(c.folioHasta, 0, 100000000)) return "Corte con folio final inválido.";
    if (c.folioDesde !== undefined && c.folioHasta !== undefined && c.folioHasta < c.folioDesde - 1) return "Corte con tramo de folios inválido.";
  }
  return null;
}
function estadoInicial() {
  const ejemplo = (id, nombre, codigo, precio, existencia) => ({ id: "ejemplo-" + id, nombre, codigo, precioCentavos: precio, costoCentavos: null, existencia, minimo: 3, activo: true });
  return {
    version: 1, negocio: "Mi tienda", mensajeTicket: "¡Gracias por tu compra!", siguienteFolio: 1,
    productos: [
      ejemplo("agua", "Agua 600 ml", "001", 1200, 24), ejemplo("refresco", "Refresco lata", "002", 1800, 18),
      ejemplo("papas", "Papas fritas", "003", 1600, 15), ejemplo("galletas", "Galletas", "004", 1400, 12),
      ejemplo("cafe", "Café americano", "005", 3500, 20), ejemplo("pan", "Pan dulce", "006", 1500, 10)
    ], ventas: [], cortes: []
  };
}
function esperadoEfectivoDesde(ventas, cortes) {
  // Por folios cuando el corte los trae; fecha solo para cortes viejos sin folios.
  const conFolios = cortes.filter((c) => Number.isInteger(c.folioHasta));
  if (conFolios.length) {
    const ultimoFolio = Math.max(...conFolios.map((c) => c.folioHasta));
    return ventas.filter((v) => v.estado === "completada" && v.folio > ultimoFolio)
      .reduce((suma, v) => suma + pagosDeVenta(v).efectivo, 0);
  }
  const ultimo = cortes.length ? Math.max(...cortes.map((c) => new Date(c.fecha).getTime())) : 0;
  return ventas.filter((v) => v.estado === "completada" && new Date(v.fecha).getTime() > ultimo)
    .reduce((suma, v) => suma + pagosDeVenta(v).efectivo, 0);
}
function totalLineas(lineas) { return lineas.reduce((s, l) => s + l.cantidad * l.precioCentavos, 0); }
// tipo: "ninguno" | "porcentaje" (valor = porcentaje x100, ej. 10% -> 1000) | "fijo" (valor = centavos)
function calcularDescuento(subtotalCentavos, tipo, valor) {
  if (!Number.isInteger(subtotalCentavos) || subtotalCentavos < 0) return { error: "Subtotal inválido." };
  if (tipo === "ninguno" || !valor) return { descuentoCentavos: 0, totalCentavos: subtotalCentavos };
  if (!Number.isInteger(valor) || valor < 0) return { error: "El descuento no es válido." };
  let descuento;
  if (tipo === "porcentaje") {
    if (valor > 10000) return { error: "El descuento no puede pasar del 100%." };
    descuento = Math.round(subtotalCentavos * valor / 10000);
  } else if (tipo === "fijo") {
    descuento = valor;
  } else return { error: "Tipo de descuento inválido." };
  if (descuento > subtotalCentavos) return { error: "El descuento no puede ser mayor que el subtotal." };
  // Redondeo del total con descuento: al peso más cercano, pero los
  // múltiplos de $0.50 se quedan como están (13.49→13, 13.50→13.50, 13.51→14).
  let total = subtotalCentavos - descuento;
  if (total % 100 !== 50) total = Math.round(total / 100) * 100;
  if (total > subtotalCentavos) total = subtotalCentavos;
  if (total < 0) total = 0;
  return { descuentoCentavos: subtotalCentavos - total, totalCentavos: total };
}
function normalizarCodigo(codigo) {
  const limpio = String(codigo || "").trim().toLowerCase();
  // Un solo campo: "001", "01" y "1" son el mismo código numérico.
  return /^\d+$/.test(limpio) ? (limpio.replace(/^0+/, "") || "0") : limpio;
}
function buscarPorCodigo(productos, codigo) {
  const buscado = normalizarCodigo(codigo);
  if (!buscado) return null;
  return productos.find((p) => normalizarCodigo(p.codigo) === buscado) || null;
}
function aplicarPago(total, capturado) {
  const electronico = capturado.transferencia + capturado.tarjeta;
  const sobraElectronico = Math.max(electronico - total, 0);
  const faltaAntesEfectivo = Math.max(total - electronico, 0);
  const efectivoAplicado = Math.min(capturado.efectivo, faltaAntesEfectivo);
  return {
    pagos: { efectivo: efectivoAplicado, transferencia: capturado.transferencia, tarjeta: capturado.tarjeta },
    recibido: efectivoAplicado > 0 ? capturado.efectivo : null,
    cambio: efectivoAplicado > 0 ? capturado.efectivo - efectivoAplicado : null,
    falta: faltaAntesEfectivo - efectivoAplicado,
    efectivoNoNecesario: faltaAntesEfectivo === 0 ? capturado.efectivo : 0,
    sobraElectronico
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { dinero, parsePesos, validarEstado, estadoInicial, totalLineas, pagosDeVenta, etiquetaPago, aplicarPago, esperadoEfectivoDesde, calcularDescuento, buscarPorCodigo, normalizarCodigo };
}

if (typeof document !== "undefined") {
  let estado = cargar();
  let carrito = new Map();
  let ventaTicket = null;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hoyClave = (f = new Date()) => f.getFullYear() + "-" + String(f.getMonth() + 1).padStart(2, "0") + "-" + String(f.getDate()).padStart(2, "0");
  const ventasHoy = () => estado.ventas.filter((v) => hoyClave(new Date(v.fecha)) === hoyClave());
  const completadasHoy = () => ventasHoy().filter((v) => v.estado === "completada");

  let ultimaCadena = localStorage.getItem(CLAVE);
  let avisoDatosInvalidos = false;
  function cargar() {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return estadoInicial();
    try {
      const guardado = JSON.parse(crudo);
      if (guardado && !validarEstado(guardado)) return guardado;
    } catch (_) { /* se conserva abajo */ }
    // Nunca sobrescribir en silencio: el dato crudo queda respaldado aparte.
    try { localStorage.setItem(CLAVE + "Invalido", crudo); } catch (_) {}
    avisoDatosInvalidos = true;
    return estadoInicial();
  }
  function guardar() {
    try {
      const actual = localStorage.getItem(CLAVE);
      if (actual !== ultimaCadena) {
        aviso("Otra pestaña guardó datos más nuevos de Invera Caja. Para no pisarlos, esta pestaña se recargará.").then(() => location.reload());
        return false;
      }
      const cadena = JSON.stringify(estado);
      localStorage.setItem(CLAVE, cadena);
      ultimaCadena = cadena;
      return true;
    } catch (_) {
      aviso("No se pudo guardar en este navegador (almacenamiento lleno o bloqueado). No se registró el cambio; exporta un respaldo y libera espacio.");
      return false;
    }
  }
  const fotoEstado = () => JSON.parse(JSON.stringify(estado));
  // Guarda o revierte la mutación completa: la app nunca dice "guardado" si no guardó.
  function guardarORevertir(antes) {
    if (guardar()) return true;
    estado = antes;
    renderTodo();
    return false;
  }
  window.addEventListener("storage", (ev) => {
    if (ev.key === CLAVE && ev.newValue !== ultimaCadena) {
      aviso("Otra pestaña actualizó Invera Caja. Esta pestaña se recargará para trabajar con los datos nuevos.").then(() => location.reload());
    }
  });
  // Avisos con estilo Invera Infinity, en vez del alert/confirm del navegador.
  let resolverAviso = null;
  let colaAvisos = Promise.resolve();
  function mostrarAviso(texto, esConfirmacion) {
    const turno = colaAvisos.then(() => new Promise((resolve) => {
      resolverAviso = resolve;
      $("aviso-texto").textContent = texto;
      $("aviso-cancelar").hidden = !esConfirmacion;
      $("aviso-aceptar").textContent = esConfirmacion ? "Sí, continuar" : "Aceptar";
      $("aviso-modal").hidden = false;
      $("aviso-aceptar").focus();
    }));
    colaAvisos = turno.catch(() => {});
    return turno;
  }
  const aviso = (texto) => mostrarAviso(texto, false);
  const confirmar = (texto) => mostrarAviso(texto, true);
  function cerrarAviso(valor) {
    $("aviso-modal").hidden = true;
    if (resolverAviso) { resolverAviso(valor); resolverAviso = null; }
  }
  $("aviso-aceptar").addEventListener("click", () => cerrarAviso(true));
  $("aviso-cancelar").addEventListener("click", () => cerrarAviso(false));
  function producto(id) { return estado.productos.find((p) => p.id === id); }
  function lineasCarrito() {
    return [...carrito.entries()].map(([id, item]) => ({ productoId: id, nombre: item.nombre, cantidad: item.cantidad, precioCentavos: item.precioCentavos }));
  }
  const enCarrito = (id) => (carrito.get(id) || {}).cantidad || 0;

  function renderProductosCobro() {
    const q = $("buscar-producto").value.trim().toLowerCase();
    const lista = estado.productos.filter((p) => p.activo && (!q || p.nombre.toLowerCase().includes(q) || (p.codigo || "").toLowerCase().includes(q)));
    $("rejilla-productos").innerHTML = lista.length ? lista.map((p) => {
      const enCarritoCant = enCarrito(p.id);
      const sinExistencia = p.existencia <= 0;
      const alMaximo = !sinExistencia && enCarritoCant >= p.existencia;
      return `
      <button type="button" class="product ${p.existencia <= p.minimo ? "low" : ""}" data-agregar="${esc(p.id)}" ${sinExistencia || alMaximo ? "disabled" : ""}>
        <strong>${esc(p.nombre)}</strong><span class="price">${dinero(p.precioCentavos)}</span>
        <small>${p.codigo ? "Código " + esc(p.codigo) + " · " : ""}Existencia: ${p.existencia}${sinExistencia ? " · 🚫 sin existencia" : alMaximo ? " · máximo en carrito" : p.existencia <= p.minimo ? " · ⚠️ bajo" : ""}</small>
      </button>`;
    }).join("") : '<p class="empty">No hay productos que coincidan. Agrega uno en la pestaña Productos.</p>';
    document.querySelectorAll("[data-agregar]").forEach((b) => b.addEventListener("click", () => agregar(b.dataset.agregar)));
  }
  function agregar(id) {
    const p = producto(id); if (!p || !p.activo) return aviso("Ese producto está inactivo y no se puede cobrar.");
    const actual = enCarrito(id);
    if (actual + 1 > 100000) return aviso("Una línea no puede pasar de 100,000 unidades.");
    if (actual + 1 > p.existencia) return aviso(`No hay existencia suficiente de “${p.nombre}”: quedan ${Math.max(p.existencia, 0)} y ya llevas ${actual} en el carrito. Sin existencia no se vende.`);
    const item = carrito.get(id) || { cantidad: 0, precioCentavos: p.precioCentavos, nombre: p.nombre };
    item.cantidad = actual + 1; carrito.set(id, item); renderProductosCobro(); renderCarrito();
  }
  function descuentoActual() {
    const subtotal = totalLineas(lineasCarrito());
    const tipo = $("descuento-tipo").value;
    const texto = $("descuento-valor").value.trim();
    if (tipo === "ninguno" || !texto) return { subtotalCentavos: subtotal, descuentoCentavos: 0, totalCentavos: subtotal };
    const valor = parsePesos(texto);
    if (valor === null) return { subtotalCentavos: subtotal, error: "El descuento no es válido." };
    const r = calcularDescuento(subtotal, tipo, valor);
    return { subtotalCentavos: subtotal, ...r };
  }
  function renderCarrito() {
    const lineas = lineasCarrito();
    $("carrito-lineas").innerHTML = lineas.length ? lineas.map((l) => `
      <div class="line"><div><strong>${esc(l.nombre)}</strong><small>${dinero(l.precioCentavos)} c/u</small>
      <button type="button" class="remove" data-quitar="${esc(l.productoId)}">Quitar</button></div>
      <div><div class="qty"><button type="button" data-menos="${esc(l.productoId)}" aria-label="Quitar uno">−</button><strong>${l.cantidad}</strong><button type="button" data-mas="${esc(l.productoId)}" aria-label="Agregar uno">+</button></div>
      <div class="line-total">${dinero(l.cantidad * l.precioCentavos)}</div></div></div>`).join("")
      : '<p class="empty">Toca un producto para empezar el cobro.</p>';
    const d = descuentoActual();
    $("carrito-subtotal").textContent = dinero(d.subtotalCentavos);
    $("carrito-descuento").textContent = d.error ? "⚠️" : "-" + dinero(d.descuentoCentavos);
    $("carrito-total").textContent = d.error ? "—" : dinero(d.totalCentavos);
    document.querySelectorAll("[data-mas]").forEach((b) => b.addEventListener("click", () => agregar(b.dataset.mas)));
    document.querySelectorAll("[data-menos]").forEach((b) => b.addEventListener("click", () => {
      const item = carrito.get(b.dataset.menos); const n = (item ? item.cantidad : 0) - 1;
      if (n <= 0) carrito.delete(b.dataset.menos); else { item.cantidad = n; carrito.set(b.dataset.menos, item); }
      renderProductosCobro(); renderCarrito();
    }));
    document.querySelectorAll("[data-quitar]").forEach((b) => b.addEventListener("click", () => { carrito.delete(b.dataset.quitar); renderProductosCobro(); renderCarrito(); }));
    actualizarCambio();
  }
  function pagosCapturados() {
    const pagos = {};
    for (const m of Object.keys(METODOS)) {
      const texto = $("pago-" + m + "-monto").value.trim();
      pagos[m] = texto ? parsePesos(texto) : 0;
    }
    return pagos;
  }
  function actualizarCambio() {
    const d = descuentoActual();
    const total = d.error ? 0 : d.totalCentavos;
    const capturado = pagosCapturados();
    const invalido = Object.values(capturado).some((v) => v === null);
    const r = invalido ? null : aplicarPago(total, capturado);
    $("pago-estado").innerHTML = d.error ? `<strong style="color:var(--danger)">${esc(d.error)}</strong>`
      : invalido ? 'Revisa los montos: <strong style="color:var(--danger)">hay un monto inválido</strong>'
      : r.sobraElectronico > 0 ? `Transferencia/tarjeta se pasa por: <strong id="pago-falta" style="color:var(--danger)">${dinero(r.sobraElectronico)}</strong>`
      : r.efectivoNoNecesario > 0 ? `Ese efectivo no se necesita: <strong id="pago-falta" style="color:var(--danger)">devuelve ${dinero(r.efectivoNoNecesario)} completos</strong> y borra el campo de efectivo entregado`
      : r.falta > 0 ? `Falta por pagar: <strong id="pago-falta" style="color:var(--danger)">${dinero(r.falta)}</strong>`
      : total > 0 ? `Pago completo: <strong id="pago-falta" style="color:var(--ok)">cuadra exacto ✅</strong>${r.pagos.efectivo > 0 ? ` · se aplican ${dinero(r.pagos.efectivo)} en efectivo` : ""}`
      : 'Falta por pagar: <strong id="pago-falta">$0.00</strong>';
    $("cambio").textContent = dinero(r ? (r.cambio || r.efectivoNoNecesario || 0) : 0);
    $("cambio").style.color = "var(--ok)";
  }
  function confirmarVenta() {
    const lineas = lineasCarrito();
    if (!lineas.length) return aviso("El carrito está vacío, héroe. Agrega al menos un producto.");
    for (const l of lineas) {
      const p = producto(l.productoId);
      if (!p || !p.activo) return aviso(`“${l.nombre}” está inactivo y no se puede cobrar. Quítalo del carrito.`);
      if (l.cantidad > p.existencia) return aviso(`Sin existencia suficiente de “${l.nombre}”. Sin existencia no se vende; revisa el inventario.`);
    }
    const d = descuentoActual();
    if (d.error) return aviso(d.error);
    const subtotal = d.subtotalCentavos, descuento = d.descuentoCentavos, total = d.totalCentavos;
    const capturado = pagosCapturados();
    if (Object.values(capturado).some((v) => v === null)) return aviso("Hay un monto de pago inválido.");
    if (subtotal > 1000000000 || Object.values(capturado).some((v) => v > 1000000000)) return aviso("El monto pasa del tope que la caja puede registrar ($10,000,000.00 MXN). Divide la venta.");
    if (estado.siguienteFolio > 100000000) return aviso("Se alcanzó el tope de folios de esta caja.");
    const r = aplicarPago(total, capturado);
    if (r.efectivoNoNecesario > 0) return aviso(`El total ya está cubierto sin efectivo: devuelve los ${dinero(r.efectivoNoNecesario)} completos y borra el campo de efectivo entregado antes de confirmar.`);
    if (r.sobraElectronico > 0) return aviso(`Transferencia/tarjeta se pasa por ${dinero(r.sobraElectronico)}. Esos montos no dan cambio; ajústalos al total.`);
    if (r.falta > 0) return aviso(`Faltan ${dinero(r.falta)} por pagar.`);
    const pagos = r.pagos, recibido = r.recibido, cambio = r.cambio;
    const usados = Object.keys(METODOS).filter((m) => pagos[m] > 0);
    const venta = { id: "venta-" + Date.now() + "-" + estado.siguienteFolio, folio: estado.siguienteFolio++, fecha: new Date().toISOString(), lineas, subtotalCentavos: subtotal, descuentoCentavos: descuento, totalCentavos: total, metodo: usados.length === 1 ? usados[0] : "mixto", pagos, recibidoCentavos: recibido, cambioCentavos: cambio, estado: "completada" };
    const antes = fotoEstado();
    for (const l of lineas) { const p = producto(l.productoId); if (p) p.existencia -= l.cantidad; }
    estado.ventas.push(venta);
    if (!guardarORevertir(antes)) return;
    carrito.clear(); for (const m of Object.keys(METODOS)) $("pago-" + m + "-monto").value = "";
    $("descuento-tipo").value = "ninguno"; $("descuento-valor").value = "";
    renderTodo(); mostrarTicket(venta);
  }

  function textoTicket(v) {
    const fecha = new Date(v.fecha).toLocaleString("es-MX");
    const lineas = v.lineas.map((l) => `${l.cantidad} × ${l.nombre}  ${dinero(l.cantidad * l.precioCentavos)}`).join("\n");
    const sub = v.subtotalCentavos !== undefined ? v.subtotalCentavos : v.totalCentavos;
    const desc = v.descuentoCentavos || 0;
    return `${estado.negocio}\nTicket #${v.folio} · ${fecha}\n${lineas}\nSubtotal: ${dinero(sub)}${desc > 0 ? `\nDescuento: -${dinero(desc)}` : ""}\nTotal: ${dinero(v.totalCentavos)}\nPago: ${etiquetaPago(v)}${pagosDeVenta(v).efectivo > 0 ? `\nRecibido: ${dinero(v.recibidoCentavos)}\nCambio: ${dinero(v.cambioCentavos)}` : ""}${v.estado === "cancelada" ? "\nVENTA CANCELADA" : ""}\n${estado.mensajeTicket}`;
  }
  // Ticket como imagen PNG para compartir (WhatsApp) o guardar.
  function imagenTicket(v) {
    const filas = [];
    v.lineas.forEach((l) => filas.push([`${l.cantidad} × ${l.nombre}`, dinero(l.cantidad * l.precioCentavos)]));
    filas.push(["Subtotal", dinero(v.subtotalCentavos !== undefined ? v.subtotalCentavos : v.totalCentavos)]);
    if ((v.descuentoCentavos || 0) > 0) filas.push(["Descuento", "-" + dinero(v.descuentoCentavos)]);
    filas.push(["Total", dinero(v.totalCentavos), true]);
    Object.keys(METODOS).filter((m) => pagosDeVenta(v)[m] > 0).forEach((m) => filas.push([METODOS[m], dinero(pagosDeVenta(v)[m])]));
    if (pagosDeVenta(v).efectivo > 0) { filas.push(["Recibido", dinero(v.recibidoCentavos)]); filas.push(["Cambio", dinero(v.cambioCentavos), true]); }
    const c = document.createElement("canvas");
    c.width = 640; c.height = 300 + filas.length * 42 + 90;
    const x = c.getContext("2d");
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#111111"; x.textAlign = "center";
    const ajustar = (texto, maxAncho) => {
      const chars = Array.from(String(texto));
      if (x.measureText(texto).width <= maxAncho) return texto;
      while (chars.length && x.measureText(chars.join("") + "…").width > maxAncho) chars.pop();
      return chars.join("") + "…";
    };
    x.font = "bold 40px monospace"; x.fillText(ajustar(estado.negocio, 560), 320, 64);
    x.font = "26px monospace";
    x.fillText(`Ticket #${v.folio}`, 320, 108);
    x.fillText(new Date(v.fecha).toLocaleString("es-MX"), 320, 144);
    const linea = (y) => { x.save(); x.setLineDash([6, 6]); x.beginPath(); x.moveTo(36, y); x.lineTo(604, y); x.strokeStyle = "#888"; x.stroke(); x.restore(); };
    linea(172);
    let y = 216;
    filas.forEach(([izq, der, fuerte]) => {
      x.font = `${fuerte ? "bold " : ""}27px monospace`;
      x.textAlign = "right"; x.fillText(der, 600, y);
      const anchoDer = x.measureText(der).width;
      x.textAlign = "left"; x.fillText(ajustar(izq, 600 - 40 - anchoDer - 18), 40, y);
      y += 42;
    });
    linea(y - 24);
    x.textAlign = "center"; x.font = "26px monospace";
    if (v.estado === "cancelada") { x.fillStyle = "#b00020"; x.font = "bold 28px monospace"; x.fillText("VENTA CANCELADA", 320, y + 22); y += 42; x.fillStyle = "#111111"; x.font = "26px monospace"; }
    x.fillText(ajustar(estado.mensajeTicket, 560), 320, y + 22);
    return new Promise((resolve) => c.toBlob(resolve, "image/png"));
  }
  function mostrarTicket(v) {
    ventaTicket = v;
    $("ticket").innerHTML = `<h2>${esc(estado.negocio)}</h2><p class="center">Ticket #${v.folio}<br>${esc(new Date(v.fecha).toLocaleString("es-MX"))}</p><hr>
      ${v.lineas.map((l) => `<div class="ticket-row"><span>${l.cantidad} × ${esc(l.nombre)}</span><strong>${dinero(l.cantidad * l.precioCentavos)}</strong></div>`).join("")}<hr>
      <div class="ticket-row"><span>Subtotal</span><span>${dinero(v.subtotalCentavos !== undefined ? v.subtotalCentavos : v.totalCentavos)}</span></div>
      ${(v.descuentoCentavos || 0) > 0 ? `<div class="ticket-row"><span>Descuento</span><span>-${dinero(v.descuentoCentavos)}</span></div>` : ""}
      <div class="ticket-row"><span>Total</span><strong>${dinero(v.totalCentavos)}</strong></div>
      ${Object.keys(METODOS).filter((m) => pagosDeVenta(v)[m] > 0).map((m) => `<div class="ticket-row"><span>${METODOS[m]}</span><span>${dinero(pagosDeVenta(v)[m])}</span></div>`).join("")}
      ${pagosDeVenta(v).efectivo > 0 ? `<div class="ticket-row"><span>Recibido</span><span>${dinero(v.recibidoCentavos)}</span></div><div class="ticket-row"><span>Cambio</span><strong>${dinero(v.cambioCentavos)}</strong></div>` : ""}
      ${v.estado === "cancelada" ? '<p class="center"><strong>VENTA CANCELADA</strong></p>' : ""}
      <hr><p class="center">${esc(estado.mensajeTicket)}</p>`;
    $("ticket-modal").hidden = false;
  }

  function renderProductos() {
    $("lista-productos").innerHTML = estado.productos.length ? estado.productos.map((p) => `
      <div class="item"><div><strong>${esc(p.nombre)}</strong> ${p.activo ? "" : '<span class="pill cancel">Inactivo</span>'} ${p.existencia <= p.minimo ? '<span class="pill low">Existencia baja</span>' : ""}
      <small>${p.codigo ? "Código " + esc(p.codigo) + " · " : ""}${dinero(p.precioCentavos)} · Existencia ${p.existencia} · Mínimo ${p.minimo}${p.costoCentavos !== null ? " · Costo " + dinero(p.costoCentavos) : ""}</small></div>
      <div class="item-actions"><button type="button" class="small-btn" data-editar="${esc(p.id)}">Editar</button>
      <button type="button" class="small-btn" data-activar="${esc(p.id)}">${p.activo ? "Desactivar" : "Activar"}</button></div></div>`).join("")
      : '<p class="empty">Todavía no hay productos.</p>';
    document.querySelectorAll("[data-editar]").forEach((b) => b.addEventListener("click", () => editarProducto(b.dataset.editar)));
    document.querySelectorAll("[data-activar]").forEach((b) => b.addEventListener("click", () => {
      const antes = fotoEstado();
      const p = producto(b.dataset.activar); p.activo = !p.activo;
      const quitado = !p.activo && carrito.delete(p.id);
      if (!guardarORevertir(antes)) return;
      if (quitado) aviso(`“${p.nombre}” se desactivó y se quitó del carrito.`);
      renderTodo();
    }));
  }
  function editarProducto(id) {
    const p = producto(id); if (!p) return;
    $("producto-id").value = p.id; $("producto-nombre").value = p.nombre; $("producto-codigo").value = p.codigo || "";
    $("producto-precio").value = (p.precioCentavos / 100).toFixed(2);
    $("producto-costo").value = p.costoCentavos === null ? "" : (p.costoCentavos / 100).toFixed(2);
    $("producto-existencia").value = p.existencia; $("producto-minimo").value = p.minimo;
    $("cancelar-edicion").hidden = false; $("producto-nombre").focus();
  }
  function limpiarFormProducto() { $("form-producto").reset(); $("producto-id").value = ""; $("producto-existencia").value = 0; $("producto-minimo").value = 3; $("cancelar-edicion").hidden = true; }

  function renderVentas() {
    const hoy = ventasHoy(), ok = completadasHoy();
    const total = ok.reduce((s, v) => s + v.totalCentavos, 0);
    const efectivo = ok.reduce((s, v) => s + pagosDeVenta(v).efectivo, 0);
    $("stat-total").textContent = dinero(total); $("stat-ventas").textContent = ok.length;
    $("stat-promedio").textContent = dinero(ok.length ? Math.round(total / ok.length) : 0);
    $("stat-efectivo").textContent = dinero(efectivo); $("corte-esperado").textContent = dinero(esperadoEfectivo());
    $("desglose-metodos").innerHTML = Object.keys(METODOS).map((m) => {
      const suma = ok.reduce((s, v) => s + pagosDeVenta(v)[m], 0);
      return `<div class="item"><span>${METODOS[m]}</span><strong>${dinero(suma)}</strong></div>`;
    }).join("");
    $("lista-ventas").innerHTML = hoy.length ? [...hoy].reverse().map((v) => `
      <div class="item"><div><strong>Ticket #${v.folio} · ${dinero(v.totalCentavos)}</strong> ${v.estado === "cancelada" ? '<span class="pill cancel">Cancelada</span>' : ""}
      <small>${esc(new Date(v.fecha).toLocaleTimeString("es-MX"))} · ${esc(etiquetaPago(v))}${(v.descuentoCentavos || 0) > 0 ? " · Descuento -" + dinero(v.descuentoCentavos) : ""} · ${v.lineas.reduce((s, l) => s + l.cantidad, 0)} producto(s)</small></div>
      <div class="item-actions"><button type="button" class="small-btn" data-ticket="${esc(v.id)}">Ticket</button>
      ${v.estado === "completada" ? `<button type="button" class="small-btn danger" data-cancelar="${esc(v.id)}">Cancelar</button>` : ""}</div></div>`).join("")
      : '<p class="empty">Aún no hay ventas hoy. La caja espera su primera misión.</p>';
    document.querySelectorAll("[data-ticket]").forEach((b) => b.addEventListener("click", () => mostrarTicket(estado.ventas.find((v) => v.id === b.dataset.ticket))));
    document.querySelectorAll("[data-cancelar]").forEach((b) => b.addEventListener("click", () => cancelarVenta(b.dataset.cancelar)));
    $("lista-cortes").innerHTML = estado.cortes.length ? [...estado.cortes].reverse().slice(0, 10).map((c) => `
      <div class="item"><div><strong>${esc(new Date(c.fecha).toLocaleString("es-MX"))}</strong><small>Esperado ${dinero(c.esperadoCentavos)} · Contado ${dinero(c.contadoCentavos)}${c.folioDesde ? ` · Folios ${c.folioDesde}–${c.folioHasta}` : ""}${c.nota ? " · " + esc(c.nota) : ""}</small></div>
      <strong style="color:${c.diferenciaCentavos === 0 ? "var(--ok)" : "var(--danger)"}">${dinero(c.diferenciaCentavos)}</strong></div>`).join("")
      : '<p class="empty">Sin cortes guardados.</p>';
    actualizarDiferenciaCorte();
  }
  async function cancelarVenta(id) {
    const v = estado.ventas.find((x) => x.id === id);
    if (!v || v.estado !== "completada") return;
    const yaCortada = estado.cortes.some((c) => Number.isInteger(c.folioHasta) ? v.folio <= c.folioHasta : new Date(c.fecha).getTime() >= new Date(v.fecha).getTime());
    if (!(await confirmar(`¿Cancelar el ticket #${v.folio} por ${dinero(v.totalCentavos)}? El inventario regresará y la venta quedará marcada como cancelada.${yaCortada ? " Ojo: esta venta ya entró en un corte guardado; ese corte no cambia y la diferencia se verá en el próximo conteo." : ""}`))) return;
    const antes = fotoEstado();
    for (const l of v.lineas) { const p = producto(l.productoId); if (p) p.existencia += l.cantidad; }
    v.estado = "cancelada";
    if (guardarORevertir(antes)) renderTodo();
  }
  function esperadoEfectivo() { return esperadoEfectivoDesde(estado.ventas, estado.cortes); }
  function actualizarDiferenciaCorte() {
    const contado = parsePesos($("corte-contado").value);
    const dif = contado === null ? 0 : contado - esperadoEfectivo();
    $("corte-diferencia").textContent = dinero(dif);
    $("corte-diferencia").style.color = dif === 0 ? "var(--ok)" : "var(--danger)";
  }
  function descargar(nombre, texto) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
    a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function exportarRespaldo(prefijo = "invera-caja-respaldo") {
    descargar(`${prefijo}-${hoyClave()}.json`, JSON.stringify({ app: "Invera Caja", exportado: new Date().toISOString(), estado }, null, 2));
  }
  function renderAjustes() { $("ajuste-negocio").value = estado.negocio; $("ajuste-mensaje").value = estado.mensajeTicket; }
  function renderTodo() { renderProductosCobro(); renderCarrito(); renderProductos(); renderVentas(); renderAjustes(); }

  document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("is-active", t === tab));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("is-active", p.id === "panel-" + tab.dataset.tab));
  }));
  $("buscar-producto").addEventListener("input", renderProductosCobro);
  for (const m of Object.keys(METODOS)) $("pago-" + m + "-monto").addEventListener("input", actualizarCambio);
  document.querySelectorAll("[data-todo]").forEach((b) => b.addEventListener("click", () => {
    const d = descuentoActual(); const total = d.error ? 0 : d.totalCentavos;
    for (const m of Object.keys(METODOS)) $("pago-" + m + "-monto").value = m === b.dataset.todo && total > 0 ? (total / 100).toFixed(2) : "";
    actualizarCambio();
  }));
  $("confirmar-venta").addEventListener("click", confirmarVenta);
  $("vaciar-carrito").addEventListener("click", () => { carrito.clear(); $("descuento-tipo").value = "ninguno"; $("descuento-valor").value = ""; renderProductosCobro(); renderCarrito(); });
  $("descuento-tipo").addEventListener("change", renderCarrito);
  $("descuento-valor").addEventListener("input", renderCarrito);
  $("cerrar-ticket").addEventListener("click", () => { $("ticket-modal").hidden = true; });
  $("imprimir-ticket").addEventListener("click", () => window.print());
  $("compartir-ticket").addEventListener("click", async () => {
    if (!ventaTicket) return;
    const blob = await imagenTicket(ventaTicket);
    const archivo = new File([blob], `ticket-${ventaTicket.folio}.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo], title: `Ticket #${ventaTicket.folio}` }); return; } catch (_) { return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = archivo.name; a.click();
    URL.revokeObjectURL(a.href);
    aviso("Tu navegador no permite compartir la imagen directo: se descargó el ticket como PNG para que lo adjuntes en WhatsApp.");
  });
  $("form-producto").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const precio = parsePesos($("producto-precio").value);
    const costoTexto = $("producto-costo").value.trim();
    const costo = costoTexto ? parsePesos(costoTexto) : null;
    const existencia = Number($("producto-existencia").value), minimo = Number($("producto-minimo").value);
    if (precio === null || precio <= 0) return aviso("El precio debe ser mayor que cero.");
    if (precio > 100000000) return aviso("El precio no puede pasar de $1,000,000.00 MXN.");
    if (costoTexto && costo === null) return aviso("El costo no es válido.");
    if (costo !== null && costo > 100000000) return aviso("El costo no puede pasar de $1,000,000.00 MXN.");
    if (!Number.isInteger(existencia) || existencia < 0 || !Number.isInteger(minimo) || minimo < 0) return aviso("Existencia y mínimo deben ser números enteros y no pueden ser negativos.");
    if (existencia > 1000000 || minimo > 1000000) return aviso("Existencia y mínimo no pueden pasar de 1,000,000.");
    const codigoCrudo = $("producto-codigo").value.trim();
    if (codigoCrudo.length > 40) return aviso("El código / código de barras no puede pasar de 40 caracteres.");
    const codigoNuevo = normalizarCodigo(codigoCrudo);
    if (codigoNuevo && estado.productos.some((p) => p.id !== $("producto-id").value && normalizarCodigo(p.codigo) === codigoNuevo)) return aviso("Ya hay otro producto con ese código. El código debe ser único.");
    const id = $("producto-id").value;
    const datos = { nombre: $("producto-nombre").value.trim(), codigo: codigoCrudo, precioCentavos: precio, costoCentavos: costo, existencia, minimo };
    if (!datos.nombre) return aviso("El producto necesita nombre.");
    if (datos.nombre.length > 80) return aviso("El nombre no puede pasar de 80 caracteres.");
    if (id && !producto(id)) { limpiarFormProducto(); return aviso("Ese producto ya no existe (pudo borrarse o importarse un respaldo). No se guardó nada; vuelve a capturarlo si lo necesitas."); }
    const antes = fotoEstado();
    if (id) Object.assign(producto(id), datos);
    else estado.productos.push({ id: "producto-" + Date.now(), activo: true, ...datos });
    if (!guardarORevertir(antes)) return;
    codigoNoEncontrado = ""; $("codigo-aviso").textContent = ""; $("alta-desde-codigo").hidden = true;
    limpiarFormProducto(); renderTodo();
  });
  $("cancelar-edicion").addEventListener("click", limpiarFormProducto);
  $("borrar-ejemplos").addEventListener("click", async () => {
    if (!(await confirmar("¿Borrar los productos de ejemplo? Tus productos propios no se tocan."))) return;
    const antes = fotoEstado();
    estado.productos = estado.productos.filter((p) => !p.id.startsWith("ejemplo-"));
    for (const id of [...carrito.keys()]) if (!producto(id)) carrito.delete(id);
    if (!guardarORevertir(antes)) return;
    if ($("producto-id").value && !producto($("producto-id").value)) limpiarFormProducto();
    renderTodo();
  });
  $("corte-contado").addEventListener("input", actualizarDiferenciaCorte);
  $("form-corte").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const contado = parsePesos($("corte-contado").value);
    if (contado === null) return aviso("Escribe el efectivo contado.");
    if (contado > 1000000000) return aviso("El efectivo contado no puede pasar de $10,000,000.00 MXN.");
    if ($("corte-nota").value.trim().length > 120) return aviso("La nota del corte no puede pasar de 120 caracteres.");
    const esperado = esperadoEfectivo();
    const conFolios = estado.cortes.filter((c) => Number.isInteger(c.folioHasta));
    const ultimoFolio = conFolios.length ? Math.max(...conFolios.map((c) => c.folioHasta)) : 0;
    const delTramo = estado.ventas.filter((v) => v.folio > ultimoFolio);
    const folioDesde = ultimoFolio + 1;
    const folioHasta = delTramo.length ? Math.max(...delTramo.map((v) => v.folio)) : ultimoFolio;
    const antes = fotoEstado();
    estado.cortes.push({ id: "corte-" + Date.now(), fecha: new Date().toISOString(), esperadoCentavos: esperado, contadoCentavos: contado, diferenciaCentavos: contado - esperado, nota: $("corte-nota").value.trim(), folioDesde, folioHasta });
    if (!guardarORevertir(antes)) return;
    $("form-corte").reset(); renderVentas(); aviso("Corte guardado. La caja ha hablado.");
  });
  $("form-ajustes").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const negocio = $("ajuste-negocio").value.trim() || "Mi tienda";
    const mensaje = $("ajuste-mensaje").value.trim();
    if (negocio.length > 80) return aviso("El nombre del negocio no puede pasar de 80 caracteres.");
    if (mensaje.length > 120) return aviso("El mensaje del ticket no puede pasar de 120 caracteres.");
    const antes = fotoEstado();
    estado.negocio = negocio;
    estado.mensajeTicket = mensaje;
    if (!guardarORevertir(antes)) return;
    renderAjustes(); aviso("Ajustes guardados.");
  });
  $("exportar").addEventListener("click", () => { exportarRespaldo(); $("respaldo-estado").textContent = "Respaldo exportado. Guárdalo en un lugar seguro."; });
  $("importar").addEventListener("change", async (ev) => {
    const archivo = ev.target.files[0]; ev.target.value = "";
    if (!archivo) return;
    try {
      const datos = JSON.parse(await archivo.text());
      const nuevo = datos && datos.estado ? datos.estado : datos;
      const error = validarEstado(nuevo);
      if (error) { $("respaldo-estado").textContent = "Importación rechazada: " + error + " Tus datos no cambiaron."; return; }
      const resumen = `Se importarán ${nuevo.productos.length} producto(s), ${nuevo.ventas.length} venta(s) y ${nuevo.cortes.length} corte(s) de “${nuevo.negocio}”. Antes se descargará un respaldo de tus datos actuales. ¿Continuar?`;
      if (!(await confirmar(resumen))) return;
      exportarRespaldo("invera-caja-antes-de-importar");
      const antes = fotoEstado();
      estado = nuevo; carrito.clear();
      if (!guardarORevertir(antes)) { $("respaldo-estado").textContent = "La importación no se guardó; tus datos anteriores siguen intactos."; return; }
      limpiarFormProducto(); renderTodo();
      $("respaldo-estado").textContent = "Respaldo importado correctamente.";
    } catch (_) { $("respaldo-estado").textContent = "Importación rechazada: el archivo no es un respaldo válido. Tus datos no cambiaron."; }
  });

  // --- Código de barras: manual, lector USB (Enter) y cámara (BarcodeDetector) ---
  let codigoNoEncontrado = "";
  let ultimoCodigo = "", ultimoCodigoEn = 0;
  function procesarCodigo(codigo) {
    const limpio = String(codigo || "").trim();
    if (!limpio) return;
    const ahora = Date.now();
    if (limpio === ultimoCodigo && ahora - ultimoCodigoEn < 700) return;
    ultimoCodigo = limpio; ultimoCodigoEn = ahora;
    const encontrado = buscarPorCodigo(estado.productos, limpio);
    if (!encontrado) {
      codigoNoEncontrado = limpio;
      $("codigo-aviso").textContent = `Producto inexistente: el código ${limpio} no está en el inventario. Puedes darlo de alta con ese código.`;
      $("alta-desde-codigo").hidden = false;
      aviso(`Producto inexistente: el código ${limpio} no corresponde a ningún producto. Revisa el código o dalo de alta con el botón de abajo.`);
      return;
    }
    codigoNoEncontrado = "";
    $("alta-desde-codigo").hidden = true;
    if (!encontrado.activo) { $("codigo-aviso").textContent = `“${encontrado.nombre}” está inactivo y no se puede cobrar.`; return; }
    if (enCarrito(encontrado.id) + 1 > encontrado.existencia) {
      $("codigo-aviso").textContent = `Sin existencia suficiente de “${encontrado.nombre}”: quedan ${Math.max(encontrado.existencia, 0)}. Sin existencia no se vende.`;
      return;
    }
    $("codigo-aviso").textContent = `Agregado: ${encontrado.nombre}`;
    agregar(encontrado.id);
  }
  const buscarCodigoManual = () => { procesarCodigo($("codigo-barras").value); $("codigo-barras").value = ""; $("codigo-barras").focus(); };
  $("codigo-barras").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") { ev.preventDefault(); buscarCodigoManual(); }
  });
  $("buscar-codigo").addEventListener("click", buscarCodigoManual);
  $("alta-desde-codigo").addEventListener("click", async () => {
    if ($("producto-id").value && !(await confirmar("Tienes una edición de producto en curso. ¿Descartarla para dar de alta el producto del código?"))) return;
    limpiarFormProducto();
    $("producto-codigo").value = codigoNoEncontrado;
    document.querySelector('[data-tab="productos"]').click();
    $("producto-nombre").focus();
  });
  let streamEscaner = null, escaneando = false, abriendoEscaner = false, generacionEscaner = 0;
  function detenerEscaner() {
    escaneando = false; abriendoEscaner = false; generacionEscaner += 1;
    if (streamEscaner) { streamEscaner.getTracks().forEach((t) => t.stop()); streamEscaner = null; }
    $("escaner-video").srcObject = null;
    $("escaner-modal").hidden = true;
  }
  $("cerrar-escaner").addEventListener("click", detenerEscaner);
  $("escanear").addEventListener("click", async () => {
    if (abriendoEscaner || escaneando) return;
    if (!("BarcodeDetector" in window) || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $("codigo-aviso").textContent = "Este navegador no soporta escaneo con cámara. Escribe el código o usa un lector USB y presiona Enter.";
      $("codigo-barras").focus();
      return;
    }
    abriendoEscaner = true;
    const generacion = ++generacionEscaner;
    try {
      const detector = new BarcodeDetector();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (generacion !== generacionEscaner) { stream.getTracks().forEach((t) => t.stop()); return; }
      streamEscaner = stream;
      $("escaner-modal").hidden = false;
      $("escaner-estado").textContent = "Apunta la cámara al código de barras…";
      const video = $("escaner-video");
      video.srcObject = streamEscaner;
      await video.play();
      escaneando = true; abriendoEscaner = false;
      while (escaneando && generacion === generacionEscaner) {
        const codigos = await detector.detect(video).catch(() => []);
        if (!escaneando || generacion !== generacionEscaner) break;
        if (codigos.length && codigos[0].rawValue) {
          const valor = codigos[0].rawValue;
          detenerEscaner();
          procesarCodigo(valor);
          break;
        }
        await new Promise((r) => setTimeout(r, 250));
      }
    } catch (_) {
      if (generacion !== generacionEscaner) return;
      detenerEscaner();
      $("codigo-aviso").textContent = "No se pudo abrir la cámara (permiso denegado o sin cámara). Escribe el código o usa un lector USB.";
      $("codigo-barras").focus();
    }
  });

  renderTodo();
  if (avisoDatosInvalidos) aviso("Tus datos guardados no pasaron la validación, así que NO se borraron: quedaron respaldados en este navegador y la caja arrancó con productos de ejemplo. Exporta/importa un respaldo válido o avisa a Inveranity antes de seguir cobrando.");
}
