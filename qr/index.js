document.addEventListener("DOMContentLoaded", () => {
    const qrContainer = document.getElementById("qrcode");
    const downloadBtn = document.getElementById("download-btn");
    const downloadVcfBtn = document.getElementById("download-vcf-btn");
    const listaTelefonos = document.getElementById("lista-telefonos");
    const btnAddTel = document.getElementById("btn-add-tel");
    const mensaje = document.getElementById("mensaje");

    const campos = {
        nombre: document.getElementById("campo-nombre"),
        titulo: document.getElementById("campo-titulo"),
        email: document.getElementById("campo-email"),
        whatsapp: document.getElementById("campo-whatsapp"),
        telegram: document.getElementById("campo-telegram"),
        url: document.getElementById("campo-url"),
        ubicacion: document.getElementById("campo-ubicacion"),
        cumple: document.getElementById("campo-cumple"),
        nota: document.getElementById("campo-nota"),
        estilo: document.getElementById("campo-estilo"),
        color: document.getElementById("campo-color"),
        fondo: document.getElementById("campo-fondo"),
    };

    let qrCode = null;

    // ---------------------------------------------------------
    // UTILIDADES VCARD
    // ---------------------------------------------------------

    // Escapa los caracteres que tienen significado en vCard 3.0.
    function escaparVCard(valor) {
        return valor
            .replace(/\\/g, "\\\\")
            .replace(/\r\n|\r|\n/g, "\\n")
            .replace(/;/g, "\\;")
            .replace(/,/g, "\\,");
    }

    // Parte líneas largas: vCard recomienda máximo 75 octetos por línea.
    function plegarLinea(linea) {
        const codificador = new TextEncoder();
        if (codificador.encode(linea).length <= 75) return linea;

        const partes = [];
        let actual = "";
        let limite = 75;
        for (const caracter of linea) {
            const bytes = codificador.encode(caracter).length;
            if (codificador.encode(actual).length + bytes > limite) {
                partes.push(actual);
                actual = " " + caracter;
                limite = 75;
            } else {
                actual += caracter;
            }
        }
        if (actual) partes.push(actual);
        return partes.join("\r\n");
    }

    function soloDigitos(valor) {
        return valor.replace(/\D/g, "");
    }

    // ---------------------------------------------------------
    // VALIDACIÓN
    // ---------------------------------------------------------

    function luminancia(hex) {
        const canales = [1, 3, 5].map((i) => {
            const valor = parseInt(hex.slice(i, i + 2), 16) / 255;
            return valor <= 0.03928
                ? valor / 12.92
                : Math.pow((valor + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * canales[0] + 0.7152 * canales[1] + 0.0722 * canales[2];
    }

    function contraste(colorA, colorB) {
        const a = luminancia(colorA);
        const b = luminancia(colorB);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }

    function validar() {
        const errores = [];

        if (!campos.nombre.value.trim()) {
            errores.push("Escribe el nombre completo para generar la tarjeta.");
        }
        if (campos.email.value.trim() && !campos.email.checkValidity()) {
            errores.push("El correo electrónico no parece válido.");
        }
        if (campos.url.value.trim() && !campos.url.checkValidity()) {
            errores.push("El sitio web debe ser una URL válida, con https://.");
        }
        if (campos.cumple.value) {
            const hoy = new Date();
            const fechaLocal = new Date(
                hoy.getFullYear(),
                hoy.getMonth(),
                hoy.getDate()
            );
            const cumple = new Date(campos.cumple.value + "T00:00:00");
            if (cumple > fechaLocal) {
                errores.push("El cumpleaños no puede ser una fecha futura.");
            }
        }
        if (
            campos.whatsapp.value.trim() &&
            soloDigitos(campos.whatsapp.value).length < 10
        ) {
            errores.push("El WhatsApp debe ser un número con lada, por ejemplo +52 55 1234 5678.");
        }
        if (contraste(campos.color.value, campos.fondo.value) < 3) {
            errores.push("El color del QR y el fondo se parecen demasiado; así puede no escanearse.");
        }

        mensaje.textContent = errores[0] || "";
        const valido = errores.length === 0 && qrCode !== null;
        downloadBtn.disabled = !valido;
        downloadVcfBtn.disabled = errores.length !== 0;
        return errores.length === 0;
    }

    // ---------------------------------------------------------
    // TELÉFONOS DINÁMICOS
    // ---------------------------------------------------------

    function agregarTelefono(enfocar = true) {
        const fila = document.createElement("div");
        fila.className = "fila-telefono";

        const selectTipo = document.createElement("select");
        selectTipo.className = "tel-tipo";
        selectTipo.setAttribute("aria-label", "Tipo de teléfono");
        ["CELL", "HOME", "WORK"].forEach((tipo) => {
            const opt = document.createElement("option");
            opt.value = tipo;
            opt.textContent =
                tipo === "CELL" ? "Celular" : tipo === "HOME" ? "Casa" : "Trabajo";
            selectTipo.appendChild(opt);
        });

        const inputNum = document.createElement("input");
        inputNum.type = "tel";
        inputNum.className = "tel-numero";
        inputNum.placeholder = "+52 55 1234 5678";
        inputNum.setAttribute("aria-label", "Número de teléfono");

        const btnBorrar = document.createElement("button");
        btnBorrar.type = "button";
        btnBorrar.className = "btn-borrar-tel";
        btnBorrar.textContent = "✕";
        btnBorrar.setAttribute("aria-label", "Borrar este teléfono");
        btnBorrar.addEventListener("click", () => {
            fila.remove();
            actualizarQR();
        });

        inputNum.addEventListener("input", actualizarQR);
        selectTipo.addEventListener("change", actualizarQR);

        fila.appendChild(selectTipo);
        fila.appendChild(inputNum);
        fila.appendChild(btnBorrar);
        listaTelefonos.appendChild(fila);

        // Solo enfocamos cuando el usuario agrega el teléfono, no al cargar.
        if (enfocar) inputNum.focus();
        actualizarQR();
    }

    btnAddTel.addEventListener("click", () => agregarTelefono(true));

    // ---------------------------------------------------------
    // CONSTRUCCIÓN DE LA VCARD
    // ---------------------------------------------------------

    function construirVCard() {
        const lineas = ["BEGIN:VCARD", "VERSION:3.0"];
        const nombre = campos.nombre.value.trim() || "Sin nombre";
        const partesNombre = nombre.split(/\s+/);
        const apellidos = partesNombre.length > 1 ? partesNombre.slice(1).join(" ") : "";

        // N es requerido por vCard 3.0 y varios importadores de Android.
        lineas.push(`N:${escaparVCard(apellidos)};${escaparVCard(partesNombre[0])};;;`);
        lineas.push(`FN:${escaparVCard(nombre)}`);

        if (campos.titulo.value.trim()) {
            lineas.push(`TITLE:${escaparVCard(campos.titulo.value.trim())}`);
        }
        if (campos.email.value.trim()) {
            lineas.push(`EMAIL:${escaparVCard(campos.email.value.trim())}`);
        }
        if (campos.url.value.trim()) {
            lineas.push(`URL:${escaparVCard(campos.url.value.trim())}`);
        }

        listaTelefonos.querySelectorAll(".fila-telefono").forEach((fila) => {
            const tipo = fila.querySelector(".tel-tipo").value;
            const numero = fila.querySelector(".tel-numero").value.trim();
            if (numero) lineas.push(`TEL;TYPE=${tipo}:${escaparVCard(numero)}`);
        });

        if (campos.whatsapp.value.trim()) {
            const digitos = soloDigitos(campos.whatsapp.value);
            if (digitos) lineas.push(`URL:https://wa.me/${digitos}`);
        }
        if (campos.telegram.value.trim()) {
            const usuario = campos.telegram.value.trim().replace(/^@/, "");
            lineas.push(`URL:https://t.me/${encodeURIComponent(usuario)}`);
        }
        if (campos.ubicacion.value.trim()) {
            lineas.push(
                `ADR;TYPE=WORK:;;${escaparVCard(campos.ubicacion.value.trim())};;;;`
            );
        }
        if (campos.cumple.value) {
            lineas.push(`BDAY:${campos.cumple.value}`);
        }
        if (campos.nota.value.trim()) {
            lineas.push(`NOTE:${escaparVCard(campos.nota.value.trim())}`);
        }

        lineas.push("END:VCARD");
        return lineas.map(plegarLinea).join("\r\n");
    }

    // ---------------------------------------------------------
    // ACTUALIZACIÓN DEL QR
    // ---------------------------------------------------------

    function actualizarQR() {
        const valido = validar();
        if (!qrCode) return;
        qrCode.update({
            data: construirVCard(),
            dotsOptions: { color: campos.color.value, type: campos.estilo.value },
            backgroundOptions: { color: campos.fondo.value },
            cornersSquareOptions: { type: "extra-rounded", color: campos.color.value },
            cornersDotOptions: { type: "dot", color: campos.color.value },
        });
        return valido;
    }

    Object.values(campos).forEach((campo) => {
        campo.addEventListener("input", actualizarQR);
        campo.addEventListener("change", actualizarQR);
    });

    // ---------------------------------------------------------
    // CARGA DE LA LIBRERÍA QR, CON RESPALDO
    // ---------------------------------------------------------

    function iniciarQR() {
        qrCode = new QRCodeStyling({
            width: 280,
            height: 280,
            type: "svg",
            data: " ",
            dotsOptions: { color: campos.color.value, type: campos.estilo.value },
            backgroundOptions: { color: campos.fondo.value },
            cornersSquareOptions: { type: "extra-rounded", color: campos.color.value },
            cornersDotOptions: { type: "dot", color: campos.color.value },
        });
        qrCode.append(qrContainer);
        actualizarQR();
    }

    if (typeof QRCodeStyling !== "undefined") {
        iniciarQR();
    } else {
        const respaldo = document.createElement("script");
        respaldo.src =
            "https://cdn.jsdelivr.net/npm/qr-code-styling@1.5.0/lib/qr-code-styling.js";
        respaldo.onload = iniciarQR;
        respaldo.onerror = () => {
            mensaje.textContent =
                "No se pudo cargar la librería del QR. Revisa tu conexión y recarga la página; aun así puedes descargar el contacto .vcf.";
            downloadBtn.disabled = true;
            validar();
        };
        document.head.appendChild(respaldo);
    }

    // Arrancamos con un teléfono listo, sin abrir el teclado en móvil.
    agregarTelefono(false);
    actualizarQR();

    // ---------------------------------------------------------
    // DESCARGAS
    // ---------------------------------------------------------

    downloadBtn.addEventListener("click", () => {
        if (!actualizarQR() || !qrCode) return;
        qrCode.download({ name: "mi-tarjeta-qr", extension: "png" });
    });

    downloadVcfBtn.addEventListener("click", () => {
        if (!validar()) return;
        const blob = new Blob([construirVCard()], { type: "text/vcard;charset=utf-8" });
        descargarBlob(blob, "mi-contacto.vcf");
    });

    function descargarBlob(blob, nombreArchivo) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = nombreArchivo;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }
});
