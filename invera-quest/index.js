// Invera Quest — Deuda o Gloria · Nivel 100: Finanzas RPG
// Motor de niveles: curva progresiva de Rimeck dentro de cada fase de riqueza.
// Exponente por fase: suave en Pobre, más exigente desde Junior.

const FASES = [
  { numero: 0, nombre: "Muerto de hambre", min: -Infinity, max: 0, exponente: 2 },
  { numero: 1, nombre: "Pobre", min: 0, max: 100000, exponente: 2 },
  { numero: 2, nombre: "Junior", min: 100000, max: 1000000, exponente: 1.5 },
  { numero: 3, nombre: "Rico", min: 1000000, max: 10000000, exponente: 1.5 },
  { numero: 4, nombre: "Magnate", min: 10000000, max: 1000000000, exponente: 1.5 },
];

const MENSAJES = {
  0: [
    "Debes hasta el aire que respiras 💸. Pero toda leyenda empieza en el hoyo.",
    "Tu alcancía está de huelga 🙄. A registrar gastos, héroe.",
    "Necesitas pedir prestado para pagar los préstamos que pediste 😵. Sal de ahí, un peso a la vez.",
    "Hasta el cajero automático llora cuando te ve 😭. Hoy empieza la remontada.",
  ],
  1: [
    "Podrías comprarte un chicle… pero sin azúcar 😅. Sigue sumando.",
    "¡Wow! Ya lograste comprar unos tacos de canasta 🌮. El siguiente nivel te espera.",
    "Tu billetera es básicamente una hoja de papel 📄. A darle peso.",
    "Cada centavo cuenta… y tú ya tienes algunos 😅.",
  ],
  2: [
    "Tienes para el Netflix… ¡pero sin compartir cuenta! 🍿",
    "Subiste de nivel: ahora no eres pobre, eres ‘aspiracionista’ ✨.",
    "Puedes pagar la renta sin vender órganos 😅. Vas bien.",
    "Tu ahorro empieza a tener dignidad 🏅.",
  ],
  3: [
    "Eres oficialmente el primo rico de las reuniones familiares 💼.",
    "Nivel rico desbloqueado: cuidado con los gastos hormiga 🐜💸.",
    "Tu dinero trabaja por ti… aunque tú sigas trabajando 😏.",
    "Hacienda ya te huele 👃💰. Sigue, pero con estrategia.",
  ],
  4: [
    "Warren Buffet pregunta si le das asesorías 📈.",
    "Tu dinero ya se mueve solo 🚀. No lo dejes dormirse.",
    "Nivel magnate: tus lujos ya son tema de conversación 😎.",
    "Puedes empezar a considerar tu retiro anticipado 🏖️.",
  ],
};

const CLAVE = "inveraQuestV1";
const estadoInicial = () => ({
  saldos: { efectivo: 0, debito: 0, inversiones: 0, credito: 0 },
  movimientos: [],
  inversionesActivas: [],
});

function cargarEstado() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    if (guardado && guardado.saldos && Array.isArray(guardado.movimientos)) return guardado;
  } catch (e) { /* estado corrupto: se reinicia */ }
  return estadoInicial();
}

let estado = cargarEstado();

function guardarEstado() {
  localStorage.setItem(CLAVE, JSON.stringify(estado));
}

function patrimonioNeto(saldos) {
  return saldos.efectivo + saldos.debito + saldos.inversiones - saldos.credito;
}

// Devuelve fase, nivel (1-100 dentro de la fase; negativo en Fase 0),
// progreso 0-1 hacia el siguiente nivel y cuánto falta en dinero.
function calcularProgreso(neto) {
  if (neto <= 0) {
    const deuda = Math.abs(neto);
    // Escala logarítmica hasta Nivel -300: cada x10 de deuda baja 50 niveles.
    const nivel = neto === 0 ? 0 : -Math.min(300, Math.max(1, Math.ceil(50 * Math.log10(1 + deuda / 100))));
    return {
      fase: FASES[0], nivel,
      progreso: Math.min(1, Math.abs(nivel) / 300),
      falta: deuda + 0.01, meta: "salir de la Fase 0",
    };
  }
  const fase = FASES.find((f) => neto > f.min && neto <= f.max) || FASES[FASES.length - 1];
  const fraccion = Math.min(1, (neto - fase.min) / (fase.max - fase.min));
  const nivel = Math.min(100, 1 + Math.floor(99 * Math.pow(fraccion, 1 / fase.exponente)));
  let falta = null, meta = null, progreso = 1;
  if (nivel < 100) {
    const umbralSiguiente = fase.min + (fase.max - fase.min) * Math.pow(nivel / 99, fase.exponente);
    const umbralActual = fase.min + (fase.max - fase.min) * Math.pow((nivel - 1) / 99, fase.exponente);
    falta = Math.max(0, Math.ceil((umbralSiguiente - neto) * 100) / 100);
    meta = `el nivel ${nivel + 1}`;
    progreso = Math.min(1, Math.max(0, (neto - umbralActual) / (umbralSiguiente - umbralActual)));
  } else if (fase.numero < 4) {
    falta = fase.max + 0.01 - neto;
    meta = `ascender a la Fase ${fase.numero + 1} · ${FASES[fase.numero + 1].nombre}`;
  }
  return { fase, nivel, progreso, falta, meta };
}

const formato = new Intl.NumberFormat("es-MX", {
  style: "currency", currency: "MXN", maximumFractionDigits: 2,
});
const $ = (id) => document.getElementById(id);
let ultimoMensaje = "";

function mensajePara(faseNumero) {
  const lista = MENSAJES[faseNumero];
  let mensaje = lista[Math.floor(Math.random() * lista.length)];
  if (mensaje === ultimoMensaje && lista.length > 1) {
    mensaje = lista[(lista.indexOf(mensaje) + 1) % lista.length];
  }
  ultimoMensaje = mensaje;
  return mensaje;
}

function render(nuevoMensaje = false) {
  const neto = patrimonioNeto(estado.saldos);
  const { fase, nivel, progreso, falta, meta } = calcularProgreso(neto);
  $("faseNombre").textContent = `Fase ${fase.numero} · ${fase.nombre}`;
  $("nivelNumero").textContent = `Nivel ${nivel}`;
  $("patrimonioNeto").textContent = formato.format(neto);
  $("barraProgreso").style.width = `${Math.round(progreso * 100)}%`;
  $("siguienteNivel").textContent = falta === null
    ? "Nivel máximo de Magnate. El reino es tuyo 👑"
    : `Te faltan ${formato.format(falta)} para ${meta}`;
  $("nivelNumero").classList.toggle("en-rojo", nivel < 0);
  $("patrimonioNeto").classList.toggle("en-rojo", neto < 0);
  if (nivel <= -300) {
    $("mensajeSarcastico").textContent = "Ruina total 💀 Reiníciate cambiando de nombre.";
  } else if (nuevoMensaje || !$("mensajeSarcastico").textContent) {
    $("mensajeSarcastico").textContent = mensajePara(fase.numero);
  }
  $("saldoEfectivo").textContent = formato.format(estado.saldos.efectivo);
  $("saldoDebito").textContent = formato.format(estado.saldos.debito);
  $("saldoInversiones").textContent = formato.format(estado.saldos.inversiones);
  $("saldoCredito").textContent = formato.format(estado.saldos.credito);

  const lista = $("listaHistorial");
  lista.innerHTML = "";
  $("historialVacio").style.display = estado.movimientos.length ? "none" : "block";
  [...estado.movimientos].reverse().forEach((mov) => {
    const li = document.createElement("li");
    const signo = mov.tipo === "ingreso" ? "+" : "−";
    const clase = mov.tipo === "ingreso" ? "positivo" : "negativo";
    const nombres = { efectivo: "Efectivo", debito: "Débito", inversiones: "Inversiones", credito: "Crédito" };
    const titulo = document.createElement("strong");
    titulo.textContent = mov.nota || (mov.tipo === "ingreso" ? "Ingreso" : "Gasto");
    li.innerHTML = `<div></div>
      <span class="monto ${clase}">${signo}${formato.format(mov.monto)}</span>`;
    li.querySelector("div").append(titulo, document.createElement("small"));
    li.querySelector("small").textContent = `${nombres[mov.categoria]} · ${new Date(mov.fecha).toLocaleDateString("es-MX")}`;
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "borrar";
    boton.textContent = "Borrar";
    boton.addEventListener("click", () => borrarMovimiento(mov.id));
    li.appendChild(boton);
    lista.appendChild(li);
  });

  $("mapaFases").innerHTML = FASES.map((f) => {
    const rango = f.numero === 0
      ? "$0 o menos · niveles negativos hasta -300 según tu deuda"
      : `Más de ${formato.format(f.min)} y hasta ${formato.format(f.max)} · 100 niveles`;
    return `<div class="fase-mapa ${f.numero === fase.numero ? "actual" : ""}">
      <strong>Fase ${f.numero} · ${f.nombre}${f.numero === fase.numero ? " ← estás aquí" : ""}</strong>
      <span>${rango}</span></div>`;
  }).join("");
}

function aplicarMovimiento(mov, revertir = false) {
  const factor = revertir ? -1 : 1;
  if (mov.categoria === "credito") {
    // Gasto a crédito = más deuda; ingreso a crédito = pago de deuda.
    estado.saldos.credito += factor * (mov.tipo === "gasto" ? mov.monto : -mov.monto);
  } else {
    estado.saldos[mov.categoria] += factor * (mov.tipo === "ingreso" ? mov.monto : -mov.monto);
  }
}

function borrarMovimiento(id) {
  const mov = estado.movimientos.find((m) => m.id === id);
  if (mov && mov.inversionId && (estado.inversionesActivas || []).some((i) => i.id === mov.inversionId)) {
    alert("Este movimiento pertenece a una inversión activa. Usa Retirar en la pestaña Inversiones para que todo cuadre.");
    return;
  }
  const indice = estado.movimientos.findIndex((m) => m.id === id);
  if (indice < 0) return;
  aplicarMovimiento(estado.movimientos[indice], true);
  estado.movimientos.splice(indice, 1);
  guardarEstado();
  render(true);
}

document.querySelectorAll(".tabs button").forEach((boton) => {
  boton.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("activo", b === boton));
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("activo", t.id === `tab-${boton.dataset.tab}`));
  });
});

$("formMovimiento").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const monto = parseFloat($("monto").value);
  if (!Number.isFinite(monto) || monto <= 0) return;
  const mov = {
    id: Date.now(),
    tipo: $("tipo").value,
    categoria: $("categoria").value,
    monto,
    nota: $("nota").value.trim(),
    fecha: new Date().toISOString(),
  };
  if (mov.categoria === "credito" && mov.tipo === "ingreso" && mov.monto > estado.saldos.credito) {
    alert(`No puedes pagar más de lo que debes. Tu deuda actual es ${formato.format(estado.saldos.credito)}.`);
    return;
  }
  aplicarMovimiento(mov);
  estado.movimientos.push(mov);
  guardarEstado();
  evento.target.reset();
  document.querySelector('[data-tab="panel"]').click();
  render(true);
});

$("reiniciar").addEventListener("click", () => {
  if (!confirm("¿Seguro que quieres reiniciar tu partida? Se borrarán saldos e historial de este navegador.")) return;
  estado = estadoInicial();
  if (typeof renderInversiones === "function") renderInversiones();
  guardarEstado();
  render(true);
});

render(true);

// ─── Inversiones: calculadora de Rimeck + interés compuesto como ingreso ───
estado.inversionesActivas = Array.isArray(estado.inversionesActivas) ? estado.inversionesActivas : [];

function tasaMensual(tasaAnual) {
  return Math.pow(1 + tasaAnual / 100, 1 / 12) - 1;
}
function valorFuturo(inicial, mensual, tasaAnual, anios) {
  const r = tasaMensual(tasaAnual);
  const n = Math.round(anios * 12);
  const deInicial = inicial * Math.pow(1 + r, n);
  const deAportaciones = r === 0 ? mensual * n : mensual * ((Math.pow(1 + r, n) - 1) / r);
  return deInicial + deAportaciones;
}

$("calcTipo").addEventListener("change", () => {
  const tipo = $("calcTipo").value;
  $("campoMensual").hidden = tipo !== "periodica";
  $("campoMeta").hidden = tipo !== "meta";
});

$("formCalculadora").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const tipo = $("calcTipo").value;
  const inicial = parseFloat($("calcInicial").value) || 0;
  const mensual = parseFloat($("calcMensual").value) || 0;
  const meta = parseFloat($("calcMeta").value) || 0;
  const tasa = parseFloat($("calcTasa").value) || 0;
  const anios = parseFloat($("calcAnios").value) || 0;
  if (anios <= 0) return;
  if (anios > 100 || tasa > 100) {
    $("calcResultado").textContent = "🌌 Eso ya es territorio leyenda: prueba con hasta 100 años y 100% anual.";
    $("calcProyeccion").textContent = "";
    return;
  }
  if (tipo === "meta" && meta <= 0) {
    $("calcResultado").textContent = "🎯 Escribe una meta mayor a cero para calcular tu aportación.";
    $("calcProyeccion").textContent = "";
    return;
  }
  if (tipo === "meta") {
    const r = tasaMensual(tasa);
    const n = Math.round(anios * 12);
    const falta = meta - inicial * Math.pow(1 + r, n);
    const necesaria = falta <= 0 ? 0 : (r === 0 ? falta / n : falta * r / (Math.pow(1 + r, n) - 1));
    $("calcResultado").textContent = necesaria === 0
      ? "📈 Tu monto inicial ya alcanza la meta solo con el interés compuesto."
      : `📈 Necesitas invertir ${formato.format(necesaria)} MXN al mes para alcanzar tu meta.`;
    $("calcProyeccion").textContent = "";
    return;
  }
  const final = valorFuturo(inicial, tipo === "periodica" ? mensual : 0, tasa, anios);
  const aportado = inicial + (tipo === "periodica" ? mensual * Math.round(anios * 12) : 0);
  $("calcResultado").textContent = `💰 Tu inversión final será de ${formato.format(final)} MXN (aportaste ${formato.format(aportado)}; el interés puso ${formato.format(final - aportado)}).`;
  $("calcProyeccion").textContent = [1, 5, 10].map((a) =>
    `En ${a} año${a > 1 ? "s" : ""}: ${formato.format(valorFuturo(inicial, tipo === "periodica" ? mensual : 0, tasa, a))}`
  ).join(" · ");
});

// Añade como ingreso el interés compuesto ganado desde el último corte.
function aplicarInteresCompuesto() {
  const ahora = Date.now();
  let cambios = false;
  estado.inversionesActivas.forEach((inv) => {
    const dias = (ahora - inv.ultimoCorte) / 86400000;
    if (dias <= 0) return;
    const ganado = inv.monto * (Math.pow(1 + inv.tasaAnual / 100, dias / 365) - 1) + (inv.pendiente || 0);
    const interes = Math.floor(ganado * 100) / 100;
    if (interes < 0.01) return;
    inv.pendiente = ganado - interes;
    inv.monto += interes;
    inv.ultimoCorte = ahora;
    const mov = { id: ahora + Math.random(), tipo: "ingreso", categoria: "inversiones",
      monto: interes, nota: "Interés compuesto 📈", fecha: new Date().toISOString(), inversionId: inv.id };
    aplicarMovimiento(mov);
    estado.movimientos.push(mov);
    cambios = true;
  });
  if (cambios) guardarEstado();
}

function renderInversiones() {
  const lista = $("listaInversiones");
  lista.innerHTML = "";
  $("inversionesVacio").style.display = estado.inversionesActivas.length ? "none" : "block";
  estado.inversionesActivas.forEach((inv) => {
    const li = document.createElement("li");
    const texto = document.createElement("div");
    const titulo = document.createElement("strong");
    titulo.textContent = formato.format(inv.monto);
    const detalle = document.createElement("small");
    detalle.textContent = `${inv.tasaAnual}% anual · desde ${new Date(inv.fechaInicio).toLocaleDateString("es-MX")}`;
    texto.append(titulo, detalle);
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "borrar";
    boton.textContent = "Retirar";
    boton.addEventListener("click", () => {
      aplicarInteresCompuesto();
      const actual = estado.inversionesActivas.find((i) => i.id === inv.id) || inv;
      const monto = Math.round(actual.monto * 100) / 100;
      estado.saldos.inversiones -= monto;
      estado.saldos.efectivo += monto;
      estado.movimientos.push(
        { id: Date.now(), tipo: "gasto", categoria: "inversiones", monto,
          nota: "Inversión retirada 🌱", fecha: new Date().toISOString(), inversionId: inv.id },
        { id: Date.now() + 1, tipo: "ingreso", categoria: "efectivo", monto,
          nota: "Inversión retirada 🌱", fecha: new Date().toISOString(), inversionId: inv.id });
      estado.inversionesActivas = estado.inversionesActivas.filter((i) => i.id !== inv.id);
      guardarEstado();
      renderInversiones();
      render(true);
    });
    li.append(texto, boton);
    lista.appendChild(li);
  });
}

$("formInversionActiva").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const monto = parseFloat($("invMonto").value);
  const tasaAnual = parseFloat($("invTasa").value);
  const fechaInicio = $("invFecha").value;
  if (!Number.isFinite(monto) || monto <= 0 || !Number.isFinite(tasaAnual) || tasaAnual <= 0 || !fechaInicio) return;
  const hoy = new Date().toLocaleDateString("en-CA");
  if (fechaInicio > hoy) {
    alert("La fecha de inicio no puede ser futura: esa inversión todavía no existe.");
    return;
  }
  const origen = $("invOrigen").value;
  if (origen !== "nuevo" && estado.saldos[origen] < monto) {
    alert(`No te alcanza en ${origen === "efectivo" ? "Efectivo" : "Débito"}: tienes ${formato.format(estado.saldos[origen])}.`);
    return;
  }
  const inicio = Math.min(new Date(`${fechaInicio}T12:00:00`).getTime(), Date.now());
  const invId = Date.now();
  estado.inversionesActivas.push({ id: invId, monto, tasaAnual, fechaInicio, ultimoCorte: inicio, pendiente: 0 });
  if (origen !== "nuevo") {
    estado.saldos[origen] -= monto;
    estado.movimientos.push({ id: invId + 2, tipo: "gasto", categoria: origen,
      monto, nota: "Inversión registrada 🌱", fecha: new Date().toISOString(), inversionId: invId });
  }
  const mov = { id: invId + 1, tipo: "ingreso", categoria: "inversiones",
    monto, nota: "Inversión registrada 🌱", fecha: new Date().toISOString(), inversionId: invId };
  aplicarMovimiento(mov);
  estado.movimientos.push(mov);
  guardarEstado();
  aplicarInteresCompuesto();
  evento.target.reset();
  renderInversiones();
  render(true);
});

aplicarInteresCompuesto();
renderInversiones();
render();

// ─── PDF de perfil, generado en el navegador (sin servidor) ───
function textoPdf(texto) {
  return String(texto)
    .replace(/[^\x20-\x7E\xA1-\xFF]/g, "")
    .replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function generarPdfPerfil() {
  aplicarInteresCompuesto();
  const neto = patrimonioNeto(estado.saldos);
  const { fase, nivel, falta, meta } = calcularProgreso(neto);
  const fecha = new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
  const lineas = [
    { t: "INVERA INFINITY", s: 11, c: "0.83 0.69 0.22" },
    { t: "Invera Quest - Deuda o Gloria", s: 22, c: "1 1 1" },
    { t: `Resumen de perfil - ${fecha}`, s: 11, c: "0.75 0.82 0.95" },
    { t: "", s: 11 },
    { t: `Fase ${fase.numero} - ${fase.nombre}`, s: 14, c: "0.83 0.69 0.22" },
    { t: `Nivel ${nivel}`, s: 28, c: nivel < 0 ? "1 0.35 0.35" : "1 1 1" },
    { t: `Patrimonio neto: ${formato.format(neto)}`, s: 14, c: neto < 0 ? "1 0.35 0.35" : "1 1 1" },
    { t: falta === null ? "Nivel maximo de Magnate. El reino es tuyo." : `Te faltan ${formato.format(falta)} para ${meta}`, s: 11, c: "0.75 0.82 0.95" },
    { t: "", s: 11 },
    { t: "Tus cofres", s: 14, c: "0.83 0.69 0.22" },
    { t: `Efectivo: ${formato.format(estado.saldos.efectivo)}`, s: 12 },
    { t: `Debito: ${formato.format(estado.saldos.debito)}`, s: 12 },
    { t: `Inversiones: ${formato.format(estado.saldos.inversiones)}`, s: 12 },
    { t: `Credito (deuda): ${formato.format(estado.saldos.credito)}`, s: 12 },
    { t: "", s: 11 },
    { t: "Inversiones activas", s: 14, c: "0.83 0.69 0.22" },
  ];
  if (estado.inversionesActivas.length) {
    estado.inversionesActivas.forEach((inv) => {
      lineas.push({ t: `${formato.format(inv.monto)} al ${inv.tasaAnual}% anual, desde ${new Date(inv.fechaInicio).toLocaleDateString("es-MX")}`, s: 12 });
    });
  } else {
    lineas.push({ t: "Aun no tienes inversiones activas. Tu dinero todavia duerme.", s: 12 });
  }
  lineas.push({ t: "", s: 11 }, { t: "Historial reciente", s: 14, c: "0.83 0.69 0.22" });
  const recientes = [...estado.movimientos].reverse().slice(0, 15);
  if (recientes.length) {
    const nombres = { efectivo: "Efectivo", debito: "Debito", inversiones: "Inversiones", credito: "Credito" };
    recientes.forEach((mov) => {
      const signo = mov.tipo === "ingreso" ? "+" : "-";
      lineas.push({ t: `${new Date(mov.fecha).toLocaleDateString("es-MX")} - ${mov.nota || "Movimiento"} (${nombres[mov.categoria]}): ${signo}${formato.format(mov.monto)}`, s: 11 });
    });
  } else {
    lineas.push({ t: "Aun no hay movimientos. Tu leyenda empieza con el primer peso.", s: 12 });
  }
  lineas.push({ t: "", s: 11 }, { t: "Mapa de fases", s: 14, c: "0.83 0.69 0.22" });
  FASES.forEach((f) => {
    const rango = f.numero === 0 ? "$0 o menos, niveles hasta -300" : `mas de ${formato.format(f.min)} hasta ${formato.format(f.max)}`;
    lineas.push({ t: `${f.numero === fase.numero ? ">> " : "   "}Fase ${f.numero} - ${f.nombre}: ${rango}`, s: 11,
      c: f.numero === fase.numero ? "0.83 0.69 0.22" : "1 1 1" });
  });
  lineas.push({ t: "", s: 11 }, { t: "Generado en tu navegador. Tus datos no salieron de tu dispositivo.", s: 9, c: "0.75 0.82 0.95" });

  // Paginar y construir el PDF a mano (Helvetica, fondo azul marino).
  const porPagina = 42;
  const paginas = [];
  for (let i = 0; i < lineas.length; i += porPagina) paginas.push(lineas.slice(i, i + porPagina));
  const objetos = [];
  const agregar = (contenido) => { objetos.push(contenido); return objetos.length; };
  const idFuente = agregar("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const idsPaginas = [];
  paginas.forEach((pagina) => {
    let flujo = "0.016 0.078 0.18 rg 0 0 612 792 re f\n";
    let y = 740;
    pagina.forEach((linea) => {
      if (linea.t) {
        flujo += `BT /F1 ${linea.s} Tf ${linea.c || "1 1 1"} rg 56 ${y} Td (${textoPdf(linea.t)}) Tj ET\n`;
      }
      y -= linea.s + 9;
    });
    const idFlujo = agregar(`<< /Length ${flujo.length} >>\nstream\n${flujo}endstream`);
    idsPaginas.push(agregar(`<< /Type /Page /Parent PAGINAS /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${idFuente} 0 R >> >> /Contents ${idFlujo} 0 R >>`));
  });
  const idPaginas = agregar(`<< /Type /Pages /Kids [${idsPaginas.map((id) => `${id} 0 R`).join(" ")}] /Count ${idsPaginas.length} >>`);
  const idCatalogo = agregar(`<< /Type /Catalog /Pages ${idPaginas} 0 R >>`);
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objetos.forEach((contenido, indice) => {
    offsets.push(pdf.length);
    pdf += `${indice + 1} 0 obj\n${contenido.replace("PAGINAS", `${idPaginas} 0 R`)}\nendobj\n`;
  });
  const inicioXref = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objetos.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root ${idCatalogo} 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;
  const enlace = document.createElement("a");
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  enlace.href = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  enlace.download = "invera-quest-perfil.pdf";
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

$("descargarPdf").addEventListener("click", generarPdfPerfil);
