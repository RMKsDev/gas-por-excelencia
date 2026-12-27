// Invera Card — tarjeta digital para negocios, todo en el navegador.
const $ = (id) => document.getElementById(id);
let qrCode = null;

function datos() {
  return {
    negocio: $("campo-negocio").value.trim(),
    giro: $("campo-giro").value.trim(),
    whatsapp: $("campo-whatsapp").value.trim(),
    telefono: $("campo-telefono").value.trim(),
    email: $("campo-email").value.trim(),
    direccion: $("campo-direccion").value.trim(),
    horario: $("campo-horario").value.trim(),
    url: $("campo-url").value.trim(),
  };
}
const soloDigitos = (t) => t.replace(/[^\d]/g, "");
// WhatsApp exige lada de país: un número mexicano de 10 dígitos recibe el 52.
const numeroWhatsApp = (t) => {
  const d = soloDigitos(t);
  return d.length === 10 ? `52${d}` : d;
};
const esc = (t) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

// Quoted-printable UTF-8: los escáneres que ignoran CHARSET dejan de ver símbolos chinos.
const qp = (t) => [...new TextEncoder().encode(t)]
  .map((b) => (b === 32 || (b >= 33 && b <= 126 && b !== 61 && b !== 59 && b !== 92) ? String.fromCharCode(b) : `=${b.toString(16).toUpperCase().padStart(2, "0")}`))
  .join("");

function vcard(d) {
  const lineas = ["BEGIN:VCARD", "VERSION:3.0",
    `N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:;${qp(d.negocio || "Mi negocio")};;;`,
    `FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:${qp(d.negocio || "Mi negocio")}`, `ORG;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:${qp(d.negocio || "Mi negocio")}`];
  if (d.giro) lineas.push(`TITLE;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:${qp(d.giro)}`);
  if (d.telefono) lineas.push(`TEL;TYPE=WORK,VOICE:${esc(d.telefono)}`);
  if (d.whatsapp) lineas.push(`TEL;TYPE=CELL:${esc(d.whatsapp)}`);
  if (d.email) lineas.push(`EMAIL;TYPE=WORK:${esc(d.email)}`);
  if (d.direccion) lineas.push(`ADR;TYPE=WORK;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:;;${qp(d.direccion)};;;;`);
  if (d.url) lineas.push(`URL:${esc(d.url)}`);
  if (d.horario) lineas.push(`NOTE;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:${qp(`Horario: ${d.horario}`)}`);
  lineas.push("END:VCARD");
  return lineas.join("\r\n");
}

function actualizar(generarQR = true) {
  const d = datos();
  $("tnNombre").textContent = d.negocio || "Tu negocio";
  $("tnGiro").textContent = d.giro || "Tu giro aquí";
  $("tnHorario").textContent = d.horario ? `🕐 ${d.horario}` : "";
  $("tnDireccion").textContent = d.direccion ? `📍 ${d.direccion}` : "";
  $("tnIniciales").textContent = d.negocio
    ? d.negocio.split(/\s+/).slice(0, 2).map((p) => p[0].toUpperCase()).join("") : "∞";
  const enlaces = [];
  if (d.whatsapp) enlaces.push(["WhatsApp", `https://wa.me/${numeroWhatsApp(d.whatsapp)}`]);
  if (d.telefono) enlaces.push(["Llamar", `tel:${soloDigitos(d.telefono)}`]);
  if (d.email) enlaces.push(["Correo", `mailto:${d.email}`]);
  if (d.direccion) enlaces.push(["Cómo llegar", `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.direccion)}`]);
  if (d.url) enlaces.push(["Visitar", d.url.startsWith("http") ? d.url : `https://${d.url}`]);
  $("tnEnlaces").innerHTML = "";
  enlaces.forEach(([texto, href]) => {
    const a = document.createElement("a");
    a.textContent = texto; a.href = href; a.target = "_blank"; a.rel = "noopener";
    $("tnEnlaces").appendChild(a);
  });
  $("mensaje").textContent = d.negocio ? "" : "Escribe el nombre de tu negocio para generar tu QR.";
  if (!generarQR || typeof QRCodeStyling === "undefined") return;
  const opciones = {
    width: 280, height: 280, type: "canvas", data: vcard(d),
    dotsOptions: { color: $("campo-color").value, type: $("campo-estilo").value },
    backgroundOptions: { color: $("campo-fondo").value },
    cornersSquareOptions: { type: "extra-rounded" },
  };
  if (!qrCode) {
    qrCode = new QRCodeStyling(opciones);
    qrCode.append($("qrcode"));
  } else {
    qrCode.update(opciones);
  }
}

document.querySelectorAll("input, select").forEach((el) => {
  el.addEventListener("input", () => actualizar(false));
  el.addEventListener("change", () => actualizar(false));
});
$("btn-generar").addEventListener("click", () => actualizar(true));

function descargar(nombre, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(a.href);
}

$("download-btn").addEventListener("click", () => {
  if (!datos().negocio) { actualizar(false); return; }
  actualizar(true);
  if (qrCode) qrCode.download({ name: "invera-card-qr", extension: "png" });
});
$("download-vcf-btn").addEventListener("click", () => {
  const d = datos();
  if (!d.negocio) { actualizar(); return; }
  descargar("invera-card-contacto.vcf", new Blob([vcard(d)], { type: "text/vcard" }));
});
$("download-card-btn").addEventListener("click", () => {
  const d = datos();
  if (!d.negocio) { actualizar(); return; }
  const lineas = [d.whatsapp && `WhatsApp: ${d.whatsapp}`, d.telefono && `Tel: ${d.telefono}`,
    d.email, d.direccion, d.horario && `Horario: ${d.horario}`, d.url].filter(Boolean);
  const c = document.createElement("canvas");
  const medidor = c.getContext("2d");
  const envolver = (texto, fuente, maximo) => {
    medidor.font = fuente;
    const palabras = String(texto).split(/\s+/);
    const filas = [];
    let fila = "";
    palabras.forEach((palabra) => {
      // Palabra larga sin espacios (un correo, una URL): se parte por caracteres.
      while (medidor.measureText(palabra).width > maximo) {
        let corte = palabra.length;
        while (corte > 1 && medidor.measureText(palabra.slice(0, corte)).width > maximo) corte -= 1;
        if (fila) { filas.push(fila); fila = ""; }
        filas.push(palabra.slice(0, corte));
        palabra = palabra.slice(corte);
      }
      const prueba = fila ? `${fila} ${palabra}` : palabra;
      if (medidor.measureText(prueba).width > maximo && fila) { filas.push(fila); fila = palabra; }
      else fila = prueba;
    });
    if (fila) filas.push(fila);
    return filas;
  };
  const nombreFilas = envolver(d.negocio, "bold 58px sans-serif", 800);
  const giroFilas = d.giro ? envolver(d.giro, "bold 34px sans-serif", 800) : [];
  const datoFilas = lineas.flatMap((linea) => envolver(linea, "30px sans-serif", 800));
  c.width = 900;
  c.height = 165 + nombreFilas.length * 68 + giroFilas.length * 48 + 18 + datoFilas.length * 46 + 55;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 900, c.height);
  g.addColorStop(0, "#06204a"); g.addColorStop(1, "#04142e");
  x.fillStyle = g; x.fillRect(0, 0, 900, c.height);
  x.strokeStyle = "rgba(212,175,55,.8)"; x.lineWidth = 4; x.strokeRect(18, 18, 864, c.height - 36);
  x.textAlign = "center";
  x.fillStyle = "#d4af37"; x.font = "bold 30px sans-serif";
  x.fillText("∞ INVERA INFINITY", 450, 80);
  let y = 165;
  x.fillStyle = "#ffffff"; x.font = "bold 58px sans-serif";
  nombreFilas.forEach((fila) => { x.fillText(fila, 450, y); y += 68; });
  x.fillStyle = "#d4af37"; x.font = "bold 34px sans-serif";
  giroFilas.forEach((fila) => { x.fillText(fila, 450, y); y += 48; });
  y += 18;
  x.fillStyle = "rgba(255,255,255,.85)"; x.font = "30px sans-serif";
  datoFilas.forEach((fila) => { x.fillText(fila, 450, y); y += 46; });
  c.toBlob((blob) => descargar("invera-card-tarjeta.png", blob), "image/png");
});

if (typeof QRCodeStyling === "undefined") {
  const respaldo = document.createElement("script");
  respaldo.src = "https://cdn.jsdelivr.net/npm/qr-code-styling@1.5.0/lib/qr-code-styling.js";
  respaldo.onload = actualizar;
  document.head.appendChild(respaldo);
}
actualizar();
