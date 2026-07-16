// =============================================
// CONFIGURACIÓN DEL JUEGO
// =============================================

const MAX_INTENTOS = 5;
const TERMINOS_BUSQUEDA = [
  "pop",
  "rock",
  "latin",
  "reggaeton",
  "hip hop",
  "hits 2020",
  "hits 2023"
];

// =============================================
// ESTADO DEL JUEGO
// =============================================

let cancionActual    = null;
let opcionesActuales = [];
let intentosUsados   = 0;
let audio            = null;
let reproduciendo    = false;

// =============================================
// FUNCIONES DE PANTALLA
// =============================================

function mostrarPantalla(id) {
  document.querySelectorAll(".pantalla").forEach(p => p.classList.remove("activa"));
  document.getElementById(id).classList.add("activa");
}

// =============================================
// LÓGICA PRINCIPAL
// =============================================

async function iniciarJuego() {
  intentosUsados   = 0;
  cancionActual    = null;
  opcionesActuales = [];

  mostrarPantalla("pantalla-juego");
  actualizarBurbujas();
  limpiarAudio();

  document.getElementById("estado-audio").textContent = "Cargando canción...";
  document.getElementById("btn-play").disabled        = true;
  document.getElementById("zona-opciones").innerHTML  = "";

  const canciones = await buscarCanciones();

  if (canciones.length < 4) {
    document.getElementById("estado-audio").textContent = "Error al cargar. Intenta de nuevo.";
    document.getElementById("btn-play").disabled = false;
    return;
  }

  const mezcladas = mezclarArreglo(canciones);
  cancionActual   = mezcladas[0];

  const opciones  = mezclarArreglo(mezcladas.slice(0, 10))
                      .filter(c => c.trackId !== cancionActual.trackId)
                      .slice(0, 3);
  opciones.push(cancionActual);
  opcionesActuales = mezclarArreglo(opciones);

  mostrarOpciones();
  document.getElementById("btn-play").disabled        = false;
  document.getElementById("estado-audio").textContent = "Presiona play para escuchar";
}

async function buscarCanciones() {
  const termino = TERMINOS_BUSQUEDA[Math.floor(Math.random() * TERMINOS_BUSQUEDA.length)];
  const url     = `https://itunes.apple.com/search?term=${encodeURIComponent(termino)}&media=music&entity=song&limit=25`;

  try {
    const respuesta = await fetch(url);
    const datos     = await respuesta.json();
    return datos.results.filter(c => c.previewUrl);
  } catch (error) {
    console.error("Error al llamar a la API de iTunes:", error);
    return [];
  }
}

// =============================================
// REPRODUCTOR DE AUDIO
// =============================================

function reproducirFragmento() {
  if (!cancionActual) return;

  if (reproduciendo && audio) {
    audio.pause();
    reproduciendo = false;
    document.getElementById("btn-play").textContent     = "▶";
    document.getElementById("estado-audio").textContent = "Pausado";
    return;
  }

  if (!audio) {
    audio = new Audio(cancionActual.previewUrl);

    audio.addEventListener("timeupdate", () => {
      const porcentaje = (audio.currentTime / audio.duration) * 100;
      document.getElementById("barra-progreso").style.width = porcentaje + "%";
    });

    audio.addEventListener("ended", () => {
      reproduciendo = false;
      document.getElementById("btn-play").textContent     = "▶";
      document.getElementById("estado-audio").textContent = "Fragmento terminado — ¿cuál es la canción?";
      document.getElementById("barra-progreso").style.width = "0%";
    });

    audio.addEventListener("error", () => {
      document.getElementById("estado-audio").textContent = "Error al reproducir. Intenta de nuevo.";
      document.getElementById("btn-play").textContent     = "▶";
      reproduciendo = false;
    });
  }

  audio.play().catch(() => {
    document.getElementById("estado-audio").textContent = "No se pudo reproducir el audio.";
  });

  reproduciendo = true;
  document.getElementById("btn-play").textContent     = "⏸";
  document.getElementById("estado-audio").textContent = "Escuchando fragmento...";
}

function limpiarAudio() {
  if (audio) {
    audio.pause();
    audio = null;
  }
  reproduciendo = false;
  document.getElementById("barra-progreso").style.width = "0%";
  document.getElementById("btn-play").textContent = "▶";
}

// =============================================
// OPCIONES Y RESPUESTAS
// =============================================

function mostrarOpciones() {
  const zona = document.getElementById("zona-opciones");
  zona.innerHTML = "";

  opcionesActuales.forEach(cancion => {
    const boton = document.createElement("button");
    boton.className   = "opcion";
    boton.textContent = `${cancion.trackName} — ${cancion.artistName}`;
    boton.onclick     = () => verificarRespuesta(cancion, boton);
    zona.appendChild(boton);
  });
}

function verificarRespuesta(cancionElegida, botonElegido) {
  const esCorrecta = cancionElegida.trackId === cancionActual.trackId;

  deshabilitarOpciones();

  if (esCorrecta) {
    botonElegido.classList.add("correcta");
    limpiarAudio();
    setTimeout(() => mostrarResultado(true), 800);
  } else {
    botonElegido.classList.add("incorrecta");
    intentosUsados++;
    actualizarBurbujas();

    if (intentosUsados >= MAX_INTENTOS) {
      resaltarCorrecta();
      limpiarAudio();
      setTimeout(() => mostrarResultado(false), 1200);
    } else {
      setTimeout(() => habilitarOpciones(botonElegido), 600);
    }
  }
}

function saltarIntento() {
  intentosUsados++;
  actualizarBurbujas();

  if (intentosUsados >= MAX_INTENTOS) {
    resaltarCorrecta();
    limpiarAudio();
    setTimeout(() => mostrarResultado(false), 1200);
  }
}

function deshabilitarOpciones() {
  document.querySelectorAll(".opcion").forEach(b => b.disabled = true);
}

function habilitarOpciones(botonIncorrecto) {
  document.querySelectorAll(".opcion").forEach(b => {
    if (b !== botonIncorrecto) b.disabled = false;
  });
}

function resaltarCorrecta() {
  document.querySelectorAll(".opcion").forEach(boton => {
    if (boton.textContent.includes(cancionActual.trackName)) {
      boton.classList.add("correcta");
    }
  });
}

// =============================================
// BURBUJAS DE INTENTOS
// =============================================

function actualizarBurbujas() {
  const contenedor = document.getElementById("burbujas-intentos");
  contenedor.innerHTML = "";

  for (let i = 0; i < MAX_INTENTOS; i++) {
    const burbuja = document.createElement("div");
    burbuja.className = "burbuja";

    if (i < intentosUsados) {
      burbuja.classList.add("usada");
    } else if (i === intentosUsados) {
      burbuja.classList.add("activa");
    }

    contenedor.appendChild(burbuja);
  }
}

// =============================================
// PANTALLA DE RESULTADO
// =============================================

function mostrarResultado(gano) {
  document.getElementById("resultado-titulo").textContent  = gano ? "¡Correcto!" : "Sin intentos";
  document.getElementById("resultado-cancion").textContent = cancionActual.trackName;
  document.getElementById("resultado-artista").textContent = cancionActual.artistName;
  mostrarPantalla("pantalla-resultado");
}

function siguienteRonda() {
  iniciarJuego();
}

// =============================================
// UTILIDADES
// =============================================

function mezclarArreglo(arr) {
  const copia = [...arr];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}