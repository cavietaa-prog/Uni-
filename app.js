// ---------- MEMORIA ----------
let semestres = JSON.parse(localStorage.getItem("semestres")) || [];
let abierta = null; // cuál materia tengo abierta

// Nombres de los días (0 = domingo)
const dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

function guardar() {
  localStorage.setItem("semestres", JSON.stringify(semestres));
}

// Crea los 3 cortes de una materia
function crearCortes() {
  return [
    { peso: 30, componentes: [] },
    { peso: 30, componentes: [] },
    { peso: 40, componentes: [] }
  ];
}

// Si una materia vieja no tiene cortes u horario, se los ponemos
semestres.forEach(function (s) {
  s.materias.forEach(function (m) {
    if (!m.cortes) m.cortes = crearCortes();
    if (!m.horario) m.horario = [];
  });
});

// ---------- CÁLCULOS ----------
// Nota de un corte: suma de (nota x peso / 100)
function notaCorte(c) {
  let total = 0;
  c.componentes.forEach(function (x) {
    if (x.nota !== null) total += x.nota * x.peso / 100;
  });
  return total;
}

// Cuánto suman los porcentajes de un corte (debe dar 100)
function sumaPesos(c) {
  let total = 0;
  c.componentes.forEach(function (x) { total += x.peso; });
  return total;
}

// Un corte está terminado si suma 100% y todo tiene nota
function corteTerminado(c) {
  return c.componentes.length > 0 &&
    sumaPesos(c) === 100 &&
    c.componentes.every(function (x) { return x.nota !== null; });
}

// Acumulado de la materia (solo cortes terminados)
function acumulado(mat) {
  let total = 0;
  mat.cortes.forEach(function (c) {
    if (corteTerminado(c)) total += notaCorte(c) * c.peso / 100;
  });
  return total;
}

// Cuánto % de la materia falta por calificar
function pesoPendiente(mat) {
  let total = 0;
  mat.cortes.forEach(function (c) {
    if (!corteTerminado(c)) total += c.peso;
  });
  return total;
}

// El mensaje de "cuánto necesito"
function mensajeNecesaria(mat) {
  const pend = pesoPendiente(mat);
  const acum = acumulado(mat);
  if (pend === 0) {
    if (acum >= 3) return "🎉 ¡Pasaste! Nota final: " + acum.toFixed(2);
    return "Nota final: " + acum.toFixed(2) + ". No alcanzaste a pasar";
  }
  const nec = (3 - acum) / (pend / 100);
  if (nec <= 0) return "✨ Ya pasaste la materia";
  if (nec > 5) return "Ya no alcanzas a llegar a 3.0";
  return "Necesitas un " + nec.toFixed(2) + " en lo que falta (" + pend + "% de la materia)";
}

// ---------- NUEVO: PROMEDIOS ----------
// Nota final de una materia (solo si ya terminó, si no devuelve null)
function notaFinal(mat) {
  if (pesoPendiente(mat) === 0) return acumulado(mat);
  return null;
}

// Promedio de una lista de materias, ponderado por créditos
function promedioDe(materias) {
  let suma = 0;
  let creditos = 0;
  materias.forEach(function (m) {
    const n = notaFinal(m);
    if (n !== null) {
      suma += n * m.creditos;
      creditos += m.creditos;
    }
  });
  if (creditos === 0) return null;
  return suma / creditos;
}

// Promedio de un semestre
function promedioSemestre(sem) {
  return promedioDe(sem.materias);
}

// Promedio acumulado: junta las materias de todos los semestres
function promedioTotal() {
  let todas = [];
  semestres.forEach(function (s) {
    todas = todas.concat(s.materias);
  });
  return promedioDe(todas);
}

// Cuántas materias han terminado y cuántas hay en total
function contarTerminadas(materias) {
  let terminadas = 0;
  materias.forEach(function (m) {
    if (notaFinal(m) !== null) terminadas++;
  });
  return terminadas;
}

// NUEVO: tarjeta de promedio acumulado
function dibujarPromedios() {
  const cont = document.getElementById("promedios");

  if (semestres.length === 0) {
    cont.innerHTML = "";
    return;
  }

  let todas = [];
  semestres.forEach(function (s) {
    todas = todas.concat(s.materias);
  });

  const prom = promedioTotal();
  const terminadas = contarTerminadas(todas);

  let html = '<div class="promedios"><h2>Mi promedio acumulado 📊</h2>';

  if (prom === null) {
    html += '<p class="pequeno">Aún no hay materias terminadas. ' +
      "Cuando una materia tenga sus 3 cortes completos, aparece aquí.</p>";
  } else {
    html += '<p class="numeroGrande">' + prom.toFixed(2) + "</p>" +
      '<p class="pequeno">Con ' + terminadas + " de " + todas.length +
      " materias terminadas</p>";
  }

  html += "</div>";
  cont.innerHTML = html;
}

// ---------- TARJETA "HOY" ----------
function dibujarHoy() {
  const cont = document.getElementById("hoy");

  if (semestres.length === 0) {
    cont.innerHTML = "";
    return;
  }

  // El semestre actual es el último que creaste
  const i = semestres.length - 1;
  const sem = semestres[i];
  const hoy = new Date().getDay();

  // Juntar las clases de hoy
  let clases = [];
  sem.materias.forEach(function (mat, j) {
    mat.horario.forEach(function (h) {
      if (h.dia === hoy) clases.push({ mat: mat, j: j, h: h });
    });
  });

  // Ordenarlas por hora de inicio
  clases.sort(function (a, b) {
    return a.h.inicio < b.h.inicio ? -1 : 1;
  });

  let html = '<div class="hoy"><h2>Hoy, ' + dias[hoy] + " 🌷</h2>";

  if (clases.length === 0) {
    html += '<p class="sinClases">No tienes clases hoy 🎉</p>';
  } else {
    clases.forEach(function (c) {
      html +=
        '<div class="claseHoy" onclick="abrir(' + i + "," + c.j + ')">' +
        '<div class="hora">' + c.h.inicio + " – " + c.h.fin +
        (c.h.salon ? " · " + c.h.salon : "") + "</div>" +
        '<div class="nombre">' + c.mat.nombre + "</div>" +
        '<div class="estado">' + mensajeNecesaria(c.mat) + "</div>" +
        "</div>";
    });
  }

  html += "</div>";
  cont.innerHTML = html;
}

// ---------- PANTALLA PRINCIPAL ----------
function dibujarInicio() {
  dibujarHoy();
  dibujarPromedios(); // NUEVO

  const lista = document.getElementById("listaSemestres");
  lista.innerHTML = "";

  semestres.forEach(function (sem, i) {
    const caja = document.createElement("div");
    caja.className = "semestre";

    let materiasHTML = "";
    sem.materias.forEach(function (mat, j) {
      // NUEVO: si la materia ya terminó, mostramos su nota final
      const nf = notaFinal(mat);
      const textoNota = nf !== null ? " · " + nf.toFixed(2) : "";

      materiasHTML +=
        '<div class="materia" onclick="abrir(' + i + ',' + j + ')"><span>' +
        mat.nombre + "</span><span>" + mat.creditos + " créd." +
        textoNota + " ›</span></div>";
    });

    // NUEVO: promedio del semestre
    const ps = promedioSemestre(sem);
    const textoProm = ps !== null
      ? "Promedio del semestre: " + ps.toFixed(2)
      : "Promedio del semestre: aún sin materias terminadas";

    caja.innerHTML =
      "<h2>Semestre " + sem.nombre + "</h2>" +
      materiasHTML +
      '<div class="promSemestre">' + textoProm + "</div>" +
      '<div class="fila">' +
      '<input id="nom' + i + '" placeholder="Materia">' +
      '<input id="cred' + i + '" class="chico" type="number" placeholder="Créd.">' +
      '<button onclick="agregarMateria(' + i + ')">+</button>' +
      "</div>";

    lista.appendChild(caja);
  });
}

document.getElementById("agregarSemestre").addEventListener("click", function () {
  const campo = document.getElementById("nombreSemestre");
  if (campo.value.trim() === "") return;
  semestres.push({ nombre: campo.value.trim(), materias: [] });
  campo.value = "";
  guardar();
  dibujar();
});

function agregarMateria(i) {
  const nombre = document.getElementById("nom" + i).value.trim();
  const creditos = Number(document.getElementById("cred" + i).value);
  if (nombre === "" || creditos <= 0) return;
  semestres[i].materias.push({
    nombre: nombre,
    creditos: creditos,
    cortes: crearCortes(),
    horario: []
  });
  guardar();
  dibujar();
}

// ---------- PANTALLA DE DETALLE ----------
function abrir(s, m) {
  abierta = { s: s, m: m };
  dibujar();
  window.scrollTo(0, 0);
}

function volver() {
  abierta = null;
  dibujar();
}

function dibujarDetalle() {
  const mat = semestres[abierta.s].materias[abierta.m];

  let html = '<button class="volver" onclick="volver()">← Volver</button>';

  html +=
    '<div class="semestre"><h2>' + mat.nombre + "</h2>" +
    "<p>" + mat.creditos + " créditos · Acumulado: <b>" +
    acumulado(mat).toFixed(2) + "</b></p>" +
    '<div class="aviso">' + mensajeNecesaria(mat) + "</div></div>";

  // Tarjeta del horario
  html += '<div class="semestre"><h2>Horario 🗓️</h2>';

  mat.horario.forEach(function (h, j) {
    html +=
      '<div class="fila">' +
      '<span class="nombreComp">' + dias[h.dia] + " " + h.inicio + " – " + h.fin +
      (h.salon ? " · " + h.salon : "") + "</span>" +
      '<button class="borrar" onclick="borrarClase(' + j + ')">✕</button>' +
      "</div>";
  });

  html +=
    '<div class="fila"><select id="hdia">' +
    '<option value="1">Lunes</option>' +
    '<option value="2">Martes</option>' +
    '<option value="3">Miércoles</option>' +
    '<option value="4">Jueves</option>' +
    '<option value="5">Viernes</option>' +
    '<option value="6">Sábado</option>' +
    '<option value="0">Domingo</option>' +
    "</select></div>" +
    '<div class="fila">' +
    '<input id="hini" type="time">' +
    '<input id="hfin" type="time">' +
    "</div>" +
    '<div class="fila">' +
    '<input id="hsalon" placeholder="Salón (opcional)">' +
    '<button onclick="agregarClase()">+</button>' +
    "</div></div>";

  mat.cortes.forEach(function (c, k) {
    html += '<div class="semestre"><h2>Corte ' + (k + 1) + " (" + c.peso + "%)</h2>";

    c.componentes.forEach(function (x, j) {
      html +=
        '<div class="fila">' +
        '<span class="nombreComp">' + x.nombre + " (" + x.peso + "%)</span>" +
        '<input class="chico" type="number" step="0.1" min="0" max="5" placeholder="Nota" value="' +
        (x.nota === null ? "" : x.nota) +
        '" onchange="ponerNota(' + k + "," + j + ',this.value)">' +
        '<button class="borrar" onclick="borrarComp(' + k + "," + j + ')">✕</button>' +
        "</div>";
    });

    if (c.componentes.length > 0 && sumaPesos(c) !== 100) {
      html += '<p class="alerta">⚠️ Los porcentajes suman ' + sumaPesos(c) +
        "%. Deben sumar 100%.</p>";
    }

    html +=
      '<div class="fila">' +
      '<input id="cn' + k + '" placeholder="Ej: Parcial">' +
      '<input id="cp' + k + '" class="chico" type="number" placeholder="%">' +
      '<button onclick="agregarComp(' + k + ')">+</button>' +
      "</div>";

    html += '<p class="notaCorte">Nota del corte: ' + notaCorte(c).toFixed(2) + "</p>";
    html += "</div>";
  });

  document.getElementById("detalle").innerHTML = html;
}

function agregarClase() {
  const mat = semestres[abierta.s].materias[abierta.m];
  const dia = Number(document.getElementById("hdia").value);
  const inicio = document.getElementById("hini").value;
  const fin = document.getElementById("hfin").value;
  const salon = document.getElementById("hsalon").value.trim();
  if (inicio === "" || fin === "") return;
  mat.horario.push({ dia: dia, inicio: inicio, fin: fin, salon: salon });
  guardar();
  dibujar();
}

function borrarClase(j) {
  const mat = semestres[abierta.s].materias[abierta.m];
  mat.horario.splice(j, 1);
  guardar();
  dibujar();
}

function agregarComp(k) {
  const mat = semestres[abierta.s].materias[abierta.m];
  const nombre = document.getElementById("cn" + k).value.trim();
  const peso = Number(document.getElementById("cp" + k).value);
  if (nombre === "" || peso <= 0) return;
  mat.cortes[k].componentes.push({ nombre: nombre, peso: peso, nota: null });
  guardar();
  dibujar();
}

function ponerNota(k, j, valor) {
  const mat = semestres[abierta.s].materias[abierta.m];
  if (valor === "") {
    mat.cortes[k].componentes[j].nota = null;
  } else {
    let n = Number(valor);
    if (n < 0) n = 0;
    if (n > 5) n = 5;
    mat.cortes[k].componentes[j].nota = n;
  }
  guardar();
  dibujar();
}

function borrarComp(k, j) {
  const mat = semestres[abierta.s].materias[abierta.m];
  mat.cortes[k].componentes.splice(j, 1);
  guardar();
  dibujar();
}

// ---------- DIBUJAR TODO ----------
function dibujar() {
  document.getElementById("inicio").style.display = abierta ? "none" : "block";
  document.getElementById("detalle").style.display = abierta ? "block" : "none";
  if (abierta) {
    dibujarDetalle();
  } else {
    dibujarInicio();
  }
}

dibujar();
// ---------- COPIA DE SEGURIDAD ----------
function exportar() {
  const caja = document.getElementById("copia");
  caja.value = JSON.stringify(semestres);
  caja.select();
  alert("Listo. Copia todo ese texto y guárdalo en un lugar seguro (por ejemplo, en Notas o enviándotelo por WhatsApp).");
}

function importar() {
  const texto = document.getElementById("copia").value.trim();
  if (texto === "") return;
  try {
    const datos = JSON.parse(texto);
    if (!Array.isArray(datos)) throw new Error();
    if (!confirm("Esto reemplaza lo que tienes ahora. ¿Seguimos?")) return;
    semestres = datos;
    guardar();
    dibujar();
    alert("¡Copia restaurada! 🌸");
  } catch (e) {
    alert("Ese texto no parece una copia válida. Revisa que lo copiaste completo.");
  }
}