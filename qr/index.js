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
const esc = (t) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

function vcard(d) {
  const lineas = ["BEGIN:VCARD", "VERSION:3.0",
    `FN:${esc(d.negocio || "Mi negocio")}`, `ORG:${esc(d.negocio || "Mi negocio")}`];
  if (d.giro) lineas.push(`TITLE:${esc(d.giro)}`);
  if (d.telefono) lineas.push(`TEL;TYPE=WORK,VOICE:${esc(d.telefono)}`);
  if (d.whatsapp) lineas.push(`TEL;TYPE=CELL:${esc(d.whatsapp)}`);
  if (d.email) lineas.push(`EMAIL;TYPE=WORK:${esc(d.email)}`);
  if (d.direccion) lineas.push(`ADR;TYPE=WORK:;;${esc(d.direccion)};;;;`);
  if (d.url) lineas.push(`URL:${esc(d.url)}`);
  if (d.horario) lineas.push(`NOTE:Horario: ${esc(d.horario)}`);
  lineas.push("END:VCARD");
  return lineas.join("\r\n");
}

function actualizar() {
  const d = datos();
  $("tnNombre").textContent = d.negocio || "Tu negocio";
  $("tnGiro").textContent = d.giro || "Tu giro aquí";
  $("tnHorario").textContent = d.horario ? `🕐 ${d.horario}` : "";
  $("tnDireccion").textContent = d.direccion ? `📍 ${d.direccion}` : "";
  $("tnIniciales").textContent = d.negocio
    ? d.negocio.split(/\s+/).slice(0, 2).map((p) => p[0].toUpperCase()).join("") : "∞";
  const enlaces = [];
  if (d.whatsapp) enlaces.push(["WhatsApp", `https://wa.me/${soloDigitos(d.whatsapp)}`]);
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
  if (typeof QRCodeStyling === "undefined") return;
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
  el.addEventListener("input", actualizar);
  el.addEventListener("change", actualizar);
});

function descargar(nombre, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(a.href);
}

$("download-btn").addEventListener("click", () => {
  if (!datos().negocio) { actualizar(); return; }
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
  const c = document.createElement("canvas");
  c.width = 900; c.height = 560;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 900, 560);
  g.addColorStop(0, "#06204a"); g.addColorStop(1, "#04142e");
  x.fillStyle = g; x.fillRect(0, 0, 900, 560);
  x.strokeStyle = "rgba(212,175,55,.8)"; x.lineWidth = 4; x.strokeRect(18, 18, 864, 524);
  x.fillStyle = "#d4af37"; x.font = "bold 30px sans-serif"; x.textAlign = "center";
  x.fillText("∞ INVERA INFINITY", 450, 80);
  x.fillStyle = "#ffffff"; x.font = "bold 58px sans-serif";
  x.fillText(d.negocio.slice(0, 28), 450, 180);
  x.fillStyle = "#d4af37"; x.font = "bold 34px sans-serif";
  if (d.giro) x.fillText(d.giro.slice(0, 40), 450, 235);
  x.fillStyle = "rgba(255,255,255,.85)"; x.font = "30px sans-serif";
  let y = 310;
  [d.whatsapp && `WhatsApp: ${d.whatsapp}`, d.telefono && `Tel: ${d.telefono}`,
   d.email, d.direccion, d.horario && `Horario: ${d.horario}`]
    .filter(Boolean).forEach((linea) => { x.fillText(String(linea).slice(0, 48), 450, y); y += 46; });
  c.toBlob((blob) => descargar("invera-card-tarjeta.png", blob), "image/png");
});

if (typeof QRCodeStyling === "undefined") {
  const respaldo = document.createElement("script");
  respaldo.src = "https://cdn.jsdelivr.net/npm/qr-code-styling@1.5.0/lib/qr-code-styling.js";
  respaldo.onload = actualizar;
  document.head.appendChild(respaldo);
}
actualizar();
