// CONSTANTES PARA GENERACIÓN DE CURP
const NUMEROS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const ABECEDARIO = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];
const CONSONANTES = [
    "B",
    "C",
    "D",
    "F",
    "G",
    "H",
    "J",
    "K",
    "L",
    "M",
    "N",
    "P",
    "Q",
    "R",
    "S",
    "T",
    "V",
    "W",
    "X",
    "Y",
    "Z",
];
const VALORES = {
    0: 0,
    1: 1,
    2: 2,
    3: 3,
    4: 4,
    5: 5,
    6: 6,
    7: 7,
    8: 8,
    9: 9,
    A: 10,
    B: 11,
    C: 12,
    D: 13,
    E: 14,
    F: 15,
    G: 16,
    H: 17,
    I: 18,
    J: 19,
    K: 20,
    L: 21,
    M: 22,
    N: 23,
    Ñ: 24,
    O: 25,
    P: 26,
    Q: 27,
    R: 28,
    S: 29,
    T: 30,
    U: 31,
    V: 32,
    W: 33,
    X: 34,
    Y: 35,
    Z: 36,
};
const VOCALES = ["A", "E", "I", "O", "U"];
const ARTICULOS_PREPOSICIONES = ["DE", "DEL", "LA", "LAS", "LOS", "Y", "VAN", "VON"];
// Partículas que se omiten cuando abren un apellido compuesto
const PARTICULAS_APELLIDO = [
    ...ARTICULOS_PREPOSICIONES,
    "DA", "DAS", "DER", "DI", "DIE", "DD", "EL", "LE", "LES", "MAC", "MC",
];
const NOMBRES_COMUNES = ["JOSE", "MARIA", "MA", "M", "J"];
const PALABRAS_INAPROPIADAS = new Set([
    "BACA",
    "BAKA",
    "BUEI",
    "BUEY",
    "CACA",
    "CACO",
    "CAGA",
    "CAGO",
    "CAKA",
    "CAKO",
    "COGE",
    "COGI",
    "COJA",
    "COJE",
    "COJI",
    "COJO",
    "COLA",
    "CULO",
    "FALO",
    "FETO",
    "GETA",
    "GUEI",
    "GUEY",
    "JETA",
    "JOTO",
    "KACA",
    "KACO",
    "KAGA",
    "KAGO",
    "KAKA",
    "KAKO",
    "KOGE",
    "KOGI",
    "KOJA",
    "KOJE",
    "KOJI",
    "KOJO",
    "KOLA",
    "KULO",
    "LILO",
    "LOCA",
    "LOCO",
    "LOKA",
    "LOKO",
    "MAME",
    "MAMO",
    "MEAR",
    "MEAS",
    "MECO",
    "MEON",
    "MIAR",
    "MION",
    "MOCO",
    "MOKO",
    "MULA",
    "MULO",
    "NACA",
    "NACO",
    "PEDA",
    "PEDO",
    "PENE",
    "PIPI",
    "PITO",
    "POPO",
    "PUTA",
    "PUTO",
    "QULO",
    "RATA",
    "ROBA",
    "ROBE",
    "ROBO",
    "RUIN",
    "SENO",
    "TETA",
    "VACA",
    "VAGA",
    "VAGO",
    "VAKA",
    "VUEI",
    "VUEY",
    "WUEI",
    "WUEY",
]);

function obtenerDatosLimpios(
    nombresRaw,
    apellidoPaternoRaw,
    apellidoMaternoRaw,
) {
    // Función auxiliar para limpiar una cadena (quitando acentos, símbolos, etc.)
    const limpiarCadena = (texto) => {
        if (!texto) return "";
        let limpio = texto.toUpperCase();

        // Reemplazo manual de acentos (más seguro que normalize en tiempo real)
        limpio = limpio
            .replace(/Á/g, "A")
            .replace(/É/g, "E")
            .replace(/Í/g, "I")
            .replace(/Ó/g, "O")
            .replace(/Ú/g, "U")
            .replace(/À/g, "A")
            .replace(/È/g, "E")
            .replace(/Ì/g, "I")
            .replace(/Ò/g, "O")
            .replace(/Ù/g, "U")
            .replace(/Ä/g, "A")
            .replace(/Ë/g, "E")
            .replace(/Ï/g, "I")
            .replace(/Ö/g, "O")
            .replace(/Ü/g, "U");

        // Abreviaturas de María/José: el punto no cuenta como carácter especial
        limpio = limpio.replace(/\bMA\./g, "MA").replace(/\b[ MJ]\./g, (m) => m.charAt(0));
        // Conservar la Ñ: en la CURP se sustituye por X al tomar
        // iniciales y consonantes internas, no se elimina.
        // Apóstrofo, guion, diagonal o punto dentro de una palabra ocupan
        // una posición de la clave y se escriben X (ej. O'Hara -> consonante X).
        limpio = limpio.replace(/['’`´.\-/]/g, "X");
        limpio = limpio.replace(/[^A-ZÑ ]/g, "");

        // Limpiar espacios múltiples y bordes
        return limpio.trim().replace(/\s+/g, " ");
    };

    // 1. Limpiar las entradas CRUDAS primero
    const nombresLimpio = limpiarCadena(nombresRaw);
    const apPaternoLimpio = limpiarCadena(apellidoPaternoRaw);
    const apMaternoLimpio = limpiarCadena(apellidoMaternoRaw);

    // 2. Convertir a arrays (ahora con datos ya limpios)
    let nombres = nombresLimpio.split(/\s+/).filter((n) => n !== "");
    let apellidoPaterno = apPaternoLimpio
        .split(/\s+/)
        .filter((ap) => ap !== "");
    let apellidoMaterno = apMaternoLimpio
        .split(/\s+/)
        .filter((am) => am !== "");

    // 3. Filtrar artículos/preposiciones
    nombres = nombres.filter((n) => !ARTICULOS_PREPOSICIONES.includes(n));

    // 4. Lógica para elegir el nombre principal
    let nombrePrincipal = "";
    if (nombres.length > 0) {
        if (NOMBRES_COMUNES.includes(nombres[0]) && nombres.length > 1) {
            nombrePrincipal = nombres[1];
        } else {
            nombrePrincipal = nombres[0];
        }
    }

    // 5. Filtrar apellidos
    let apPaternoFinal =
        apellidoPaterno.filter((ap) => !PARTICULAS_APELLIDO.includes(ap))[0] ||
        "";
    let apMaternoFinal =
        apellidoMaterno.filter((am) => !PARTICULAS_APELLIDO.includes(am))[0] ||
        "";

    return [apPaternoFinal, apMaternoFinal, nombrePrincipal];
}

function limpiarApellidos(apellidoPaternoRaw, apellidoMaternoRaw) {
    // 1. Convertir a mayúsculas y dividir en arrays
    let apPaternoArray = apellidoPaternoRaw
        .toUpperCase()
        .trim()
        .split(/\s+/)
        .filter((word) => word !== "");

    let apMaternoArray = apellidoMaternoRaw
        .toUpperCase()
        .trim()
        .split(/\s+/)
        .filter((word) => word !== "");

    // 2. Filtrar artículos/preposiciones (DE, DEL, LA, LOS, etc.)
    // Y tomar el PRIMER elemento que quede después de filtrar
    // Si el array queda vacío, devolvemos cadena vacía ""

    let apPaternoLimpio =
        apPaternoArray.filter((word) => !PARTICULAS_APELLIDO.includes(word))[0] ||
        "";

    let apMaternoLimpio =
        apMaternoArray.filter((word) => !PARTICULAS_APELLIDO.includes(word))[0] ||
        "";

    return [apPaternoLimpio, apMaternoLimpio];
}

function obtenerPrimeraLetra(palabra) {
    // Si la palabra está vacía, retornamos "X" (o lo que tu lógica Python use)
    if (!palabra || palabra.length === 0) return "X";
    const inicial = palabra.charAt(0);
    return inicial === "Ñ" ? "X" : inicial;
}

function obtenerPrimeraVocalInterna(palabra) {
    // Si la palabra tiene menos de 2 letras, no hay vocal "interna"
    if (!palabra || palabra.length < 2) return "X";

    // Recorremos la palabra empezando desde el índice 1 (después de la primera letra)
    for (let i = 1; i < palabra.length; i++) {
        const letra = palabra.charAt(i);

        // Verificamos si esa letra está en nuestra constante VOCALES
        if (VOCALES.includes(letra)) {
            return letra; // ¡Encontramos la vocal! La retornamos inmediatamente.
        }
    }

    // Si llegamos aquí, no encontramos ninguna vocal interna
    return "X";
}

// --- NUEVAS FUNCIONES PARA CONSONANTES INTERNAS ---

function obtenerPrimeraConsonanteInterna(palabra) {
    // Si la palabra tiene menos de 2 letras, no hay consonante "interna"
    if (!palabra || palabra.length < 2) return "X";

    // Recorremos la palabra empezando desde el índice 1 (después de la primera letra)
    for (let i = 1; i < palabra.length; i++) {
        const letra = palabra.charAt(i);

        // La Ñ interna cuenta como consonante y se escribe X en la CURP
        // (ej. Peña -> X, Muñoz -> X); no se salta a la siguiente letra.
        if (letra === "Ñ") return "X";
        if (CONSONANTES.includes(letra)) {
            return letra;
        }
    }

    // Si llegamos aquí, no encontramos ninguna consonante interna
    return "X";
}

function obtenerConsonantesInternas(datosLimpios) {
    const [apPaterno, apMaterno, nombre] = datosLimpios;

    const consAP = obtenerPrimeraConsonanteInterna(apPaterno);
    const consAM = obtenerPrimeraConsonanteInterna(apMaterno);
    const consNom = obtenerPrimeraConsonanteInterna(nombre);

    return consAP + consAM + consNom;
}

function obtenerInicialesNombre(datosLimpios) {
    // datosLimpios es un array: [ApellidoPaterno, ApellidoMaterno, Nombre]
    const [apPaterno, apMaterno, nombre] = datosLimpios;

    // 1. Primera letra del Apellido Paterno
    const inicialAP = obtenerPrimeraLetra(apPaterno);

    // 2. Primera vocal interna del Apellido Paterno
    const vocalAP = obtenerPrimeraVocalInterna(apPaterno);

    // 3. Primera letra del Apellido Materno
    const inicialAM = obtenerPrimeraLetra(apMaterno);

    // 4. Primera letra del Nombre
    const inicialNom = obtenerPrimeraLetra(nombre);

    // Retornamos las 4 letras concatenadas
    return inicialAP + vocalAP + inicialAM + inicialNom;
}

function validarIniciales(inicialesRaw) {
    // 1. Verificar si la palabra completa está en la lista prohibida
    if (PALABRAS_INAPROPIADAS.has(inicialesRaw)) {
        // Si está, reemplazamos la SEGUNDA letra (índice 1) por "X"
        // Ejemplo: "BACA" -> "BXCA"
        // Nota: La regla oficial suele ser cambiar la vocal interna (segunda letra)
        return inicialesRaw.charAt(0) + "X" + inicialesRaw.slice(2);
    }

    // Si no está en la lista, retornamos las iniciales originales
    return inicialesRaw;
}

function extraerFechaNacimiento(fechaRaw) {
    // fechaRaw vendrá como "YYYY-MM-DD" (ej. "2024-10-07")
    if (!fechaRaw) return "";

    // 1. Dividir la cadena por el guion "-"
    const partes = fechaRaw.split("-");

    // partes[0] = Año (2024)
    // partes[1] = Mes (10)
    // partes[2] = Día (07)

    const añoCompleto = partes[0];
    const mes = partes[1];
    const dia = partes[2];

    // 2. Obtener los dos últimos dígitos del año
    // substring(2) toma desde el índice 2 hasta el final (ej. "2024" -> "24")
    const añoCorto = añoCompleto.substring(2);

    // 3. Asegurar que mes y día tengan 2 dígitos (rellenar con '0' si es necesario)
    // .padStart(2, '0') agrega un '0' al inicio si el string tiene menos de 2 caracteres
    const mesFormateado = mes.padStart(2, "0");
    const diaFormateado = dia.padStart(2, "0");

    // 4. Concatenar todo
    return añoCorto + mesFormateado + diaFormateado;
}

function obtenerSexo() {
    return document.getElementById("sexo").value; // Retorna "H" o "M"
}

function toggleEntidad() {
    const pais = document.getElementById("paisNacimiento").value;
    const contenedorEstados = document.getElementById("contenedorEstados");
    const esMexico = pais === "MX";
    contenedorEstados.style.display = esMexico ? "block" : "none";
    document.getElementById("entidad").required = esMexico;
}

function obtenerCodigoEntidad() {
    const pais = document.getElementById("paisNacimiento").value;
    if (pais !== "MX") {
        // Nacido en el extranjero: la clave de entidad es NE,
        // sin importar el país de nacimiento.
        return "NE";
    }
    const codigo = document.getElementById("entidad").value;
    if (!codigo) {
        mostrarError("Por favor, selecciona una entidad federativa.");
        return null;
    }
    return codigo;
}

function mostrarError(mensaje) {
    const resultado = document.getElementById("resultado");
    resultado.style.display = "block";
    resultado.classList.add("es-error");
    resultado.textContent = mensaje;
}

function mostrarResultado(curp, aviso) {
    const resultado = document.getElementById("resultado");
    resultado.style.display = "block";
    resultado.classList.remove("es-error");
    resultado.innerHTML = "";
    const etiqueta = document.createElement("span");
    etiqueta.className = "resultado-etiqueta";
    etiqueta.textContent = "Tu CURP probable";
    const valor = document.createElement("strong");
    valor.className = "resultado-valor";
    valor.textContent = curp;
    const copiar = document.createElement("button");
    copiar.type = "button";
    copiar.className = "btn-copiar";
    copiar.textContent = "Copiar CURP";
    copiar.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(curp);
        } catch (error) {
            const temporal = document.createElement("textarea");
            temporal.value = curp;
            document.body.appendChild(temporal);
            temporal.select();
            document.execCommand("copy");
            temporal.remove();
        }
        copiar.textContent = "¡Copiada! ✓";
        window.setTimeout(() => {
            copiar.textContent = "Copiar CURP";
        }, 2200);
    });
    resultado.append(etiqueta, valor, copiar);
    if (aviso) {
        const nota = document.createElement("span");
        nota.className = "resultado-nota";
        nota.textContent = aviso;
        resultado.appendChild(nota);
    }
}

function obtenerDiferenciadorHomonimia(fechaInput, indiceRegistro) {
    // Leer el año directo del texto "YYYY-MM-DD": pasarlo por Date lo
    // interpreta en UTC y el 01/01/2000 caía en 1999 en horario de México.
    const anioCompleto = parseInt(String(fechaInput).slice(0, 4), 10);

    // Determinar qué array usar según el año
    if (anioCompleto <= 1999) {
        // Si es <= 1999, usamos números (0-9)
        return String(NUMEROS[indiceRegistro]);
    } else {
        // Si es > 1999, usamos letras (A-Z)
        return String(ABECEDARIO[indiceRegistro]);
    }
}

function calcularDigitoVerificador(cadenaCompleta) {
    let suma = 0;
    const longitud = cadenaCompleta.length + 1;

    for (let i = 0; i < cadenaCompleta.length; i++) {
        const letra = cadenaCompleta.charAt(i);
        const valorLetra = VALORES[letra] !== undefined ? VALORES[letra] : 0;
        const posicionInversa = longitud - i;
        suma += valorLetra * posicionInversa;
    }

    const prodHomoclave = suma % 10;
    return prodHomoclave > 0 ? (10 - prodHomoclave).toString() : "0";
}

// --- EVENTO DEL BOTÓN ---
document.getElementById("curpForm").addEventListener("submit", function (e) {
    e.preventDefault();

    // 1. Obtener valores
    const nombresInput = document.getElementById("nombre").value;
    const apPaternoInput = document.getElementById("primerApellido").value;
    const apMaternoInput = document.getElementById("segundoApellido").value;
    const fechaInput = document.getElementById("fechaNacimiento").value;

    if (!fechaInput || new Date(fechaInput + "T00:00:00") > new Date()) {
        mostrarError("Revisa la fecha de nacimiento: no puede ser una fecha futura.");
        return;
    }

    // 2. Limpiar datos
    const datosProcesados = obtenerDatosLimpios(
        nombresInput,
        apPaternoInput,
        apMaternoInput,
    );

    // 3. Calcular iniciales
    const iniciales = obtenerInicialesNombre(datosProcesados);

    // 4. VALIDAR INICIALES CON PALABRAS INAPROPIADAS
    const inicialesFinales = validarIniciales(iniciales);

    // 5. Formatear fecha
    const fechaFormateada = extraerFechaNacimiento(fechaInput);

    // 6. Obtener Sexo y Entidad
    const sexo = obtenerSexo();
    const entidad = obtenerCodigoEntidad();

    // Si la entidad falló (no seleccionó estado), detenemos aquí
    if (!entidad) return;

    // 7. Obtener consonantes internas
    const consonantes = obtenerConsonantesInternas(datosProcesados);

    // 8. Construir la parte base de la CURP
    const semiCurp =
        inicialesFinales + fechaFormateada + sexo + entidad + consonantes;

    // Indice de registro (0 por defecto)
    const numRegistrosInput =
        document.getElementById("numRegistros")?.value || "0";
    const indiceRegistro = parseInt(numRegistrosInput);

    // 4. Calcular Dígito Verificador (usando la nueva función)
    const diferenciador = obtenerDiferenciadorHomonimia(
        fechaInput,
        indiceRegistro,
    );

    // 5. Construir cadena para Homoclave (Semi-CURP + Digito Verificador)
    const cadenaParaVerificador = semiCurp + diferenciador;

    // 6. Calcular Dígito Homoclave (usando la función existente)
    const digitoVerificador = calcularDigitoVerificador(cadenaParaVerificador);

    // 7. CURP Final (18 caracteres)
    const curpFinal = cadenaParaVerificador + digitoVerificador;

    // 9. Mostrar resultado
    mostrarResultado(
        curpFinal,
        iniciales !== inicialesFinales
            ? "Las iniciales formaban una palabra no permitida y la segunda letra se cambió por X, como marca la regla."
            : "",
    );

    // Debug
    console.log("Iniciales:", iniciales);
    console.log("Iniciales Finales:", inicialesFinales);
    console.log("Fecha:", fechaFormateada);
    console.log("Sexo:", sexo);
    console.log("Entidad:", entidad);
    console.log("Consonantes:", consonantes);
    console.log("Índice Registro:", indiceRegistro);
    console.log("Diferenciador:", diferenciador);
    console.log("Dígito Verificador:", digitoVerificador);
    console.log("CURP Final:", curpFinal);
});
