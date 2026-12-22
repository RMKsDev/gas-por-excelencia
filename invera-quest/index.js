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
    if (!Number.isFinite(interes) || interes < 0.01) return;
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
    detalle.textContent = `${inv.tasaAnual}% anual · desde ${new Date(`${inv.fechaInicio}T12:00:00`).toLocaleDateString("es-MX")}`;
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
const LOGO_PDF_B64 = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCAEAAQADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD5upaKK+iPNAUtFFMkKWilqhBQKUClpiDFFFLigBKWilpiExRilxRinYLhSU6iiwriUUtFFguNxRS4opWHcbRS0YoAbSYp1GKQ7jaKXFJSGNopaSlYYGkpaMUhjTRS0hpDFpaBRTEwpRRilqkSFKBQBS0xBS4opcUxCYpcUuKKdhXDFFLiinYQlGKWlxTATFGKXFGKLCExSYp2KKAG0UtFIYlJinYpKLBcbRTqSpsO42kIp2KSkUNpKcaSkMbRSkUlIYGkpaSkMWlpKWmhC0CinAVQgpRSU4CmSAFLRS00ibiYpaKXFUISlxS4pcUwuJRilop2FcKuaTpF9rt/HYabbSXNzLkrGg5wBkk+gABJJ6U3TdMvNYv7fT9PtpLm7uXEcUMYyzse1fXHw4+E1n8NvCV9LceXca5d2j/argciMbSfKT/ZHc9zz6AeTm2awwNO+8nsv1fkdWEwsq8rdD5Amhkt5XhmRo5EJVkYYKkdjUeK9m8b+Al8R2p1DTkC6nGnKjgXCjsf9r0P4emPHHjaN2R1ZHUlWVhggjqCKvK8zp4+lzx0kt12/wCAVjcHPDT5Xt0YwikxTqK9Kxx3G0lONJSHcaaKWg0hjcUhFOpDUjTG0006g0ikNpMUpopDG0UppKljFFLSUoqkIUUtApaaEwp1IKWqRLFFFFKKZIUuKBS1QgooApwFMQmKXFGKWnYR9Tfs2+A9K0zwrB4tKefqmoiRRI4/4941crtT67ck/h9fWdYP/Eovv+veT/0E1w3wFfHwn0Ie03/o567TWJP+JRff9e8n/oJr8kzatOpjKjm72k18k9D6zCQUaUbLojx2xPyD6V5R8abG1tdfsZ4IVjlurcvMy8b2DYBPvjvXqNlJ8orzP42tu1jSf+vV/wD0OuvhqTWYQSe6f5G+cJPCy+X5nnBFNxV7U9Iv9FuRa6laTWk5RZPLlXB2kZBqniv06MlJc0XdHxrTTsxtGKXFJTASkpcUhqWUIaSlpKTGNpKdSGpKGkUlOppFIYhpKdSVLGhaUUlOFMQUopKdVCFpRSUtUiRRSikFOFUhMKUUlOFMkBS0UdBk0xD4YJbiaOGGN5ZZGCIiKSzseAAB1NX/ABD4fv8Awtq0uk6pEIb2FI2kiDZ2b0DAH3AYZ96+mPgt8H7LwdaQeINWEV3rdxGHixylmrDOF9XIPLdug7k+e/G3wXJrHjrVdRsJc3LeVvhc4D4iUDaexwO/6V82uJMO8X7G9oL7Xn/l5nprK6rpc6V5dvI9V+BcoT4V6GM9pv8A0c9dhq9x/wASm+H/AE7yf+gmvMPgd4jtJPCUXh4iaHUtJ3C5hljKkB5GZSD3HNd5qt1nS7wZ6wSf+gmvgs0TjjKt+sm/k3dfej6DCq9GPojyq1uUih8yR1RFXczMcBQByTXR+C/Adr4n1ay8Za1a5t7aPGl20o/1gJ3Cd1Pb+4p7fMewHn+qTZ8P6gP+nSX/ANANe4+EJ8eFNEGf+Yfb/wDopaUZOjTdWDs27fK2v3nRiPfkoPbc8r+KOg2nibXNUtrj5JVmJhmA5jbA/MHuK8F1XS7rRr6SyvIzHLGfwYdmB7g19B+K5c+KtT/67f0FeT/FV92q6eP+ndv/AEKvo+GMfVjWWFesXf5PfQ8zN8JCVH2y+JW+ZxFIRTqQ19+fLjaQ040lSUNNIaU0lIYlNp1IallIbQaU0lSyhtIaU0hpDFFOFNFOpoQopRSClFNCYopwpBSiqIFFLSClqkJiiloFLVIlgKG+6fpT4opJ5VihjeSRzhURSzMfYDrXRQ/DXxrcw+bF4U1pkYcE2jjP5is6lanT+OSXq7FRhKXwq59eaReAaTYjPS2i/wDQBXlnjebd4wv294//AEWtXbH4naRp8VrYazFqWhzrGkeNTtHhUkADhuR+tc/4nvYrvxFdXEEqSxSBCrowZWGxeQR1r8fnh6tOb9pFq591h5Ql8LuWPh9Ps8b68c9bK1/m1d9qN3nTroZ/5Yv/AOgmvMvBE+zxlrZ9bO2/m1dtfXObG5GesT/+gmjHL95H/DH/ANJRVFaP1f5nmepSf8SK/wCf+XWT/wBANez+FLnHhfRhnpYW/wD6LWvD9Sk/4kt9/wBe0n/oJr1rwxc7fDmkjPSyg/8ARa1Vdf7Ov8X6BJXq/L9TkvE8ufE2onP/AC1/oK8u+JrbtUsPa3b/ANCrufGOuWen+JL1JpCZnlwkMal5HOB0Uc1z2t+BfFXi+5t7yLRZNOgjjKA38ixs2TnOzlh+Ir18iXsMRDEVvdhZ6vTp0vv8jjzJ+0oOlDWWmiPNjRXZXnwo8S2aFtlnOR/DFPz/AOPAVyt9p15pk3kXttLbyf3ZFxn6ev4V+g4fHYfEO1Gak/JnylXC1qWtSLRVIpKcaaa6TESkNKaQ1LKGmkNONIaTGhppKU0lSUIaSlNJUlCgUtIKWmhMUU6m06qRLFFLikFKKokcKUUlKKokUV2nwx+GWo/EnWDbwsbbTrfDXd4VyIweiqO7nsPxNcfDDJczRwwoXlkYIijqzE4A/Ovsvwxpmk/CjwFFBO6xRWcXm3cwHM0xxuPuScKB6YFeFn2avBUVGn8ctF5eZ3YDCe3neWyNXwj4B8N+BrQQaJpsUMgXEl043Tye7OefwGB7VYvfE+iQSGKXWdNSQcbWukBH4Zr5m+JHxf1jxHK6STS2tgxPk6fC+Aw9ZCPvH68egrzc6vfscq8cI7BUB/nXyGHyTF4+9WT36s9yriqGF91/cj7Q1CSz1azeOQW97ayDBVgskbD9Qa8j8S/C2Oyle+8ITjT5uWawkJa2l+meUP6fSvJvD/jzV9BuBIkhK9zEdjH8Pun6EV7J4Z+IFp4otR+9Tz1GGGNpz/tL2P6HtWOIy/HZZ728Hv1i/Vf15G9DEYfFaRev3M4/wVqrx+LtTh1KA6dfSW8UYt5TyzKTnb6jnI9a727uAbOcZ/5Zt/I1leLPDun+JYALlTHcR8w3MfEkR9j3Ht/KuWi8T3vh9ZdL8Tn/AJZsINQRSUnGOjejf5PqYq0o461TDq0kknH0Vrx7ry3Xmbwm8P7tV6Pr69+35FXUn/4k950H+jyf+gmup8LXPibx3p1lp/htW0rS7eCOG51idPmZlQBlhXuff+XeHwL8Mr3xqYdW8SRS2ehgh7ewJKyXno0ncJ6Dqf1Pt8cdppdmERYLS0to8ADCRxIB+QApVq9PDQ9lZSqXv3Uf83+C8zNuVaXMnaP4v/Jfic94c8A6F4NhaWwtjNfOMzX9yfMuJT3Jc9PoMCq+tXkVupknmjhT+9IwUfma4f4g/HaG2Eln4c2lRlWvpVzuP/TND1+p/LvXiWp+JdS1e5a4nlkmdj/rLhi7f4D6U8LlGMx8vaS+9ini6OFVnp5Hu1zrWnTsVi1C0kb0WZT/AFrF1mzttTt2gu4UmibnDdvcHsfpXjkWq3cTAt5Uo/ulcfyrsvDWstdRH7O7DZ/rIHOdv09vcV04nJcRgUqvbqug6GY0cT7i+5nM+JPD8mhXI2kyWsh/dyHqP9k+/wDOsY16tq9hHrOmy27DBdcqT/C46H868pYMpKsMMCQR6GvsMizKWLpONT447+fmfP5pglh6icPhYhppp1Ia9tnmIaaSlpKkoSm0402pKA02lNJSGOFFAooQDqWkpapEsWlFJSiqRLHUopKUVRJ1nwqtY7z4jeH4pQCguxKQf9gFx+qivafjjq8s6abo8bHy23XMoB+8R8q5/wDHq8P+HGoJpfjrRLpyAgulQk9t4Kf+zV7N8SLRr3U7O56jyTH+IbP9a+C4pbWMpt7cv43Z9LkkU6UvU+ftRkM+p3Ln+BzGvsBxUIrR8RadJpetXULqQruZYz6q3P8API/Cs4V9pgOT6vBw2sj5/F83tp829xams7y5065S6s5mhmToy/yI7j2qEVJb2813PHb20Uk00rBUjRSWYnsBXVOMZRansYQck047nqWi/EmwvtLd9ScW15AvzRqCRP2Hl+pz/D/Su48EfDm61y8h8SeMLfYqHfYaQ/KwjtJMO7/7Pbv6VX+FHwih8PtFrOuRxz6oPmihOGS19/d/foO3rXqepapZaLYS3+oXCW9vEMs7fyA7k9gK/KsxxGGo15Qy/r1/NR8vP5LTf7LDqtUpx+s/d/n/AJEmoX9rplnNfX06W9tCu6SRzgKP89q+cvil8V7nxJIbS3MkGmKf3VtnDTkfxye3t0Huab8SfiXe+Lr5LS3ikFtv/wBEsVPLn+/Jjv8Ay7dzXL3/AIGv47IXvnfarzG6aJR0Honrj0/Kt8py6ipwni5cqe3n/Xf5IMVWmoS9irtfh/wfI5dy88hlnbc/Ydl9hS0ppK/TadONOKjBWR8dOcpy5pPUStXwtdG08QWRz8ksghceqscfzwfwrKrc8D6VLrPi7SbOJSxNykjY7Ip3MfyBrnxyg8PU9ptZ3+41wrkqsXHe6PTdQsWso9xGBuwa8h1+MQ65fIowPNLD8ef617549RLS3gjwA8shbHsB/wDXFeA63OLjWr6UcgylQfpx/SviuE5SlWk+lv1R9LnlvYx9SlSGlpDX3h8uhtJS0lSUIaQ0ppKkoQ000402kMUUtIKWhAx1LTRThVIliilFIKUVRI6gUgpRVEj0dkYMjFWU5BHUH1r6B0jxJb+MPDttdsR5wAWZf+ecoHzfgev0Ir59Fa3h3xHeeG7wz2/zxSYE0JOBIP6EdjXh57lTx1FOHxx2/VHpZZjVhqnvfCz1nXPCNn4kt1hnzHIufKnQZZD/AFHtXC3vwl8U2shFtaR30X8LwyqMj3DEEV2Gi+MbbUFE1hMrt1e3k4ZfqP6iursvHelxrtu4biBh3QB1/of0r4zC5rjsuvSirrs1t+T/AEPocRgcPi/3n4o8t0n4OeJb+VRerBpsXdpXDt+CqT+pFeveCvh/pHhEB7SIz3jDD3coBc+oXso9h+JNQS/ELw7CC/nXUp/upAQf1xXPa78Y5YIGGl20dinT7RcEM/4L0B/Ooxma5hmH7uWkX0Wn/BYqGAw+G96K17s9P13xTpXg6wE+ozfvXGYrePmSU+w9Pc8V89/EH4l6h4mvf3rKBGT5NohzHAPU/wB5vf8AkK5nWvFN7rNzLKJ5pJJD89zKxLv9M9P89KyEQRjjr617mTcNWtVxC+R52OzZRvCjq+5s+Gdbi0e+knvIfOM3DXA5kT6e3sP/AK1ejW91FdQrNBIskbjKupyDXkNXtJ1q70WYvbNujY/PCx+Vv8D716eb5AsR+9oaS7dH/l+RzZfmzpe5V1Xc7rWfCdnrTGaJha3Z/jUfK5/2h6+4/WuTvPBOvWjECwkuF7Pb/OD+A5/Sur0vxPYaqAqSCGfvDKcN+B6H8K3IdYntDjCyD0b/ABrwKGb47AfuZq6XSX6P/h0etVy7DYv95F79UeeaX8P/ABNq86xW+kXCZON848pR9S2P0r3X4e/DnTvhxpdzq+qXcMt88eJrk8Rwp12Jnk5OOep44rm4vHE9pzFZQlx0LuSPyGK5vxX48ubsB9Xv94TmO1j4A+ij+Z/OscZm2NzFewStF9Fuwo5bQwr9o3qurJ/iF4x+2TXGogFEUeVaRHr7Z9+5ryVQQvJyTySe9W9S1KfWLrz5hsReI4geFH+PvVWvrckyz6nS974n/VjxMzxqxE7R+FBTadTTXtM81CUlLSGpZQlNpTSVJQGm0ppKkoBTqaKcKYmKKUU2nCmJiinCm0tUSOFLXrPgT9m/xH4+8LWfiKw1fSbe3u9+yOcyb12uyHOFI6rXlMkRjneEkFkcoSOhIOKmFaEm1F7DlTkkm0NFLXrPjL9mnxb4P8N3Gvtd6dqUFsokmitC5kWPu+GUZA6n257V5KDTp1YVFeDuTOnKOkkOGVYOpKsOjKcEfjV6PXtWiG0XzuP+mgDfqRmuw+F3wc1j4rRajJpWoafaDT2jWQXW/wCbeGIxtB/umqF78OLzTviSPAV1qdhHemeO2+1Hd5G90DL2zyWA6dTWFaGGqtxqJNrujanKtTV4Nq5zkutapKMNdbf91FH9KpsGmffNI8r+rnNenfEj4BeIvhpoCa5qF9p97amdYHFqX3RlgcMdyjjIx9SK8yow1DDJc1GK+SFXrV3pUbFors/hj8K9Z+Kd/e2mlXFrarZRLJLNc7tnzHCr8oJycE/gapfEPwJc/DrxIPD97qNlfXYhSWQ2u7bFuzhTuA5xg/Qiun20OfkvqYeyly81tDmaM17qn7Ifi50Vhr2hYIB6y/8AxFL/AMMg+Lv+g9oP5y//ABFZfXaH8xp9WqdjwdlDcEVZi1PUbZdsN/cIo6KXyB+BrrPif8LNT+Fd9YWeqX1ldvfRPKhtd2FCkA53AetdJ4G/Zx8RePvC9n4isNX0m3trvfsjnMm9drlDnCkdVqa0sPUgpVLNeaKpqtCVoXTPL5dV1SYbX1CfH+y23+VUxGNxY5Zj1J5Jr3o/sgeLv+g9oP5y/wDxFcP48+BnjX4fWj3+o2MN1pyffvLKTzEj92BAZR7kY96zoSwsXalZfKxdVV5K87s8+6UlBqays59QvLeytozJPcSLDEg6szEAD8zXa3Y5krkBpDXt+q/sm+MNM0q7vxq2j3LW0LzeREZN8m1Sdq5XGTjArw/O4AjvWNOtCp8Duaypyh8SA000ppDVMlCGkpTSVJQhpKDSGkULSg0lAoAdS0gpRVEjhS5popaaJZ9xfs2n/izegD3uP/R8lfE9x/yEp/8Ar4f/ANDNfan7N74+D2gD3uP/AEfJXxVcf8hKf/r4f/0M152E/jVP66nZX+CJ+kCtGbZFl2lWUKQ3RsjGPxr42/aB+EDfD3XP7X0mA/8ACPajITGFHFpKeTEfRTyV9sjtz9A/Hy9uLH4P6xdWk0kFxALWSKWNsMjCeMgg+oNUPhx410f48/D260jX4YpL5Yhb6lbDgk/wzp6ZIyD/AAsMemePDTnS/erbZm9WMZ+49zjP2ODiz8Vf9dbX+UleVfHyaSD40+I5YnZJI54HR1PKsIYyCPxr3j4A+A9R+G+t+MtEv8yRiW1ktbnGFuISJNrj37EdiDXgf7QBz8Y/Ev8A11h/9Ex12UJKeKk1s1/kc9VONFJn1LbTW3xt+C2GKebq2nmN/wDpldJx+ki5+lfDssUtvK8E6GOaJikiHqrA4IP0NfRn7I/jLY+reELiX73/ABMLQE9+FkUf+OH865P4vfDKd/jrFo9jGUg8TTx3MTAcJvOJj+BDt9CKeGl7CtKm9txVl7WEZLc9j/Zz0G38EfCh9f1HEB1EPqU8jfwQIp2fhtUt/wACr5P8S+I7jxh4r1LxDdZ83ULppgp/gTPyr+CgD8K+o/2l/E0Hg/4XweGtOIhfVSljEinBS2jAL/hgKv8AwKvkiIYdB7ingk5ylWfUWIfKo00feXxa8S6l4R+F+sa5o8yQX9pBE0MjIHCkyIp4PB4Jr5aH7THxSx/yHbT/AMAIf/ia+ufE99oNj4XurjxOLU6NHEhuvtUXmRbcqBuXBz82O1eY/wDCa/s7/wB3wp/4Kz/8brhw84JPmhc6qsZP4ZWPmfxr8QvEvxEu7W78SXsV1LaI0cJjgSParEE/dAzyK+vP2cDj4OaD9bj/ANHyV8qfGLUfDOp+P7y48HizGjGGERfZIfKj3BBuwuBzn2r6l/Z0fb8HtBHvcf8Ao9668Zy/V48qsrmFC/tXd3Pne4/aT+KMV5Mqa/BsSVlVTYw4wCR/dr6W+Dfjif4rfDz7drtnbmZpZbG7RF/dTgAZO05wCrDI9c1xzfsmeC3maV9U8QHe5dh5sQHJzj/V10fiLxd4L/Z98GR6baiOOSONmstNV9091IT99j1wW6ueOw7CuatKjOKjSj7xrBTTbm9D448U6XHofinWdJhYtFY309shPXakhUfoK9K/Zi8H/wDCSfEePU5491pokZumJHBlPyxj88t/wCvJru8uNSvbm/u233F1M88rersxYn8zX2L+zZ4VHhP4Zx6ncRMLrV2N9IAuX8oDEagd/lBYD/br0MVVcKFnu9DmowUql1sei2PjLS9Q8Xap4VhkzqGmW8NzMp6bZN2APcALn/fFfEfxm8H/APCDfEfWNKjj2Wkkv2u09PJk+YAfQ7l/4DXofw8b4gWfxvbxhqXhXXoLbWLuSK732cgEcEhwueOiYQ/Ra6z9rnwj9u0LS/FkEeZdPk+yXJH/ADxkPyk/R+P+B1xYf9zVSvo0dFVe0g/I+Wqaacaaa9dnAhKQmlpCaTKQlIaWm0mNCg0tNp1CAUUtNpRTEOFLmm0opiPtn9nOTb8INAHvP/6PevjC4P8AxMp/+vh//QjXdeFPj1408F6Da6FpD6YLK13eWJrbe3zMWOTkZ5Jrz8yO8rTNjezlzjpknNcdCjKFSUnszerUjKKSPtT9oOTd8GNdH/TO3/8AR0dfJfgTxrqfgDxLa69pbZkhO2WEnC3ER+9G3sf0IB7V0Hir48eNPGPh+60DVH0w2N0EEnlW218KwYYOfVRXn1GFw7jCUai3FXqJyTifoP4V8Wab4x0Cz1zSZvMtLpNwB+9G38SMOzA8Gvjr4+nPxh8SH/prD/6JSs3wL8VvFPw5iuoNBubcQXTB3huYvMQOONyjIwccH1wPSsPxN4k1Hxhr95r2qmE3t4VaXyU2JwoUYHbgCpw+FlSqt9CqtZThbqX/AAD4ql8FeMdK1+MnbaTgyqP44j8rr+Kk19yz6PpOs6vpHiIos9zYRS/Y5geNkygE++QBj6mvz5r0nRP2h/Hvh7RrPSLK405razhEETTW2+QKOBk55wOPwq8bh5VGpQ3Jw9VQTUiX9ovxj/wlnxNureGTfZaKn2CLB4Lg5lb/AL6JH/ARXmsZ/eJ/vCmM8ksjyzOZJZGLu7dWYnJJ/GgEqQR1BzXVRp+zpqJjUnzT5j7t+J3h2+8ZfDrVtA01oBeXsEaRGZ9qZDoxycHHCntXzh/wyz49/wCemhf+Bbf/ABFV/wDhp74irgLJo2AMD/Q//sqP+Gn/AIjf89NG/wDAP/7KvNo0cRSuopHXOdKfxM5j4g/C3XvhmbAa41i32/zPK+yyl/ubc5yBj7wr6l/Z3k2/CHQR/wBd/wD0e9fKnjz4neI/iQ1idfayP2HzPJ+zQ+X9/bnPJz90Vr+Fvjx408GaFa6HpD6YLK13eWJrbe3zMWOTkZ5JravSq1aSTWtzOnOEJtrYoeBviJqngTx1FrYurq4gjuHjubdpWYSwlsMuCcZxyPcCvpP43eB7T4q+AYdY0XZdahZxfbdPlTk3ETKC0f8AwIYIH94D1NfHTO0jvI+NzsWOPUnNd94S+OvjbwTokOi6Tc2T2cDM0QuoPMaPJyVByOM5OPc0VsNL3Z090FOstYz2Zzfgnw1L4x8WaVoMOQb24WN2A5SPq7fgoY/hX2L8Ufibp/wf8NWFwmnfbPNlWztbNJRHhFTk5weFAA6dxXyNoPxI1vw34tvPFenW+lxald+ZkG3zFGXILlEz8pPP5mm+PPiT4j+JNzZT+IJbZvsSMkKW8XlqNxBJIycngflRXozrTjzLQdOpGnF2ep7V/wANip/0Jcv/AIMB/wDG69U0zVdN+Nnwtlfyfs8OsW0tvJCzbzbygkdcDJVgGBx6V8NV2vgf4x+LPh3pk2maHLZ/ZZpvPKXMHmbXwAdvIxkAflUVsCkr09yqeIbdp7HH31lcabe3FjdxmO5tZWhlQ/wupII/MVXrS8R+ILzxVrt5reoJbpd3r+ZKLdNiFsAEgZOM4yffNZprui3yrm3OdpX0ENJQaKAENJSmkpMYUtJRSQDqM0maWqEOBzRTQacKYhQaUGm0opiFzW94n8G6n4Rt9Gn1FrYprFkt/beS5YiJum7gYPPTmsDtXqvxxbOk/Dn28NQ/0rOdRxnFLqXGCcW2cpYfDnxBqngm88Z2UEU+l2UxhnCPmVMAEvtx90bhk549MVV0jwbqeteGda8R2rWwsdF8r7UHchz5hwu0Y559xXqvgDxve+APgaus2cUdwo8S+TcW0oBS4gaEB4z9R39QK1tQ8OaHpnwf8e674VuVl0DXorS4tYT/AKy0dZcSQsP9ksMe30yeaWKkm0+9kaqjFpPyPEvB3hLUfHPiG20HSWtxeXIcoZ3KJ8qljkgHsD2ro/Efwb1rwxo13q13rfhieK1ALxWupCSVssFwq45OTVz9nIkfF/RSP7lx/wCiXrL8Z6h8MriyvI/DfhzxBZ6v5/y3F3dpJCPn+f5RzyM4rSpVmqqhHb0IhTi4czMfwb4O1Px1qz6VpJtxcJbyXJ89yi7EAJ5APPNY1pC17cQW8WN87rGueBljgZ/OvTv2bmx8Qbn/ALBF3/6CK828O/8AIX0v/r5h/wDQxWvtXzyj2RHIuVPubPjvwFrnw51gaVr0EaSvGJY5YW3xSr3KtgZweCO1Q+L/AAdqfgm/tbHVWtzLdWkd7H5Dlh5b525yBzx0r3r4ja5pnjnx74h+GPiWWK2YyRS6BqTD/j1uGgQmJj3RyfzOP7uPPf2kbeSz8b6TazY82DQrSJ8HI3KXBx+IrCjiZTcYy6mtSjGKbRxDeDtTXwUvjEtbf2Y19/Z4G8+b5u3d93GMY75qz4L8AX/jn7X9h1LRbH7Js3/2leCDfuzjbkHONpz6ZFdVOf8AjGiEf9TOf/RNeVyKrIdwB471rCcpqST1TM5RjFo9K8S/AjxH4T067vtT1bw0gtYDcNAuoAzOgGflQqCxPb1rl/BXgrUvH+rtpGkTWSX3ktNHFcymPztvVUODlsc444z6V2P7SarJ8RbUkAkaPZ/yavONJ1a80LU7XVNOna3vLSVZoZV6qwOR+Ht6VNGdSdPmb1ZVSMIztY2PCXgPW/GetXOkafFFBPZxSTXcl2/lR2qJwxkbB288fWuekCpI6q6SKrEB0ztbB6jPY17t8X/GVvB4B0690PTE0u78foL3V5Y25YRBVMY9FZiSfXnP3jXg3QYFOjUlUvJ6IVSEY6IM0UlGa3ICm5oNFSAUhoNJQMKDRSVJQClpKBQAtKKSimIdQKQUtMQ6im5pQaYha0tX8Ratr6WEeqX0l1Hp9uLW1VlUeTEOijAHH1rNopNJu4Xa0NL/AISHVv7APh4X0g0k3H2s2u1dplxjdnGc496daeJdZ0/Rb7Q7TUZodM1Aqbq1GCkpUgg8jg8DkY6CszNGaXJHsPmfc0dC17VPDGpxaro149nfQhhHMgBK5BB4II6E1QLM7M7tuZiWY+pPJpKKqyvcm7tY0tB8Rat4XvWvtFvpLK6aJoTKgBJRvvDkHrVC3ke1kjlhYpJEwZGHYg5BplFFle4Xexf1rXNT8R6tPq+r3kl5fzlTJOwAZtoAHQAcAD8qfr3iPWPFF7He63qE1/cxQrbpLLjcI1zgZA56nk881m0UlCKtZbD5maL+IdWbQF8PG+k/slbj7WLXaNvm4xuzjOce9Zx5GKSjNNJLYTbe5o694i1bxRfi/wBavpL26WJYFkcAEIv3V4A6ZrOozSUJJKyG3fVmjqXiHVtXsdO0+/vpLi00yNorOJgAIVYgkDAyeg65rOopM0kktgbb3FzTTRmigYUhopKGAUUUVIwNJRSUDDNLSUUhi5paTNFMQtLmkoouIdRTaUGquIXNLmkooAdRTc0uadxWFopM0uaLgLmikzRmgBc0lGaM0AFFJmjNFwsLmjNNzRQAuaSikzSGLSGkopXCwUUUGkMKTNFFAwzSUUUhhRSZoqRi0uaSiqELSim5paBC0UlLmmFgpc0lFO4hc0tNop3FYdRSZozRcLC0UmaM0ALRSZozQAtFJmkouFhaM0lFIdhaSiilcAoozSUDsGaKKSkMDRRRSAKKKSkM/9k=";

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
  const NAVY = "0.016 0.125 0.29", DORADO = "0.62 0.48 0.10", GRIS = "0.35 0.42 0.55", ROJO = "0.85 0.15 0.15";
  const lineas = [
    { t: "INVERA INFINITY", s: 11, c: DORADO },
    { t: "Invera Quest - Deuda o Gloria", s: 22, c: NAVY },
    { t: `Resumen de perfil - ${fecha}`, s: 11, c: GRIS },
    { t: "", s: 11 },
    { t: `Fase ${fase.numero} - ${fase.nombre}`, s: 14, c: DORADO },
    { t: `Nivel ${nivel}`, s: 28, c: nivel < 0 ? ROJO : NAVY },
    { t: `Patrimonio neto: ${formato.format(neto)}`, s: 14, c: neto < 0 ? ROJO : NAVY },
    { t: falta === null ? "Nivel máximo de Magnate. El reino es tuyo." : `Te faltan ${formato.format(falta)} para ${meta}`, s: 11, c: GRIS },
    { t: "", s: 11 },
    { t: "Tus cofres", s: 14, c: DORADO },
    { t: `Efectivo: ${formato.format(estado.saldos.efectivo)}`, s: 12 },
    { t: `Débito: ${formato.format(estado.saldos.debito)}`, s: 12 },
    { t: `Inversiones: ${formato.format(estado.saldos.inversiones)}`, s: 12 },
    { t: `Crédito (deuda): ${formato.format(estado.saldos.credito)}`, s: 12 },
    { t: "", s: 11 },
    { t: "Inversiones activas", s: 14, c: DORADO },
  ];
  if (estado.inversionesActivas.length) {
    estado.inversionesActivas.forEach((inv) => {
      lineas.push({ t: `${formato.format(inv.monto)} al ${inv.tasaAnual}% anual, desde ${new Date(`${inv.fechaInicio}T12:00:00`).toLocaleDateString("es-MX")}`, s: 12 });
    });
  } else {
    lineas.push({ t: "Aún no tienes inversiones activas. Tu dinero todavía duerme.", s: 12 });
  }
  lineas.push({ t: "", s: 11 }, { t: "Historial reciente", s: 14, c: DORADO });
  const recientes = [...estado.movimientos].reverse().slice(0, 15);
  if (recientes.length) {
    const nombres = { efectivo: "Efectivo", debito: "Débito", inversiones: "Inversiones", credito: "Crédito" };
    recientes.forEach((mov) => {
      const signo = mov.tipo === "ingreso" ? "+" : "-";
      let nota = mov.nota || "Movimiento";
      const ancho = (txt) => [...txt].reduce((suma, ch) => suma + ("ilj.,:;'| ".includes(ch) ? 0.35 : "MW@%".includes(ch) ? 1.25 : ch === ch.toUpperCase() && ch !== ch.toLowerCase() ? 0.85 : 0.62), 0);
      while (nota.length > 4 && ancho(nota) > 26) nota = nota.slice(0, -1);
      if (nota !== (mov.nota || "Movimiento")) nota = `${nota.trimEnd()}...`;
      lineas.push({ t: `${new Date(mov.fecha).toLocaleDateString("es-MX")} - ${nota} (${nombres[mov.categoria]}): ${signo}${formato.format(mov.monto)}`, s: 11 });
    });
  } else {
    lineas.push({ t: "Aún no hay movimientos. Tu leyenda empieza con el primer peso.", s: 12 });
  }
  lineas.push({ t: "", s: 11 }, { t: "Mapa de fases", s: 14, c: DORADO });
  FASES.forEach((f) => {
    const rango = f.numero === 0 ? "$0 o menos, niveles hasta -300" : `más de ${formato.format(f.min)} hasta ${formato.format(f.max)}`;
    lineas.push({ t: `${f.numero === fase.numero ? ">> " : "   "}Fase ${f.numero} - ${f.nombre}: ${rango}`, s: 11,
      c: f.numero === fase.numero ? DORADO : NAVY });
  });
  lineas.push({ t: "", s: 11 }, { t: "Generado en tu navegador. Tus datos no salieron de tu dispositivo.", s: 9, c: GRIS });

  // Paginar por altura real y construir el PDF a mano (fondo blanco, logo).
  const paginas = [[]];
  let y = 740;
  lineas.forEach((linea) => {
    const alto = linea.s + 9;
    if (y - alto < 56) { paginas.push([]); y = 740; }
    paginas[paginas.length - 1].push({ ...linea, y });
    y -= alto;
  });
  const objetos = [];
  const agregar = (contenido) => { objetos.push(contenido); return objetos.length; };
  const idFuente = agregar("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const logoBinario = atob(LOGO_PDF_B64);
  const idLogo = agregar(`<< /Type /XObject /Subtype /Image /Width 256 /Height 256 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoBinario.length} >>\nstream\n${logoBinario}\nendstream`);
  const idsPaginas = [];
  paginas.forEach((pagina, indice) => {
    let flujo = "1 1 1 rg 0 0 612 792 re f\n";
    if (indice === 0) flujo += `q 96 0 0 96 460 650 cm /Logo Do Q\n`;
    pagina.forEach((linea) => {
      if (linea.t) flujo += `BT /F1 ${linea.s} Tf ${linea.c || NAVY} rg 56 ${linea.y} Td (${textoPdf(linea.t)}) Tj ET\n`;
    });
    const idFlujo = agregar(`<< /Length ${flujo.length} >>\nstream\n${flujo}endstream`);
    idsPaginas.push(agregar(`<< /Type /Page /Parent PAGINAS /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${idFuente} 0 R >> /XObject << /Logo ${idLogo} 0 R >> >> /Contents ${idFlujo} 0 R >>`));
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
  for (let i = 1; i <= objetos.length; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root ${idCatalogo} 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  enlace.download = "invera-quest-perfil.pdf";
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

$("descargarPdf").addEventListener("click", generarPdfPerfil);

// ─── Respaldo de partida: exportar e importar sin servidor ───
function descargarJson(nombre, datos) {
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" }));
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}
function respaldoActual() {
  aplicarInteresCompuesto();
  return { formato: "invera-quest-partida", version: 1,
    exportadoEl: new Date().toISOString(), estado };
}
$("exportarPartida").addEventListener("click", () => {
  const hoy = new Date().toLocaleDateString("en-CA");
  descargarJson(`invera-quest-partida-${hoy}.json`, respaldoActual());
});

function validarRespaldo(datos) {
  if (!datos || datos.formato !== "invera-quest-partida" || datos.version !== 1 || !datos.estado) return null;
  const e = datos.estado;
  const saldosOk = e.saldos && ["efectivo", "debito", "inversiones", "credito"]
    .every((k) => Number.isFinite(e.saldos[k]) && e.saldos[k] >= 0);
  if (!saldosOk || !Array.isArray(e.movimientos)) return null;
  const movOk = e.movimientos.every((m) => m && Number.isFinite(m.id)
    && ["ingreso", "gasto"].includes(m.tipo)
    && ["efectivo", "debito", "inversiones", "credito"].includes(m.categoria)
    && Number.isFinite(m.monto) && m.monto > 0 && !Number.isNaN(Date.parse(m.fecha))
    && (m.nota === undefined || typeof m.nota === "string"));
  if (!movOk) return null;
  const inversiones = Array.isArray(e.inversionesActivas) ? e.inversionesActivas : [];
  const hoy = new Date().toLocaleDateString("en-CA");
  const invOk = inversiones.every((i) => {
    if (!i || !Number.isFinite(i.id) || !Number.isFinite(i.monto) || i.monto <= 0
      || !Number.isFinite(i.tasaAnual) || i.tasaAnual <= 0 || i.tasaAnual > 100
      || typeof i.fechaInicio !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(i.fechaInicio)
      || i.fechaInicio > hoy || Number.isNaN(Date.parse(`${i.fechaInicio}T12:00:00`))
      || !Number.isFinite(i.ultimoCorte)
      || (i.pendiente !== undefined && (!Number.isFinite(i.pendiente) || i.pendiente < 0))) return false;
    const inicio = new Date(`${i.fechaInicio}T12:00:00`).getTime();
    return i.ultimoCorte >= inicio - 86400000 && i.ultimoCorte <= Date.now() + 86400000;
  });
  if (!invOk) return null;
  return { saldos: e.saldos, movimientos: e.movimientos, inversionesActivas: inversiones };
}

$("importarPartida").addEventListener("click", () => $("archivoPartida").click());
$("archivoPartida").addEventListener("change", async (evento) => {
  const archivo = evento.target.files[0];
  evento.target.value = "";
  if (!archivo) return;
  let datos;
  try { datos = JSON.parse(await archivo.text()); } catch (e) { datos = null; }
  const nuevoEstado = validarRespaldo(datos);
  if (!nuevoEstado) {
    alert("Ese archivo no es un respaldo válido de Invera Quest. Tu partida actual no cambió.");
    return;
  }
  const neto = patrimonioNeto(nuevoEstado.saldos);
  const fecha = datos.exportadoEl ? new Date(datos.exportadoEl).toLocaleDateString("es-MX") : "fecha desconocida";
  const resumen = `Respaldo del ${fecha}\nPatrimonio neto: ${formato.format(neto)}\nMovimientos: ${nuevoEstado.movimientos.length}\nInversiones activas: ${nuevoEstado.inversionesActivas.length}\n\n¿Reemplazar tu partida actual? Antes se descargará un respaldo de la actual.`;
  if (!confirm(resumen)) return;
  descargarJson("invera-quest-partida-antes-de-importar.json", respaldoActual());
  estado = nuevoEstado;
  guardarEstado();
  aplicarInteresCompuesto();
  renderInversiones();
  render(true);
  alert("Partida importada. Bienvenido de vuelta, héroe. ⚔️");
});
