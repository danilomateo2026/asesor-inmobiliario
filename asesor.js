var relojOferta = null, ofertaMostrada = false, estadoLoteActivo = "DISPONIBLE", cotizData = { precio: 0, plazo: 12, titulo: "", baseWsp: "", firma: "" };
const leerJSONStorage = window.leerJSONStorage || function(k, d){ try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch(e){ return d; } };
function obtenerIdProyAsesor(){ return new URLSearchParams(window.location.search).get("proyecto") || (typeof PROYECTO_ACTUAL_ID !== "undefined" && PROYECTO_ACTUAL_ID ? PROYECTO_ACTUAL_ID : (Object.keys(typeof PROYECTOS !== "undefined" && PROYECTOS ? PROYECTOS : {})[0] || "default")); }
if (location.search.indexOf("reset=1") !== -1) { localStorage.removeItem(("arcocasas_bloqueos_" + obtenerIdProyAsesor())); }
const L = String.fromCharCode(60), R = String.fromCharCode(62);

const TIPO_UNIDAD_CFG = (typeof PROYECTO !== "undefined" && PROYECTO.tipoInmueble) ? PROYECTO.tipoInmueble : "Lote";
const ETIQUETA_UNIDAD = TIPO_UNIDAD_CFG === "Departamento" ? "Dpto." : (TIPO_UNIDAD_CFG === "Terreno" ? "Terreno" : "Lote");
const CFG = typeof PROYECTO !== "undefined" ? PROYECTO : {
  nombreEmpresa: "Tu Inmobiliaria S.A.C.",
  nombreProyecto: "Proyecto Principal",
  logoEmpresa: "logo.png",
  pinAsesor: "2026",
  numeroWhatsapp: "51900000000",
  titularCuenta: "Tu Inmobiliaria S.A.C.",
  cuentaBCP: "BCP Soles: 355-00000000-0-00 | CCI: 00235500000000000000",
  cuentaInterbank: "Interbank Soles: 500-3000000000 | CCI: 00350001300000000000",
  cuentaCajaHuancayo: "Caja Huancayo: 107-002-111000000000",
  numeroYapePlin: "Yape / Plin: 900 000 000 (Tu Inmobiliaria)",
  docPartidaSunarp: "documentos/partida-sunarp.pdf",
  docHabilitacionUrbana: "documentos/habilitacion-urbana.pdf",
  docPlanoPerimetrico: "documentos/plano-perimetrico.pdf",
  docContratoSeparacion: "documentos/contrato-separacion.pdf"
};

let inventarioLotes = {};
let loteActivoId = null;
let sesionAsesor = null;
let seMovioMapa = false;
const esMovil = () => window.innerWidth <= 768;

(function init() {
  
  const pUrl = new URLSearchParams(window.location.search);
  if (pUrl.get("asesor") && document.getElementById("login-nombre")) {
    document.getElementById("login-nombre").value = pUrl.get("asesor");
  }
  if (pUrl.get("tel") && document.getElementById("login-tel")) {
    document.getElementById("login-tel").value = pUrl.get("tel").replace(/^51/, "");
  }

  const esClienteSaas = typeof CLIENTE_SAAS_ACTIVO !== "undefined" && Boolean(CLIENTE_SAAS_ACTIVO);
  const logoFallback = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="14" fill="#1e293b"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#38bdf8" font-family="sans-serif" font-weight="800" font-size="22">IN</text></svg>');
  const _mpAs = typeof MARCA_PERSONAL !== "undefined" ? MARCA_PERSONAL : {};
  const _logoMarcaAs = (function(){ try { return localStorage.getItem("arcocasas_marca_logo_b64") || ""; } catch(_){ return ""; } })() || _mpAs.logoAsesor || "logo-gerente.png";
  const hdrLogo = document.getElementById("hdr-logo");
  hdrLogo.onerror = function() { this.onerror = null; this.src = _logoMarcaAs || logoFallback; };
  hdrLogo.src = (CFG.logoEmpresa && CFG.logoEmpresa.startsWith("data:")) ? CFG.logoEmpresa : (_logoMarcaAs || (RUTA_PROYECTO ? RUTA_PROYECTO + (CFG.logoEmpresa || "logo.png") : logoFallback));
  const _nomTitular = (_mpAs.nombreAsesor && !/nombre del asesor/i.test(_mpAs.nombreAsesor)) ? _mpAs.nombreAsesor : "Tu Inmobiliaria"; document.getElementById("hdr-empresa").innerText = (CFG.nombreEmpresa && CFG.nombreEmpresa !== "Tu Inmobiliaria S.A.C." && !/nombre del asesor/i.test(CFG.nombreEmpresa)) ? CFG.nombreEmpresa : _nomTitular;
  const _esModoCli = new URLSearchParams(window.location.search).get("modo") === "cliente";
  document.getElementById("hdr-proyecto").innerText = (CFG.nombreProyecto || (esClienteSaas ? CLIENTE_SAAS_ACTIVO.toUpperCase() : "Proyecto")) + (_esModoCli ? "" : " — Asesor");
  if (esClienteSaas) {
    try {
      const sPrev = JSON.parse(localStorage.getItem("arcocasas_sesion_asesor_" + obtenerIdProyAsesor()) || "null");
      if (sPrev && /danilo\s*mateo/i.test(String(sPrev.nombre || ""))) {
        localStorage.removeItem("arcocasas_sesion_asesor_" + obtenerIdProyAsesor());
      }
    } catch (e) {}
  }
  const guardado = localStorage.getItem("arcocasas_sesion_asesor_" + obtenerIdProyAsesor());
  if (guardado) {
    try {
      const parsed = JSON.parse(guardado);
      if (parsed && parsed.nombre && parsed.tel) {
        document.getElementById("login-nombre").value = parsed.nombre;
        document.getElementById("login-tel").value = parsed.tel;
        sesionAsesor = parsed;
        if (typeof cerrarModal === "function") cerrarModal("modal-login");
        setTimeout(() => { if (typeof activarSesionEnUI === "function") activarSesionEnUI(); }, 0);
      }
    } catch (e) {}
  }
  sincronizarEquipoProyectoAsesor(obtenerIdProyAsesor()).then(() => calcularComisionAsesorActual());
  if (!document.querySelector("#caja-mapa svg")) iniciarMapaYDatos();
})();

function procesarIngresoAsesor() {
  const nombre = document.getElementById("login-nombre").value.trim();
  const tel = document.getElementById("login-tel").value.replace(/\D/g, "");
  const pinIngresado = document.getElementById("login-pin").value.trim();

  if (nombre.length < 3) return alert("Por favor, ingresa tu nombre completo.");
  if (tel.length < 9) return alert("Ingresa tu número de WhatsApp válido (9 dígitos).");

  const espA = window.SeguridadAuth ? SeguridadAuth.verificarBloqueo("ase_" + tel) : 0;
  if (espA > 0) return alert("Demasiados intentos. Espera " + espA + " segundos.");
  const pinPersonalGuardado = localStorage.getItem("arcocasas_pin_" + tel);
  const pinInicial = String(CFG.pinAsesor || "").trim();

  if (!pinPersonalGuardado) {
    if (!pinInicial || pinIngresado !== pinInicial) { const b = window.SeguridadAuth ? SeguridadAuth.registrarFallo("ase_" + tel) : 0; return alert(b ? "Bloqueado 60s por intentos fallidos." : "PIN inicial incorrecto."); } if (window.SeguridadAuth) SeguridadAuth.limpiarFallos("ase_" + tel);
    sesionAsesor = { nombre, tel };
    cerrarModal("modal-login");
    abrirModal("modal-cambio-pin");
  } else {
    if (pinIngresado !== pinPersonalGuardado) { const b = window.SeguridadAuth ? SeguridadAuth.registrarFallo("ase_" + tel) : 0; return alert(b ? "Bloqueado 60s por intentos fallidos." : "PIN personal incorrecto."); } if (window.SeguridadAuth) SeguridadAuth.limpiarFallos("ase_" + tel);
    sesionAsesor = { nombre, tel };
    localStorage.setItem("arcocasas_sesion_asesor_" + obtenerIdProyAsesor(), JSON.stringify(sesionAsesor));
    cerrarModal("modal-login");
    activarSesionEnUI();
  }
}

function procesarCambioPin() {
  const p1 = document.getElementById("nuevo-pin-1").value.trim();
  const p2 = document.getElementById("nuevo-pin-2").value.trim();
  const pinInicial = String(CFG.pinAsesor || "").trim();

  if (p1.length < 4) return alert("El nuevo PIN debe tener al menos 4 dígitos.");
  if (p1 === pinInicial) return alert("Elige un PIN diferente a " + pinInicial);
  if (p1 !== p2) return alert("Los PIN ingresados no coinciden.");

  localStorage.setItem("arcocasas_pin_" + sesionAsesor.tel, p1);
  localStorage.setItem("arcocasas_sesion_asesor_" + obtenerIdProyAsesor(), JSON.stringify(sesionAsesor));
  cerrarModal("modal-cambio-pin");
  activarSesionEnUI();
  setTimeout(() => abrirModalFotoAsesor(true), 250);
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    if (document.getElementById("modal-login").style.display === "flex") procesarIngresoAsesor();
    else if (document.getElementById("modal-cambio-pin").style.display === "flex") procesarCambioPin();
  }
});

function activarSesionEnUI() {
  document.getElementById("hdr-proyecto").innerText = CFG.nombreProyecto || "Proyecto Inmobiliario";
  const titXl = document.querySelector("#panel-excel h3, #xl-titulo-proyecto");
  if (titXl && CFG.nombreProyecto) titXl.textContent = "📊 COTIZACIÓN — " + CFG.nombreProyecto.toUpperCase(); const elEmpA = document.getElementById("hdr-empresa"); if (elEmpA && sesionAsesor && sesionAsesor.nombre) elEmpA.innerText = sesionAsesor.nombre.toUpperCase();
  const urlObj = new URL(window.location.href);
  const proySlug = urlObj.searchParams.get("proyecto") || "";
  const dirBase = window.location.href.split("?")[0].replace("asesor.html", "");
  const telCompleto = sesionAsesor.tel.startsWith("51") ? sesionAsesor.tel : "51" + sesionAsesor.tel;
  const qProy = new URLSearchParams();
  if (proySlug) qProy.set("proyecto", proySlug);
  qProy.set("asesor", sesionAsesor.nombre);
  qProy.set("tel", telCompleto);
  const qCli = new URLSearchParams(qProy); qCli.set("modo", "cliente");
  const linkPersonal = `${dirBase}asesor.html?${qCli.toString()}`;

  const qCat = new URLSearchParams({ asesor: (sesionAsesor && sesionAsesor.nombre) || new URLSearchParams(window.location.search).get("asesor") || "Asesor", tel: telCompleto }); if (proySlug) qCat.set("proyecto", proySlug);
  const linkCatalogo = `${dirBase}catalogo.html?${qCat.toString()}`;

  document.getElementById("btn-vista-cliente").href = linkPersonal;
  document.getElementById("btn-mi-enlace").onclick = () => {
    abrirKitViralidad({
      nombre: sesionAsesor.nombre,
      tel: telCompleto,
      proyecto: (typeof CFG !== "undefined" && CFG.nombreProyecto) ? CFG.nombreProyecto : "Proyecto Inmobiliario",
      linkProyecto: linkPersonal,
      linkCatalogo: linkCatalogo
    });
  };
  if (!document.querySelector("#caja-mapa svg")) iniciarMapaYDatos();
}

async function iniciarMapaYDatos() {
  try {
    const pidAs = obtenerIdProyAsesor();
    try {
      const locAll = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
      if (locAll[pidAs]) {
        Object.assign(CFG, locAll[pidAs]);
        if (locAll[pidAs].estilos) CFG.estilos = Object.assign({}, CFG.estilos || {}, locAll[pidAs].estilos);
      }
      const svgLoc = localStorage.getItem("arcocasas_svg_local_" + pidAs);
      if (svgLoc && svgLoc.includes("<svg")) CFG.svgPlano = svgLoc;
      const bgPcLoc = localStorage.getItem("arcocasas_fondo_pc_" + pidAs) || localStorage.getItem("arcocasas_bg_local_" + pidAs);
      if (bgPcLoc) CFG.fondoPc = bgPcLoc;
      const bgMvLoc = localStorage.getItem("arcocasas_fondo_movil_" + pidAs);
      if (bgMvLoc) CFG.fondoMovil = bgMvLoc;
    } catch (_) {}
    let fbBase = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : "") || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
    if (!fbBase || fbBase === "") fbBase = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
    if (!fbBase || !fbBase.includes(".firebaseio.com") || fbBase.replace("https://","").startsWith("firebaseio.com")) fbBase = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
    if (fbBase && fbBase.startsWith("http")) {
      try {
        const [rCfg, rPl] = await Promise.all([
          fetch(`${fbBase}/inmobiliaria/${pidAs}/config.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null),
          fetch(`${fbBase}/inmobiliaria/${pidAs}/estudio_plano.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null)
        ]);
        if (rCfg && typeof rCfg === "object") {
          Object.assign(CFG, rCfg);
          if (rCfg.estilos) CFG.estilos = Object.assign({}, CFG.estilos || {}, rCfg.estilos);
          try { const _la = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}"); _la[pidAs] = Object.assign({}, _la[pidAs] || {}, CFG); localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(_la)); } catch (_) {}
          if (typeof window.actualizarCintilloGarantias === "function") window.actualizarCintilloGarantias();
        }
        if (rPl && typeof rPl === "object") {
          if (rPl.svgPlano && rPl.svgPlano.includes("<svg")) CFG.svgPlano = rPl.svgPlano;
          if (rPl.fondoPc) CFG.fondoPc = rPl.fondoPc;
          if (rPl.fondoMovil) CFG.fondoMovil = rPl.fondoMovil;
          if (rPl.estilos && typeof rPl.estilos === "object") CFG.estilos = Object.assign({}, CFG.estilos || {}, rPl.estilos);
          CFG.estilos = CFG.estilos || {};
          if (rPl.calibracionPc) CFG.estilos.calibracionPc = rPl.calibracionPc;
          if (rPl.calibracionMovil) CFG.estilos.calibracionMovil = rPl.calibracionMovil;
        }
      } catch (_) {}
    }
    if (typeof PROYECTO !== "undefined" && PROYECTO) Object.assign(PROYECTO, CFG);
    const elEmp = document.getElementById("hdr-empresa") || document.querySelector(".hdr-emp");
    if (elEmp && CFG.nombreEmpresa) elEmp.innerText = CFG.nombreEmpresa.toUpperCase();
    const elProy = document.getElementById("hdr-proyecto") || document.querySelector(".hdr-proy");
    if (elProy && CFG.nombreProyecto) elProy.innerText = CFG.nombreProyecto;
    if (typeof hidratarEstudioPlanoAsesor === "function" && typeof obtenerIdProyAsesor === "function") await hidratarEstudioPlanoAsesor(obtenerIdProyAsesor());
    if (typeof aplicarCalibracionAsesor === "function") aplicarCalibracionAsesor();
    if (typeof renderizarGarantiasHeader === "function") renderizarGarantiasHeader();

    const svgVivo = (CFG.svgPlano && CFG.svgPlano.includes("<svg")) ? CFG.svgPlano : "";
    const archivoSvg = CFG.estilos && CFG.estilos.archivoPlanoSvg ? CFG.estilos.archivoPlanoSvg : "";
    const rutaSvg = svgVivo ? ("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgVivo)) : (archivoSvg && archivoSvg.startsWith("data:") ? archivoSvg : (RUTA_PROYECTO && archivoSvg ? RUTA_PROYECTO + archivoSvg : ""));
    const caja = document.getElementById("caja-mapa");
    if (!rutaSvg) {
      caja.style.transform = "none";
      caja.innerHTML = '<div style="padding:36px 20px;text-align:center;color:#94a3b8;font-family:system-ui,sans-serif;max-width:420px;margin:60px auto;background:#0f172a;border:1px dashed #334155;border-radius:14px;"><div style="font-size:32px;margin-bottom:8px;">📐</div><div style="font-weight:800;color:#e2e8f0;font-size:15px;margin-bottom:4px;">Proyecto nuevo sin plano cargado</div><div style="font-size:12px;">Aún no se ha subido un plano SVG ni inventario para este proyecto.</div></div>';
      return;
    }
    const res = await fetch(rutaSvg + (rutaSvg.startsWith("data:") ? "" : "?v=" + Date.now()));
    let svgText = res.ok ? (await res.text()).replace(/<\?xml.*?\?>/g, "").trim() : "";
    if (!res.ok || !svgText.includes("<svg")) {
      caja.style.transform = "none";
      caja.innerHTML = '<div style="padding:36px 20px;text-align:center;color:#94a3b8;font-family:system-ui,sans-serif;max-width:420px;margin:60px auto;background:#0f172a;border:1px dashed #334155;border-radius:14px;"><div style="font-size:32px;margin-bottom:8px;">📐</div><div style="font-weight:800;color:#e2e8f0;font-size:15px;margin-bottom:4px;">Plano SVG pendiente</div><div style="font-size:12px;">Carga el plano del proyecto desde Configuración para visualizar los lotes.</div></div>';
      return;
    }
    const est = CFG.estilos || {};
    const tieneFondoActivo = esMovil()
      ? Boolean(CFG.fondoMovil || ((est.archivoTerrenoMovil || "").trim() && est.archivoTerrenoMovil.trim() !== "terreno-movil.jpg"))
      : Boolean(CFG.fondoPc || ((est.archivoTerrenoPc || "").trim() && est.archivoTerrenoPc.trim() !== "terreno.jpg"));
    const calRawPc = est.calibracionPc || est.transformPc || CFG.calibracionPc || CFG.transformPc || "";
    const calRawMv = est.calibracionMovil || est.transformMovil || CFG.calibracionMovil || CFG.transformMovil || "";
    const nomPcIni = (est.archivoTerrenoPc || "").trim();
    const tieneFondoReal = Boolean(CFG.fondoPc || CFG.fondoMovil || CFG.imagenTerreno || localStorage.getItem("arcocasas_fondo_pc_" + pidAs) || localStorage.getItem("arcocasas_bg_local_" + pidAs) || (nomPcIni && nomPcIni !== "terreno.jpg") || calRawPc || calRawMv);
    caja.style.transform = (!tieneFondoReal)
      ? "translate(0px, 0px) rotate(0deg) scale(1)"
      : (esMovil()
          ? (calRawMv || "translate(0px, 0px) rotate(0deg) scale(1)")
          : (calRawPc || "translate(0px, 0px) rotate(0deg) scale(1)"));
    caja.innerHTML = svgText;
    const svgEl = caja.querySelector("svg");
    if (svgEl) {
      svgEl.removeAttribute("width");
      svgEl.removeAttribute("height");
      svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
      svgEl.style.width = "100%";
      svgEl.style.height = "100%";
    }
    if (typeof aplicarCalibracionAsesor === "function") aplicarCalibracionAsesor();
  } catch (e) { console.error("Error SVG:", e); }

  cargarDatosInventario();
  configurarPanZoom();
  configurarEventosCotizador();
}

async function hidratarEstudioPlanoAsesor(pidAs) {
  if (window._epHidratadoAsesor === pidAs) return;
  window._epHidratadoAsesor = pidAs;
  const fbU = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (CFG && CFG.urlFirebase ? CFG.urlFirebase : "")).trim().replace(/\/+$/, "");
  if (!fbU || !fbU.includes(".firebaseio.com")) return;
  try {
    const ep = await fetch(`${fbU}/inmobiliaria/${pidAs}/estudio_plano.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null);
    if (ep && typeof ep === "object") {
      CFG.estilos = CFG.estilos || {};
      if (ep.calibracionPc) { CFG.calibracionPc = ep.calibracionPc; CFG.estilos.calibracionPc = ep.calibracionPc; }
      if (ep.calibracionMovil) { CFG.calibracionMovil = ep.calibracionMovil; CFG.estilos.calibracionMovil = ep.calibracionMovil; }
      if (ep.fondoPc) { CFG.fondoPc = ep.fondoPc; try { localStorage.setItem("arcocasas_fondo_pc_" + pidAs, ep.fondoPc); } catch(_) {} }
      if (ep.fondoMovil) { CFG.fondoMovil = ep.fondoMovil; try { localStorage.setItem("arcocasas_fondo_movil_" + pidAs, ep.fondoMovil); } catch(_) {} }
      if (ep.svgPlano) CFG.svgPlano = ep.svgPlano;
      if (Array.isArray(ep.poligonos) && ep.poligonos.length) {
        window._lotesEstudioPlano = ep.poligonos;
        ep.poligonos.forEach((p, idxP) => {
          const pid = p.id || ("LOTE-" + (p.manzana || "A") + "-" + (p.lote || (idxP + 1)));
          const prevL = inventarioLotes[pid] || {};
          const pNum = Number(prevL.precioNum || p.precio) || 0;
          inventarioLotes[pid] = {
            id: pid,
            manzana: prevL.manzana || p.manzana || "A",
            lote: String(prevL.lote || p.lote || (idxP + 1)),
            area: prevL.area || p.area || "Consultar",
            medidas: prevL.medidas || p.medidas || "Consultar",
            precioNum: pNum,
            pctPromo: Number(prevL.pctPromo || p.pctPromo || 0),
            precio: pNum > 0 ? ("S/ " + pNum.toLocaleString("es-PE")) : "Consultar",
            estado: String(p.estado || "DISPONIBLE").toUpperCase()
          };
        });
      }
      aplicarCalibracionAsesor();
      if (typeof pintarLotesEnPlano === "function") setTimeout(pintarLotesEnPlano, 120);
    }
  } catch (_) {}
}
function aplicarCalibracionAsesor() {
  if (!window._hidratandoEstudioAsesor && typeof obtenerIdProyAsesor === "function") {
    window._hidratandoEstudioAsesor = true;
    Promise.resolve(hidratarEstudioPlanoAsesor(obtenerIdProyAsesor())).finally(() => { window._hidratandoEstudioAsesor = false; });
  }
  const est = (CFG && CFG.estilos) || {};
  const caja = document.getElementById("caja-mapa");
  const lienzo = document.getElementById("lienzo-rigido");
  const imgPc = document.getElementById("img-terreno-pc");
  const imgMov = document.getElementById("img-terreno-movil");
  if (!caja) return;
  const pidAs = obtenerIdProyAsesor();
  const limpiarNom = v => { const s = String(v || "").trim(); return (!s || s.includes("✅")) ? "" : s; };
  const nomPc = limpiarNom(est.archivoTerrenoPc);
  const srcPc = CFG.fondoPc || est.fondoPc || localStorage.getItem("arcocasas_fondo_pc_" + pidAs) || localStorage.getItem("arcocasas_bg_local_" + pidAs) || ((nomPc && RUTA_PROYECTO) ? (RUTA_PROYECTO + nomPc) : "");
  const unificarPcMovil = est.unificarFondoCalibracion !== false;
  const nomMvCheck = limpiarNom(est.archivoTerrenoMovil);
  const calMov = est.calibracionMovil || est.transformMovil || CFG.calibracionMovil || CFG.transformMovil || "";
  const srcMvCheck = CFG.fondoMovil || est.fondoMovil || localStorage.getItem("arcocasas_fondo_movil_" + pidAs) || ((nomMvCheck && RUTA_PROYECTO) ? (RUTA_PROYECTO + nomMvCheck) : "") || (calMov ? srcPc : "");
  if (!unificarPcMovil && esMovil() && (srcMvCheck || calMov)) {
    if (lienzo) { lienzo.style.width = "800px"; lienzo.style.height = "1200px"; }
    if (caja) { caja.style.width = "800px"; caja.style.height = "1200px"; }
    if (imgPc) imgPc.style.display = "none";
    if (imgMov) {
      if (srcMvCheck) { imgMov.style.display = "block"; imgMov.src = srcMvCheck; imgMov.onerror = () => { if (srcPc && imgMov.src !== srcPc) imgMov.src = srcPc; else imgMov.style.display = "none"; }; }
      else { imgMov.style.display = "none"; }
    }
    const sEl = caja.querySelector("svg");
    if (sEl) { sEl.removeAttribute("width"); sEl.removeAttribute("height"); sEl.setAttribute("preserveAspectRatio", "xMidYMid meet"); sEl.style.width = "100%"; sEl.style.height = "100%"; sEl.style.display = "block"; }
    caja.style.transform = calMov || "translate(0px, 0px) rotate(0deg) scale(1)";
  } else {
    if (lienzo) { lienzo.style.width = "1376px"; lienzo.style.height = "768px"; }
    if (caja) { caja.style.width = "1376px"; caja.style.height = "768px"; }
    if (imgPc) { if (srcPc) { imgPc.style.display = "block"; imgPc.src = srcPc; imgPc.onerror = () => { imgPc.style.display = "none"; }; } else { imgPc.style.display = "none"; imgPc.removeAttribute("src"); } }
    if (imgMov) imgMov.style.display = "none";
    caja.style.transform = est.calibracionPc || est.transformPc || CFG.calibracionPc || CFG.transformPc || "translate(0px, 0px) rotate(0deg) scale(1)";
  }
}

function sincronizarListaLotes(lista) {
  if (!Array.isArray(lista)) lista = Object.values(lista || {});
  const blq = JSON.parse(localStorage.getItem(("arcocasas_bloqueos_" + obtenerIdProyAsesor())) || "{}");
  inventarioLotes = {};
  lista.forEach(function(it) {
    if (!it || !it.id) return;
    const precioNum = Number(it.precio) || 0;
    let est = String(it.estado || "DISPONIBLE").toUpperCase();
    if (blq[it.id] && est === "DISPONIBLE") est = "SEPARADO";
    inventarioLotes[it.id] = {
      id: it.id,
      manzana: it.manzana || "",
      lote: String(it.lote || it.id),
      area: it.area || "-",
      precioNum: precioNum,
      pctPromo: Number(it.pctPromo || 0),
      precioTexto: precioNum > 0 ? "S/ " + precioNum.toLocaleString("es-PE") : "Disponible",
      estado: est,
      medidas: it.medidas || "Consultar"
    };
  });
  pintarLotesEnPlano();
  actualizarSelectLotesDisponibles();
}

async function cargarDatosInventario() {
  aplicarCalibracionAsesor();
  const proyId = obtenerIdProyAsesor();
  let base = (Array.isArray(CFG.inventarioLotes) && CFG.inventarioLotes.length > 0) ? CFG.inventarioLotes : (Array.isArray(window._lotesEstudioPlano) ? window._lotesEstudioPlano : []);
  if (!base.length) {
    const ex = localStorage.getItem("arcocasas_excel_" + proyId);
    if (ex) { try { const parsed = JSON.parse(ex); if (Array.isArray(parsed) && parsed.length > 0) base = parsed; } catch (e) {} }
  }
  try {
    const blqRaw = localStorage.getItem("arcocasas_bloqueos_" + proyId);
    if (blqRaw) {
      const blqs = JSON.parse(blqRaw);
      base = base.map(b => {
        const k = String(b.id || "").trim();
        return (blqs[k] && blqs[k].estado) ? Object.assign({}, b, { estado: blqs[k].estado }) : b;
      });
    }
  } catch (e) {}
  sincronizarListaLotes(base);

  if (!CFG.urlFirebase || CFG.urlFirebase.replace("https://","").startsWith("firebaseio.com")) CFG.urlFirebase = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
  if (CFG && CFG.urlFirebase && CFG.urlFirebase.startsWith("http")) {
    try {
      const rFb = await fetch(CFG.urlFirebase.replace(/\/+$/, "") + "/inmobiliaria/" + proyId + "/lotes.json?t=" + Date.now());
      if (rFb.ok) {
        const nube = await rFb.json();
        const raw = nube && nube.lotes ? nube.lotes : nube;
        const listaFb = (Array.isArray(raw) ? raw : Object.values(raw || {})).filter(x => x && typeof x === "object");
        if (listaFb.length > 0) {
          if (!base.length) sincronizarListaLotes(listaFb);
          else {
            const mapaFb = new Map();
            listaFb.forEach(x => { const k = String(x.id || "").trim().toUpperCase(); if (k) mapaFb.set(k, x); });
            const merged = base.map(b => {
              const k = String(b.id || "").trim().toUpperCase();
              return (k && mapaFb.has(k)) ? Object.assign({}, b, mapaFb.get(k)) : b;
            });
            sincronizarListaLotes(merged);
          }
        }
      }
    } catch (e) {}
  }
}

async function sincronizarEquipoProyectoAsesor(pid) {
  const idP = pid || obtenerIdProyAsesor();
  try {
    const r = await fetch(`https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com/inmobiliaria/${idP}/equipo_asesores.json?t=${Date.now()}`);
    if (r.ok) {
      const d = await r.json();
      const arr = Array.isArray(d) ? d : (d && typeof d === "object" ? Object.values(d) : []);
      localStorage.setItem("arcocasas_equipo_asesores_" + idP, JSON.stringify(arr));
    }
  } catch (_) {}
}
function calcularComisionAsesorActual() {
  if (!sesionAsesor) return;
  const pidAct = obtenerIdProyAsesor();
  const equipo = leerJSONStorage("arcocasas_equipo_asesores_" + pidAct, []);
  const ops = leerJSONStorage("arcocasas_operaciones_asesores", []).filter(op => !op.proyectoId || op.proyectoId === pidAct);
  const telA = (sesionAsesor.tel || "").replace(/[^0-9]/g, "");
  const nomA = (sesionAsesor.nombre || "").trim().toLowerCase();
  const perfil = equipo.find(a => {
    const t = (a.tel || "").replace(/[^0-9]/g, "");
    return (telA.length >= 9 && t.endsWith(telA.slice(-9))) || ((a.nombre || "").trim().toLowerCase() === nomA);
  }) || {};
  const valCom = Number(perfil.comisionValor || 0);
  const misOps = ops.filter(op => {
    const t = (op.asesorTel || "").replace(/[^0-9]/g, "");
    return (telA.length >= 9 && t.endsWith(telA.slice(-9))) || ((op.asesorNombre || "").trim().toLowerCase() === nomA);
  });
  let total = 0, vendidas = 0, separadas = 0;
  misOps.forEach(op => {
    const ex = leerJSONStorage("arcocasas_excel_" + op.proyectoId, []);
    const f = ex.find(r => r.id === op.loteId);
    const estVivo = (inventarioLotes[op.loteId] && inventarioLotes[op.loteId].estado) || "";
    const est = String(estVivo || op.estado || (f && f.estado) || "SEPARADO").toUpperCase();
    if (est === "VENDIDO") {
      vendidas++;
      total += (valCom > 0) ? (perfil.comisionTipo === "soles" ? valCom : Number(op.precioVenta || 0) * (valCom / 100)) : 0;
    } else if (est === "SEPARADO") {
      separadas++;
    }
  });
  const elCnt = document.getElementById("cnt-comision");
  if (elCnt) elCnt.innerText = formatSoles(total);
  const badge = document.getElementById("badge-comision-asesor");
  if (badge) badge.onclick = () => {
    const m = document.getElementById("modal-mis-comisiones");
    const box = document.getElementById("contenido-mis-comisiones");
    if (!m || !box) return;
    const reglaTxt = valCom > 0
      ? (perfil.comisionTipo === "soles" ? ("S/ " + valCom.toLocaleString("es-PE") + " por lote") : (valCom + "% sobre venta"))
      : "0% (Pendiente asignar % en Panel Gerente)";
    let filas = "";
    (misOps || []).filter(o => String((inventarioLotes[o.loteId] && inventarioLotes[o.loteId].estado) || o.estado || "").toUpperCase() === "VENDIDO").forEach(o => {
      const pv = Number(o.precioVenta || 0);
      const gan = (valCom > 0) ? (perfil.comisionTipo === "soles" ? valCom : pv * (valCom / 100)) : 0;
      filas += `<div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(74,222,128,0.22);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div><strong>Lote ${o.lote || "-"}</strong> • ${o.proyecto || ""}<br><span style="font-size:0.78rem;color:#94a3b8;">Cliente: ${o.cliente || "-"} | Venta: ${formatSoles(pv)}</span></div>
        <div style="font-weight:900;color:#4ade80;font-size:0.95rem;">+${formatSoles(gan)}</div>
      </div>`;
    });
    box.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;text-align:center;">
        <div style="background:rgba(250,204,21,0.12);border:1px solid rgba(250,204,21,0.35);padding:8px;border-radius:10px;"><div style="font-size:0.72rem;color:#fde047;">Separados</div><strong style="font-size:1.1rem;">${separadas}</strong></div>
        <div style="background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.4);padding:8px;border-radius:10px;"><div style="font-size:0.72rem;color:#fca5a5;">Vendidos</div><strong style="font-size:1.1rem;">${vendidas}</strong></div>
        <div style="background:rgba(34,197,94,0.15);border:1px solid rgba(74,222,128,0.45);padding:8px;border-radius:10px;"><div style="font-size:0.72rem;color:#86efac;">Total Ganado</div><strong style="font-size:1rem;color:#4ade80;">${formatSoles(total)}</strong></div>
      </div>
      <div style="font-size:0.8rem;color:#cbd5e1;margin-bottom:10px;">📋 <b>Tu esquema asignado por Gerencia:</b> ${reglaTxt}</div>
      ${filas || '<p style="color:#94a3b8;text-align:center;padding:12px;">Aún no tienes ventas marcadas como VENDIDO.</p>'}
    `;
    m.style.display = "flex";
  };
}
async function registrarCierreLoteAsesor(lote, nuevoEstado, cliente, montoSep, precioFinal) {
  const proyKey = obtenerIdProyAsesor();
  if (typeof NubeInmobiliaria !== "undefined" && NubeInmobiliaria.obtenerConfig().activa) {
    try {
      const fbChk = NubeInmobiliaria.obtenerConfig().urlBase.replace(/\/+$/, "");
      const rChk = await fetch(`${fbChk}/inmobiliaria/${proyKey}/lotes/${encodeURIComponent(lote.id)}.json?t=${Date.now()}`);
      const dChk = rChk.ok ? await rChk.json() : null;
      if (dChk && dChk.estado && String(dChk.estado).toUpperCase() !== "DISPONIBLE") {
        await cargarDatosInventario();
        return alert("⚠️ Este lote acaba de ser " + String(dChk.estado).toUpperCase() + " por otro asesor.");
      }
    } catch (_) {}
  }
  const estUpper = nuevoEstado.toUpperCase();
  const estCap = estUpper === "VENDIDO" ? "Vendido" : "Separado";
  const bloqueos = leerJSONStorage("arcocasas_bloqueos_" + proyKey, {});
  bloqueos[lote.id] = { estado: estUpper, cliente: cliente, asesor: (sesionAsesor && sesionAsesor.nombre) || new URLSearchParams(window.location.search).get("asesor") || "Asesor" || "", fecha: Date.now() };
  localStorage.setItem("arcocasas_bloqueos_" + proyKey, JSON.stringify(bloqueos));
  const exAs = leerJSONStorage("arcocasas_excel_" + proyKey, []);
  const rAs = exAs.find(r => r.id === lote.id || r.lote === lote.lote);
  if (rAs) { rAs.estado = estCap; localStorage.setItem("arcocasas_excel_" + proyKey, JSON.stringify(exAs)); }
  const ops = leerJSONStorage("arcocasas_operaciones_asesores", []);
  const idx = ops.findIndex(o => o.loteId === lote.id && o.proyectoId === proyKey);
  const op = {
    id: idx >= 0 ? ops[idx].id : "OP-" + Date.now(), proyectoId: proyKey, proyectoNombre: CFG.nombreProyecto || proyKey,
    loteId: lote.id, loteNombre: (lote.manzana ? "Mz " + lote.manzana + " - " : "") + "Lote " + lote.lote,
    cliente: cliente, montoSeparacion: montoSep, precioVenta: Number(precioFinal || lote.precioNum || 0),
    estado: estUpper, asesorNombre: sesionAsesor.nombre || "",
    asesorTel: (sesionAsesor.tel || "").replace(/[^0-9]/g, ""), fecha: new Date().toLocaleDateString("es-PE")
  };
  if (idx >= 0) ops[idx] = op; else ops.push(op);
  localStorage.setItem("arcocasas_operaciones_asesores", JSON.stringify(ops));
  inventarioLotes[lote.id].estado = estUpper;
  if (typeof NubeInmobiliaria !== "undefined" && NubeInmobiliaria.obtenerConfig().activa) {
    await NubeInmobiliaria.actualizarNodo("lotes/" + lote.id, {
      id: lote.id, manzana: lote.manzana || "A", lote: lote.lote, area: lote.area,
      precio: Number(precioFinal || lote.precioNum || 0), estado: estCap, medidas: lote.medidas
    });
  }
  pintarLotesEnPlano();
  actualizarSelectLotesDisponibles();
  calcularComisionAsesorActual();
}
function pintarLotesEnPlano() {
  let cDisp = 0, cSep = 0, cVend = 0;
  Object.values(inventarioLotes).forEach(item => {
    if (item.estado === "DISPONIBLE") cDisp++;
    else if (item.estado === "SEPARADO") cSep++;
    else cVend++;

    const alt1 = item.id.replace(/^MZ-([A-Z0-9]+)-L0*([0-9]+)$/i, (_, m, n) => "LOTE-" + m + "-" + n.padStart(2, "0"));
    const alt2 = item.id.replace(/^LOTE-([A-Z0-9]+)-0*([0-9]+)$/i, (_, m, n) => "MZ-" + m + "-L" + n.padStart(2, "0"));
    const el = document.getElementById(item.id) || document.getElementById(alt1) || document.getElementById(alt2);
    if (!el) return;
    el.removeAttribute("fill");
    el.classList.add("lote");
    el.classList.remove("disp", "sep", "vend");
    if (item.estado === "DISPONIBLE") el.classList.add("disp");
    else if (item.estado === "SEPARADO") el.classList.add("sep");
    else el.classList.add("vend");

    el.onclick = (e) => {
      e.stopPropagation();
      if (seMovioMapa) return;
      if (String(item.estado).toUpperCase() === "DISPONIBLE" || new URLSearchParams(window.location.search).get("modo") === "cliente") abrirCotizadorParaLote(item.id);
      else {
        resaltarLoteAsesor(item.id);
        if (item.estado === "SEPARADO" && confirm(`El Lote ${item.lote} está SEPARADO.\n¿Deseas marcarlo ahora como VENTA REALIZADA para sumar tu comisión?`)) {
          registrarCierreLoteAsesor(item, "VENDIDO", "Venta concretada", 0, item.precioNum);
        } else {
          alert(`El Lote ${item.lote} está ${item.estado}.`);
        }
      }
    };
  });

  if (cDisp === 0 && cSep === 0 && cVend === 0) {
    document.querySelectorAll("#caja-mapa .lote").forEach(function(poly) {
      const fillAttr = String(poly.getAttribute("fill") || "").toLowerCase();
      const estPoly = (poly.classList.contains("vend") || fillAttr.includes("ef4444") || fillAttr.includes("fb7185")) ? "VENDIDO"
        : ((poly.classList.contains("sep") || fillAttr.includes("eab308") || fillAttr.includes("facc15")) ? "SEPARADO" : "DISPONIBLE");
      if (estPoly === "DISPONIBLE") cDisp++;
      else if (estPoly === "SEPARADO") cSep++;
      else cVend++;
      const pid = poly.id || ("LOTE-" + (cDisp + cSep + cVend));
      const partes = pid.split("-");
      const numLote = partes[partes.length - 1] || "1";
      const mzLote = partes.length >= 3 ? partes[1] : "A";
      inventarioLotes[pid] = { id: pid, manzana: mzLote, lote: numLote, area: "Consultar", precioNum: 0, precioTexto: "Consultar", estado: estPoly, medidas: "Consultar" };
      poly.removeAttribute("fill");
      poly.classList.add(estPoly === "VENDIDO" ? "vend" : (estPoly === "SEPARADO" ? "sep" : "disp"));
      poly.onclick = (e) => {
        e.stopPropagation();
        if (seMovioMapa) return;
        if (estPoly === "DISPONIBLE" || new URLSearchParams(window.location.search).get("modo") === "cliente") abrirCotizadorParaLote(pid);
        else { resaltarLoteAsesor(pid); alert(`El Lote ${numLote} está ${estPoly}.`); }
      };
    });
    if (typeof actualizarSelectLotesDisponibles === "function") actualizarSelectLotesDisponibles();
  }

  document.getElementById("cnt-disp").innerText = cDisp;
  document.getElementById("cnt-sep").innerText = cSep;
  document.getElementById("cnt-vend").innerText = cVend;
  if (typeof calcularComisionAsesorActual === "function") calcularComisionAsesorActual();
}

function configurarPanZoom() {
  const area = document.getElementById("panzoom-area");
  const visor = document.getElementById("visor");
  const lienzo = document.getElementById("lienzo-rigido");
  let escala = 1, posX = 0, posY = 0, arrastrando = false, inicioX = 0, inicioY = 0, evCache = [], prevDiff = -1;

  function calcularEscalaBase() {
    const bW = lienzo ? lienzo.offsetWidth : (esMovil() ? 800 : 1600);
    const bH = lienzo ? lienzo.offsetHeight : (esMovil() ? 1200 : 1000);
    return +Math.max(visor.clientWidth / bW, visor.clientHeight / bH).toFixed(4);
  }
  escala = calcularEscalaBase();

  function aplicarZoom() {
    const minEsc = calcularEscalaBase();
    escala = Math.max(minEsc, Math.min(6, escala));
    const bW = lienzo ? lienzo.offsetWidth : (esMovil() ? 800 : 1600);
    const bH = lienzo ? lienzo.offsetHeight : (esMovil() ? 1200 : 1000);
    const maxX = Math.max(0, (bW * escala - visor.clientWidth) / 2);
    const maxY = Math.max(0, (bH * escala - visor.clientHeight) / 2);
    posX = Math.max(-maxX, Math.min(maxX, posX));
    posY = Math.max(-maxY, Math.min(maxY, posY));
    area.style.transform = `translate(${posX}px, ${posY}px) scale(${escala})`;
  }
  aplicarZoom();

  document.getElementById("zoom-in").onclick = () => { escala = +(escala * 1.3).toFixed(3); aplicarZoom(); };
  document.getElementById("zoom-out").onclick = () => { escala = +(escala / 1.3).toFixed(3); aplicarZoom(); };
  document.getElementById("zoom-reset").onclick = () => { escala = calcularEscalaBase(); posX = 0; posY = 0; aplicarZoom(); };

  visor.addEventListener("wheel", (e) => { e.preventDefault(); escala = +(escala * (e.deltaY < 0 ? 1.15 : 0.87)).toFixed(3); aplicarZoom(); }, { passive: false });
visor.addEventListener("pointerdown", (e) => {
if (e.target.closest("#panel-excel") || e.target.closest(".controles-zoom")) return;
evCache.push(e);
if (evCache.length === 1) { arrastrando = true; seMovioMapa = false; inicioX = e.clientX - posX; inicioY = e.clientY - posY; }
});
visor.addEventListener("pointermove", (e) => {
const idx = evCache.findIndex(ev => ev.pointerId === e.pointerId);
if (idx !== -1) evCache[idx] = e;
if (evCache.length === 2) {
arrastrando = false;
const curDiff = Math.hypot(evCache[0].clientX - evCache[1].clientX, evCache[0].clientY - evCache[1].clientY);
if (prevDiff > 0) { escala = +(escala * (curDiff / prevDiff)).toFixed(3); aplicarZoom(); }
prevDiff = curDiff;
} else if (arrastrando && evCache.length === 1) {
if (Math.abs(e.clientX - inicioX - posX) > 18 || Math.abs(e.clientY - inicioY - posY) > 18) seMovioMapa = true;
posX = e.clientX - inicioX; posY = e.clientY - inicioY; aplicarZoom();
}
});
function soltarPuntero(e) {
evCache = evCache.filter(ev => ev.pointerId !== e.pointerId);
if (evCache.length < 2) prevDiff = -1;
if (evCache.length === 0) { arrastrando = false; setTimeout(() => { seMovioMapa = false; }, 60); }
}
visor.addEventListener("pointerup", soltarPuntero);
visor.addEventListener("pointercancel", soltarPuntero);
}
function actualizarSelectLotesDisponibles() {
  const select = document.getElementById("xl-select-lote");
  select.innerHTML = "";
  Object.values(inventarioLotes).filter(function(l) { return l.estado === "DISPONIBLE"; }).forEach(function(l) {
    const opt = document.createElement("option");
    opt.value = l.id;
    opt.textContent = "Lote " + l.lote + " (" + l.area + " — " + l.precioTexto + ")";
    select.appendChild(opt);
  });
}

function mostrarHaloHover(el, idHalo, grosor) {
  if (!el) return;
  const svgRoot = el.ownerSVGElement || el.parentNode;
  if (!svgRoot) return;
  const viejo = svgRoot.querySelector("#" + idHalo);
  if (viejo) viejo.remove();
  const clon = el.cloneNode(false);
  clon.id = idHalo;
  clon.removeAttribute("class");
  clon.setAttribute("fill", "none");
  clon.setAttribute("stroke", "#ffffff");
  clon.setAttribute("stroke-width", grosor || "4.5");
  clon.setAttribute("stroke-linejoin", "round");
  clon.style.pointerEvents = "none";
  svgRoot.appendChild(clon);
  svgRoot.querySelectorAll('g[pointer-events="none"], #grupo-etiquetas').forEach(g => svgRoot.appendChild(g));
}
document.addEventListener("mouseover", function(e) {
  if (window.matchMedia && !window.matchMedia("(hover: hover)").matches) return;
  const lote = e.target && e.target.closest ? e.target.closest(".lote") : null;
  if (lote) mostrarHaloHover(lote, "halo-hover-lote", "4.5");
});
document.addEventListener("mouseout", function(e) {
  const lote = e.target && e.target.closest ? e.target.closest(".lote") : null;
  if (lote) { const h = document.getElementById("halo-hover-lote"); if (h) h.remove(); }
});
function resaltarLoteAsesor(id) {
  document.querySelectorAll(".lote.seleccionado").forEach(x => {
    x.classList.remove("seleccionado");
    x.style.removeProperty("stroke");
    x.style.removeProperty("stroke-width");
  });
  ["halo-lote-activo", "halo-hover-lote"].forEach(hid => { const hOld = document.getElementById(hid); if (hOld) hOld.remove(); });
  const alt1 = id.replace(/^MZ-([A-Z0-9]+)-L0*([0-9]+)$/i, (_, m, n) => "LOTE-" + m + "-" + n.padStart(2, "0"));
  const alt2 = id.replace(/^LOTE-([A-Z0-9]+)-0*([0-9]+)$/i, (_, m, n) => "MZ-" + m + "-L" + n.padStart(2, "0"));
  const el = document.getElementById(id) || document.getElementById(alt1) || document.getElementById(alt2);
  if (el) {
    el.classList.add("seleccionado");
    el.style.setProperty("stroke", "#ffffff", "important");
    el.style.setProperty("stroke-width", "5.5px", "important");
    if (el.parentNode) el.parentNode.appendChild(el);
    const svgRoot = el.ownerSVGElement;
    if (svgRoot) {
      const grpTxt = svgRoot.querySelector("#grupo-etiquetas");
      if (grpTxt && grpTxt.parentNode) grpTxt.parentNode.appendChild(grpTxt);
    }
  }
}
function abrirCotizadorParaLote(id) {
  const keysInv = Object.keys(inventarioLotes || {});
  const idClean = String(id || "").replace(/[^0-9A-Za-z]/g, "").toUpperCase();
  const numClean = String(id || "").replace(/[^0-9]/g, "");
  const matchKey = inventarioLotes[id] ? id : (keysInv.find(k => k.replace(/[^0-9A-Za-z]/g, "").toUpperCase() === idClean || (numClean && k.endsWith(numClean))) || keysInv[0]);
  const lote = matchKey ? inventarioLotes[matchKey] : null;
  const loteFinal = lote || { id: id || 'LOTE-01', manzana: 'A', lote: String(id || '01').replace(/^.*-/, ''), area: 'Consultar', medidas: 'Consultar', precioNum: 0, precio: 'Consultar', estado: 'DISPONIBLE' };
  id = matchKey;
  loteActivoId = id;
  resaltarLoteAsesor(id);
  if (new URLSearchParams(window.location.search).get("modo") === "cliente" && typeof window.abrirTarjetaAzulCliente === "function") { window.abrirTarjetaAzulCliente(loteFinal, id); return; }
  const selXl = document.getElementById("xl-select-lote");
  if (selXl && id) selXl.value = id;
  document.getElementById("xl-area-med").innerText = (loteFinal.area || "Consultar") + " | " + (loteFinal.medidas || "Consultar");
  const pBaseLote = Number(loteFinal.precioNum || String(loteFinal.precio || "").replace(/[^0-9.]/g, "") || 0);
  const pctGer = Number(loteFinal.pctPromo || 0);
  const pListaNum = (pctGer > 0 && pBaseLote > 0) ? Math.round(pBaseLote * (1 + pctGer / 100)) : pBaseLote;
  document.getElementById("xl-precio-lista").innerText = formatSoles(pListaNum);
  const esRolGerente = new URLSearchParams(window.location.search).get("rol") === "gerente";
  const elDescXl = document.getElementById("xl-descuento");
  if (elDescXl) {
    delete elDescXl.dataset.manual;
    const descAuto = (pctGer > 0 && pBaseLote > 0) ? (pListaNum - pBaseLote) : 0;
    elDescXl.value = descAuto;
    elDescXl.readOnly = !esRolGerente;
    elDescXl.style.opacity = esRolGerente ? "1" : "0.78";
    elDescXl.title = esRolGerente ? "Editable por Gerencia" : "🔒 Controlado por Gerencia";
  }
  const sepCfg = Number(CFG.montoSeparacionPromo ?? CFG.montoSeparacion ?? 500);
  const elSep = document.getElementById("xl-separacion");
  if (elSep) {
    if (!esRolGerente || !elSep.dataset.editado || Number(elSep.value) <= 0) elSep.value = sepCfg;
    elSep.readOnly = !esRolGerente;
    elSep.style.opacity = esRolGerente ? "1" : "0.78";
    elSep.title = esRolGerente ? "Editable por Gerencia" : "🔒 Monto fijado por Gerencia";
  }
  const esContado = (CFG.modoInteres === "solo_contado" || CFG.soloContado === true);
  const elCuotas = document.getElementById("xl-cuotas");
  if (elCuotas) { if (esContado) { elCuotas.value = 1; elCuotas.disabled = true; } else { elCuotas.disabled = false; } }
  const pExcel = document.getElementById("panel-excel");
  if (pExcel) {
    if (pExcel.parentElement !== document.body) document.body.appendChild(pExcel);
    pExcel.style.setProperty("display", "block", "important");
    pExcel.style.setProperty("visibility", "visible", "important");
    pExcel.style.setProperty("opacity", "1", "important");
    pExcel.style.setProperty("z-index", "9500", "important");
  }
  recalcularExcel();
}

  window.cerrarTarjeta = function() {
    if (estadoLoteActivo === "DISPONIBLE" && !ofertaMostrada) {
      const pr = document.getElementById("promo"); if (pr) pr.style.display = "block"; ofertaMostrada = true;
    } else {
      clearTimeout(relojOferta);
      const tEl = document.getElementById("tarjeta"); if (tEl) { tEl.style.display = "none"; tEl.classList.remove("sheet-expandida"); }
      document.body.classList.remove("tarjeta-abierta");
      document.querySelectorAll(".lote.seleccionado").forEach(x => x.classList.remove("seleccionado")); if (document.activeElement) document.activeElement.blur();
    }
  };
  window.actualizarBadgeUrgenciaLote = function(d) {
    const box = document.getElementById("t-urgencia"); if (!box) return;
    if (d.estado !== "DISPONIBLE") { box.style.display = "none"; return; }
    const todos = Object.values(inventarioLotes || {}).filter(x => x && x.estado === "DISPONIBLE");
    const mz = String(d.manzana || "").trim().toUpperCase();
    const enMz = mz ? todos.filter(x => String(x.manzana || "").trim().toUpperCase() === mz) : todos;
    let msg = todos.length === 1 ? "🚨 ¡Última unidad disponible en todo el proyecto!" : (mz && enMz.length <= 4 ? "⚡ ¡Solo quedan " + enMz.length + " en Mz. " + mz + "!" : "🔥 Alta demanda: " + todos.length + " disponibles hoy");
    box.innerText = msg; box.style.display = msg ? "block" : "none";
  };
  window.recalcularCuota = function() {
    const pct = Number(document.getElementById("cotiz-slider")?.value) || 20;
    const elPct = document.getElementById("cotiz-ini-pct"); if (elPct) elPct.innerText = pct;
    const pBase = Number(cotizData.precio) || Number(String(document.getElementById('t-precio')?.innerText || '').replace(/[^0-9.]/g, '')) || 0;
    const bDesc = (CFG.activoBonoDescuento === false) ? 0 : (Number(CFG.bonoDescuentoPromo ?? (CFG.estilos && CFG.estilos.descuentoDirecto) ?? CFG.bonoDescuento) || 0);
    const neto = Math.max(0, pBase - bDesc);
    const ini = Math.round(neto * (pct / 100)), saldoBase = Math.max(0, neto - ini);
    const sinInt = (cotizData.plazo === 12), pctAplicado = sinInt ? 0 : (Number(CFG.interesMas12 || CFG.tasaTea) || 0);
    const cuota = Math.round((saldoBase * (1 + pctAplicado / 100)) / (cotizData.plazo || 12));
    const elIni = document.getElementById("cotiz-ini-monto"); if (elIni) elIni.innerText = "S/ " + ini.toLocaleString("es-PE");
    const tagTasa = document.getElementById("cotiz-tipo-tasa");
    if (tagTasa) { tagTasa.innerText = sinInt ? "12m sin intereses" : (pctAplicado > 0 ? "+" + pctAplicado + "% interés" : "Tasa a convenir"); }
    const elCuota = document.getElementById("cotiz-cuota"); if (elCuota) elCuota.innerText = "S/ " + cuota.toLocaleString("es-PE") + " / mes";
    const txt = "Hola " + (CFG.nombreEmpresa || "") + cotizData.firma + ", cotice " + cotizData.titulo + ": Inicial " + pct + "% (S/ " + ini.toLocaleString("es-PE") + ") + " + cotizData.plazo + " cuotas de S/ " + cuota.toLocaleString("es-PE");
    const btnW1 = document.getElementById("t-wsp"); if (btnW1 && cotizData.baseWsp) { const u = cotizData.baseWsp + encodeURIComponent(txt); btnW1.href = u; btnW1.onclick = e => { e.preventDefault(); window.location.href = u; }; }
  };
  window.cambiarPlazoCotiz = function(meses, btn) {
    cotizData.plazo = Number(meses) || 12;
    document.querySelectorAll(".btn-mes").forEach(b => b.classList.remove("activo"));
    if (btn) btn.classList.add("activo"); window.recalcularCuota();
  };
  window.iniciarCotizadorLote = function(d, titulo, baseWsp, firma) {
    const box = document.getElementById("box-cotizador"); if (!box) return;
    if (typeof CFG !== "undefined" && (CFG.modoInteres === "solo_contado" || CFG.soloContado === true)) {
      box.style.display = "none";
      const bCont = document.getElementById("box-oferta-contado");
      if (bCont) bCont.style.display = "block";
      return;
    }
    const pNum = Number(d.precioNum) || Number(String(d.precio || "").replace(/[^0-9.]/g, "")) || 0;
    const esContado = (CFG.modoInteres === "solo_contado" || CFG.soloContado === true);
    if (d.estado === "DISPONIBLE" && pNum > 0 && !esContado) {
      cotizData = { precio: pNum, plazo: 12, titulo, baseWsp, firma };
      const bTag = document.getElementById("cotiz-bono-tag"); if (bTag) bTag.innerText = (Number(CFG.bonoDescuento) || 0) > 0 ? "-S/ " + Number(CFG.bonoDescuento).toLocaleString("es-PE") + " bono" : "";
      const sl = document.getElementById("cotiz-slider"); if (sl) sl.value = 20;
      document.querySelectorAll(".btn-mes").forEach((b, i) => b.classList.toggle("activo", i === 0));
      box.style.display = "block"; window.recalcularCuota();
    } else { box.style.display = "none"; }
  };
  window.abrirTarjetaAzulCliente = function(d, id) {
    if (!d) return;
    try { if (typeof window.syncGarantiasCliente === "function") window.syncGarantiasCliente(); } catch (_) {}
    const pEx = document.getElementById("panel-excel"); if (pEx) pEx.style.display = "none";
    const tar = document.getElementById("tarjeta");
    const _btnComp = document.getElementById("btn-agregar-comparador");
    if (_btnComp) {
      const _dispCount = Object.values(typeof inventarioLotes !== "undefined" ? inventarioLotes : {}).filter(x => x && String(x.estado || "DISPONIBLE").toUpperCase() === "DISPONIBLE").length;
      _btnComp.style.display = (_dispCount > 2) ? "block" : "none";
    } if (!tar) return;
    if (tar.parentElement && tar.parentElement.id === "visor") document.body.appendChild(tar);
    clearTimeout(relojOferta); ofertaMostrada = false; estadoLoteActivo = d.estado || "DISPONIBLE";
    const emp = CFG.nombreEmpresa || "Inmobiliaria", proy = CFG.nombreProyecto || "Proyecto";
    const telRaw = (new URLSearchParams(location.search).get("tel") || CFG.numeroWhatsapp || "51964910011").replace(/[^0-9]/g, "");
    const telFinal = telRaw.startsWith("51") ? telRaw : "51" + telRaw;
    const asesorNom = new URLSearchParams(location.search).get("asesor") || "", firma = asesorNom ? " (Atención: " + asesorNom + ")" : "";
    const montoSep = (CFG.activoSeparacionPromo === false) ? 0 : (Number(CFG.montoSeparacionPromo ?? CFG.montoSeparacion ?? 500) || 0), bonoDesc = (Object.keys(inventarioLotes || {}).length === 1 || CFG.activoBonoDescuento === false) ? 0 : (Number(CFG.bonoDescuentoPromo ?? CFG.bonoDescuento ?? 0) || 0);
    const setT = (i, v) => { const e = document.getElementById(i); if (e) e.innerText = v; };
    setT("t-empresa", emp); setT("t-proyecto", proy);
    const elLogo = document.getElementById("t-logo"); if (elLogo && CFG.logo) elLogo.src = CFG.logo;
    const boxAs = document.getElementById("t-asesor-box"), nomAs = document.getElementById("t-asesor-nombre");
    if (boxAs && nomAs) { nomAs.innerText = asesorNom; boxAs.style.display = asesorNom ? "inline-block" : "none"; }
    const titulo = (d.manzana ? "Mz. " + d.manzana + " - " : "") + "Lote " + (d.lote || id || "");
    setT("t-titulo", titulo); setT("t-estado", estadoLoteActivo); setT("t-area", d.area || "-"); setT("t-med", d.medidas || "-");
    const pBaseCli = Number(d.precioNum || String(d.precio || "").replace(/[^0-9.]/g, "") || 0);
    const pctGerCli = Number(d.pctPromo || 0);
    const elPreCli = document.getElementById("t-precio");
    if (elPreCli) {
      if (pctGerCli > 0 && pBaseCli > 0) {
        const pListaCli = Math.round(pBaseCli * (1 + pctGerCli / 100));
        const ahorroCli = pListaCli - pBaseCli;
        elPreCli.innerHTML = `<span style="text-decoration:line-through;color:#94a3b8;font-size:0.82rem;font-weight:700;margin-right:6px;">${formatSoles(pListaCli)}</span><span style="color:#4ade80;font-weight:900;">${formatSoles(pBaseCli)}</span><div style="font-size:0.68rem;color:#fbbf24;font-weight:800;margin-top:2px;">🔥 -${pctGerCli}% DCTO (Ahorras ${formatSoles(ahorroCli)})</div>`;
      } else {
        elPreCli.innerText = d.precio || "-";
      }
    }
    const badge = document.getElementById("t-estado");
    if (badge) { badge.style.background = estadoLoteActivo === "DISPONIBLE" ? "#86efac" : (estadoLoteActivo === "SEPARADO" ? "#fde047" : "#fda4af"); badge.style.color = estadoLoteActivo === "DISPONIBLE" ? "#064e3b" : "#713f12"; }
    const elMaps = document.getElementById("t-maps"), urlM = CFG.linkGoogleMaps || CFG.googleMaps || "";
    if (elMaps) { if (urlM) { elMaps.href = urlM; elMaps.style.display = "flex"; } else elMaps.style.display = "none"; }
    const baseWsp = ["https://", "api.", "whatsapp.", "com/send?phone="].join("") + telFinal + "&text=";
    window.actualizarBadgeUrgenciaLote(d); window.iniciarCotizadorLote(d, titulo, baseWsp, firma);
    const btnW1 = document.getElementById("t-wsp"); if (btnW1) { const u1 = baseWsp + encodeURIComponent("Hola " + emp + firma + ", deseo info del " + titulo + " en " + proy); btnW1.href = u1; btnW1.onclick = e => { e.preventDefault(); window.location.href = u1; }; }
    setT("txt-bono", "S/ " + bonoDesc.toLocaleString("es-PE")); setT("txt-sep", "S/ " + montoSep.toLocaleString("es-PE"));
    const btnW2 = document.getElementById("t-wsp-promo"); if (btnW2) { const u2 = baseWsp + encodeURIComponent("Hola " + emp + firma + "! Deseo SEPARAR CON S/ " + montoSep + " el " + titulo + " en " + proy); btnW2.href = u2; btnW2.onclick = e => { e.preventDefault(); window.location.href = u2; }; }
    const sh = document.getElementById("sheet-handle"); if (sh) { sh.style.display = window.innerWidth <= 768 ? "flex" : "none"; sh.onclick = () => tar.classList.toggle("sheet-expandida"); }
    const pr = document.getElementById("promo"); if (pr) pr.style.display = "none";
    tar.style.display = "block"; document.body.classList.add("tarjeta-abierta");
    if (estadoLoteActivo === "DISPONIBLE" && pr) relojOferta = setTimeout(() => { pr.style.display = "block"; ofertaMostrada = true; }, 2500);
  };

function obtenerSlugProyectoInt() {
  return obtenerIdProyAsesor();
}
function guardarTasaInteresNube(pct) {
  const slug = obtenerSlugProyectoInt();
  localStorage.setItem("arcocasas_interes_" + slug, String(pct));
  if (typeof NubeInmobiliaria !== "undefined") {
    NubeInmobiliaria.subirDatos("interes_financiamiento", { pct: pct, ts: Date.now() });
  }
}
function recalcularExcel() {
  if (!loteActivoId || !inventarioLotes[loteActivoId]) return;
  const lote = inventarioLotes[loteActivoId];
  const pBaseRec = Number(lote.precioNum) || 0;
  const pctGerRec = Number(lote.pctPromo || 0);
  const pListaRec = (pctGerRec > 0 && pBaseRec > 0) ? Math.round(pBaseRec * (1 + pctGerRec / 100)) : pBaseRec;
  const descuento = Math.max(0, parseFloat(document.getElementById("xl-descuento").value) || 0);
  const precioFinal = Math.max(0, pListaRec - descuento);
  const esContado = (CFG.modoInteres === "solo_contado" || CFG.soloContado === true);
  const elIni = document.getElementById("xl-inicial");
  const elCuotas = document.getElementById("xl-cuotas");
  if (esContado) {
    if (elIni) { elIni.value = precioFinal; elIni.disabled = true; }
    if (elCuotas) { elCuotas.value = 1; elCuotas.disabled = true; }
  } else {
    if (elIni) elIni.disabled = false;
    if (elCuotas) elCuotas.disabled = false;
  }
  const inicial = esContado ? precioFinal : Math.max(0, parseFloat(elIni ? elIni.value : 0) || 0);
  const saldo = esContado ? 0 : Math.max(0, precioFinal - inicial);
  const meses = esContado ? 1 : Math.max(1, parseInt(elCuotas ? elCuotas.value : 1, 10) || 1);
  const filaInt = document.getElementById("fila-interes-xl");
  const inpInt = document.getElementById("xl-interes");
  const modo = esContado ? "solo_contado" : (CFG.modoInteres || ((parseFloat(CFG.tasaTea) || 0) <= 0 ? "sin_interes" : ((parseInt(CFG.mesesSinInteres, 10) || 0) > 0 ? "mixto" : "desde_mes_1")));
  const mSin = modo === "mixto" ? Math.max(0, parseInt(CFG.mesesSinInteres, 10) || 12) : 0;
  let pctInt = 0;
  if (modo === "desde_mes_1" || (modo === "mixto" && meses > mSin)) {
    if (filaInt) filaInt.style.display = "table-row";
    pctInt = Math.max(0, parseFloat(inpInt ? inpInt.value : (CFG.tasaTea || 0)) || 0);
    localStorage.setItem("arcocasas_interes_" + obtenerSlugProyectoInt(), String(pctInt));
  } else {
    if (filaInt) filaInt.style.display = "none";
  }
  const saldoConInteres = saldo * (1 + pctInt / 100);
  const cuotaMensual = esContado ? 0 : (saldoConInteres / meses);
  const lblInt = document.getElementById("xl-saldo-con-int");
  if (lblInt) lblInt.innerText = esContado ? "Pago único al contado" : ("Total fin.: " + formatSoles(saldoConInteres) + " (+" + pctInt + "%)");

  document.getElementById("xl-precio-final").innerText = formatSoles(precioFinal);
  document.getElementById("xl-saldo").innerText = esContado ? "S/ 0.00 (Contado)" : formatSoles(saldo);
  document.getElementById("xl-cuota-mensual").innerText = esContado ? "CONTADO" : formatSoles(cuotaMensual);
  document.getElementById("xl-cuota-letras").innerText = esContado ? ("SON: " + numeroALetrasSoles(precioFinal) + " (PAGO ÚNICO)") : ("SON: " + numeroALetrasSoles(cuotaMensual));
}

function configurarEventosCotizador() {
  document.getElementById("cerrar-excel").onclick = function() { document.getElementById("panel-excel").style.display = "none"; document.querySelectorAll(".lote.seleccionado").forEach(x => x.classList.remove("seleccionado")); if (document.activeElement) document.activeElement.blur(); const hOld = document.getElementById("halo-lote-activo"); if (hOld) hOld.remove(); };
  document.getElementById("xl-select-lote").onchange = function(e) { abrirCotizadorParaLote(e.target.value); };
  const slugIni = obtenerSlugProyectoInt();
  const savedInt = localStorage.getItem("arcocasas_interes_" + slugIni);
  if (savedInt !== null && document.getElementById("xl-interes")) {
    document.getElementById("xl-interes").value = savedInt;
  }
  const btnInt = document.getElementById("btn-aplicar-interes");
  if (btnInt) btnInt.onclick = function() {
    const val = prompt("Ingresa el % de interés acordado con el cliente:", document.getElementById("xl-interes").value || "10");
    if (val !== null && !isNaN(parseFloat(val))) {
      document.getElementById("xl-interes").value = Math.max(0, parseFloat(val));
      recalcularExcel();
    }
  };
  ["xl-descuento", "xl-separacion", "xl-inicial", "xl-cuotas", "xl-interes"].forEach(function(id) {
    document.getElementById(id).addEventListener("input", recalcularExcel);
  });

  document.getElementById("btn-xl-postores").onclick = function() {
    document.getElementById("postor-lote-lbl").innerText = "Todos los Lotes";
    renderizarListaPostores();
    abrirModal("modal-postores");
  };

  document.getElementById("btn-registrar-postor").onclick = function() {
    const nombreCli = document.getElementById("xl-cliente-nombre").value.trim() || "Cliente sin nombre";
    const telCli = document.getElementById("xl-cliente-tel").value.trim() || "Sin WhatsApp";
    const lote = inventarioLotes[loteActivoId];
    const ahora = new Date();
    const dia = ahora.toLocaleDateString("es-PE");
    const hora = ahora.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
    const key = "arcocasas_postores_general";
    const lista = leerJSONStorage(key, []);
    lista.unshift({ dia: dia, hora: hora, cliente: nombreCli, telefono: telCli, lote: lote ? lote.lote : "-", asesor: (sesionAsesor && sesionAsesor.nombre) || new URLSearchParams(window.location.search).get("asesor") || "Asesor" });
    localStorage.setItem(key, JSON.stringify(lista));
    renderizarListaPostores();
  };

  document.getElementById("btn-descargar-csv").onclick = function() {
    const lista = obtenerTodosLosPostores();
    if (lista.length === 0) return alert("Sin postores registrados.");
    const LF = String.fromCharCode(10);
    let csv = "Dia,Hora,Nombre,WhatsApp,Lote,Asesor" + LF;
    lista.forEach(function(p) {
      csv += "\"" + p.dia + "\",\"" + p.hora + "\",\"" + p.cliente + "\",\"" + p.telefono + "\",\"" + p.lote + "\",\"" + p.asesor + "\"" + LF;
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const _idProyCsv = (typeof PROYECTO !== "undefined" && PROYECTO.id ? PROYECTO.id : "Proyecto").replace(/[^a-zA-Z0-9_-]/g, "_");
    a.download = "Postores_General_" + _idProyCsv + ".csv";
    a.click();
    const resumen = lista.map(function(p, i) {
      return (i + 1) + ". [" + p.dia + " " + p.hora + "] " + p.cliente + " | WSP: " + p.telefono + " | Lote " + p.lote;
    }).join(LF);
    abrirWhatsapp(sesionAsesor.tel, "📋 *REPORTE GENERAL DE POSTORES*" + LF + "Proyecto: " + CFG.nombreProyecto + LF + "Asesor: " + sesionAsesor.nombre + LF + LF + resumen);
  };

  document.getElementById("btn-xl-proforma").onclick = () => {
    const _mpP = typeof MARCA_PERSONAL !== "undefined" ? MARCA_PERSONAL : {};
    const _aseP = sesionAsesor || { nombre: _mpP.nombreAsesor || CFG.nombreEmpresa || "Gerencia", tel: String(_mpP.whatsappAsesor || CFG.numeroWhatsapp || "").replace(/\D/g, "") };
    const lote = inventarioLotes[loteActivoId] || { manzana: "A", lote: "01", area: "-", medidas: "-", precioNum: 0 };
    const cliente = document.getElementById("xl-cliente-nombre").value.trim() || "Estimado(a) Cliente";
    const telCli = document.getElementById("xl-cliente-tel").value.trim();
    const esContP = (CFG.modoInteres === "solo_contado" || CFG.soloContado === true);
    const totalLotesProy = Object.keys(inventarioLotes || {}).length;
    const inpDescEl = document.getElementById("xl-descuento");
    const descManual = Math.max(0, parseFloat(inpDescEl?.value) || 0);
    const pBaseReal = Number(lote.precioNum) || Number(String(lote.precio || "").replace(/[^0-9.]/g, "")) || 0;
    const pctGerProf = Number(lote.pctPromo || 0);
    const pListaNum = (pctGerProf > 0 && pBaseReal > 0) ? Math.round(pBaseReal * (1 + pctGerProf / 100)) : pBaseReal;
    const descMostrarNum = descManual;
    const pFinalNum = Math.max(0, pListaNum - descMostrarNum);
    const pLista = formatSoles(pListaNum), desc = formatSoles(descMostrarNum), pFinal = formatSoles(pFinalNum);
    const sepIn = parseFloat(document.getElementById("xl-separacion").value) || 0;
    const sepRealNum = sepIn > 0 ? sepIn : Number(CFG.montoSeparacionPromo ?? CFG.montoSeparacion ?? 500);
    const sep = formatSoles(sepRealNum), saldoCont = formatSoles(Math.max(0, pFinalNum - sepRealNum));
    const ini = formatSoles(parseFloat(document.getElementById("xl-inicial").value) || 0);
    const meses = document.getElementById("xl-cuotas").value;
    const pctIntP = (!esContP && document.getElementById("fila-interes-xl")?.style.display !== "none") ? (parseFloat(document.getElementById("xl-interes").value) || 0) : 0;
    const cuota = document.getElementById("xl-cuota-mensual").innerText;
    const letrasLimpio = (typeof numeroALetrasSoles === "function") ? numeroALetrasSoles(pFinalNum) : document.getElementById("xl-cuota-letras").innerText.replace(/\(PAGO ÚNICO\)/gi, "").trim();
    const letrasCuota = document.getElementById("xl-cuota-letras").innerText;
    const unidad = (lote.manzana ? "Mz. " + lote.manzana + " • " : "") + ETIQUETA_UNIDAD + " " + lote.lote;
    const titular = (CFG.titularCuenta || CFG.nombreEmpresa || _aseP.nombre || "Titular Oficial").trim();
    const rucTxt = CFG.rucEmpresa ? " | RUC: " + CFG.rucEmpresa : "";
    const ctas = [
      CFG.activoBCP !== false && CFG.cuentaBCP ? "• BCP: " + CFG.cuentaBCP : "",
      CFG.activoInterbank !== false && CFG.cuentaInterbank ? "• Interbank: " + CFG.cuentaInterbank : "",
      CFG.activoCaja !== false && CFG.cuentaCajaHuancayo ? "• Caja Huancayo: " + CFG.cuentaCajaHuancayo : "",
      CFG.activoYape !== false && CFG.numeroYapePlin ? "• Yape / Plin: " + CFG.numeroYapePlin : ""
    ].filter(Boolean);
    const estCfg = CFG.estilos || {};
    const gars = [estCfg.garantia1 || CFG.garantia1, estCfg.garantia2 || CFG.garantia2, estCfg.garantia3 || CFG.garantia3].filter(Boolean);
    const pagoHtml = esContP
      ? `${L}strong${R}Modalidad:${L}/strong${R} Pago Único al Contado${L}br${R}${L}strong${R}Separación (Reserva):${L}/strong${R} ${sep} | ${L}strong${R}Saldo a cancelar:${L}/strong${R} ${saldoCont}${L}br${R}${L}strong${R}Total a pagar:${L}/strong${R} ${L}strong${R}${pFinal}${L}/strong${R} (${letrasLimpio})${L}hr${R}`
      : `${L}strong${R}Separación:${L}/strong${R} ${sep}${pctIntP > 0 ? " (+" + pctIntP + "% TEA)" : " (Sin interés)"} | ${L}strong${R}Inicial:${L}/strong${R} ${ini}${L}br${R}${L}strong${R}Plan:${L}/strong${R} ${meses} cuotas de ${L}strong${R}${cuota}${L}/strong${R} (${letrasCuota})${L}hr${R}`;
    const ctasHtml = ctas.length
      ? ctas.map(c => {
        const sinBala = c.replace(/^•\s*/, "");
        const idxDosPts = sinBala.indexOf(":");
        const banco = idxDosPts > -1 ? sinBala.slice(0, idxDosPts).trim() : "Cuenta";
        const resto = idxDosPts > -1 ? sinBala.slice(idxDosPts + 1).trim() : sinBala;
        const partes = resto.split(/\s*\/\s*/).map(p => p.trim()).filter(Boolean);
        const icono = /yape|plin/i.test(banco) ? "📱" : "🏦";
        const lineasHtml = partes.map(p => `<div style="font-family:monospace;font-size:0.74rem;color:#334155;margin-top:2px;">${p}</div>`).join("");
        return `<div style="padding:7px 10px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;margin-top:6px;"><div style="font-size:0.76rem;font-weight:800;color:#0f172a;">${icono} ${banco}</div>${lineasHtml}</div>`;
      }).join("")
      : `<div style="font-size:0.76rem;color:#475569;margin-top:4px;">Solicitar cuenta oficial al asesor</div>`;
    const garsHtml = gars.length
      ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">${gars.map(g => `<span style="background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;padding:3px 8px;border-radius:999px;font-size:0.7rem;font-weight:800;">✓ ${g}</span>`).join("")}</div>`
      : "";
    const liqHtml = esContP
      ? `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:0.78rem;"><span>Separación (Reserva):</span><strong>${sep}</strong></div>
         <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:0.78rem;"><span>Saldo a Cancelar (Contado):</span><strong>${saldoCont}</strong></div>
         <div style="margin-top:6px;padding:8px 10px;background:#ecfdf5;border:1px solid #6ee7b7;border-radius:8px;display:flex;justify-content:space-between;align-items:center;">
           <span style="font-size:0.76rem;font-weight:800;color:#065f46;">TOTAL CONTADO</span>
           <span style="font-size:1.05rem;font-weight:900;color:#047857;">${pFinal}</span>
         </div>
         <div style="font-size:0.68rem;color:#475569;margin-top:4px;font-style:italic;">Son: ${letrasLimpio}</div>`
      : `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:0.78rem;"><span>Separación${pctIntP > 0 ? " (+" + pctIntP + "% TEA)" : " (Sin interés)"}:</span><strong>${sep}</strong></div>
         <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:0.78rem;"><span>Cuota Inicial:</span><strong>${ini}</strong></div>
         <div style="margin-top:6px;padding:8px 10px;background:#eff6ff;border:1px solid #93c5fd;border-radius:8px;display:flex;justify-content:space-between;align-items:center;">
           <span style="font-size:0.76rem;font-weight:800;color:#1e40af;">${meses} CUOTAS DE</span>
           <span style="font-size:1.05rem;font-weight:900;color:#1d4ed8;">${cuota}</span>
         </div>
         <div style="font-size:0.68rem;color:#475569;margin-top:4px;font-style:italic;">${letrasCuota}</div>`;

    document.getElementById("contenido-proforma").innerHTML = `
      <div style="background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;padding:12px 14px;border-radius:10px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <div style="font-size:0.66rem;letter-spacing:0.08em;color:#38bdf8;font-weight:800;">${(CFG.nombreEmpresa || "INMOBILIARIA").toUpperCase()}</div>
          <div style="font-size:0.95rem;font-weight:900;">${CFG.nombreProyecto || "Proyecto Inmobiliario"}</div>
        </div>
        <div style="text-align:right;font-size:0.68rem;line-height:1.35;">
          <span style="background:rgba(16,185,129,0.2);color:#6ee7b7;border:1px solid rgba(110,231,183,0.4);padding:2px 7px;border-radius:999px;font-weight:800;">VÁLIDA 48H</span><br/>
          <span style="color:#cbd5e1;">${new Date().toLocaleDateString("es-PE")}</span>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
        <div style="background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;">
          <div style="font-size:0.64rem;font-weight:800;color:#64748b;text-transform:uppercase;">Cliente / Prospecto</div>
          <div style="font-size:0.8rem;font-weight:800;color:#0f172a;">${cliente}</div>
          ${telCli ? `<div style="font-size:0.72rem;color:#475569;">📱 ${telCli}</div>` : ""}
        </div>
        <div style="background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;">
          <div style="font-size:0.64rem;font-weight:800;color:#64748b;text-transform:uppercase;">Asesor Ejecutivo</div>
          <div style="font-size:0.8rem;font-weight:800;color:#0f172a;">${_aseP.nombre}</div>
          <div style="font-size:0.72rem;color:#475569;">📱 ${_aseP.tel || "-"}</div>
        </div>
      </div>
      <div style="background:#fff;border:1px solid #cbd5e1;border-radius:9px;padding:9px 11px;margin-bottom:10px;">
        <div style="font-size:0.66rem;font-weight:800;color:#0284c7;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:4px;">📐 Ficha Técnica del Inmueble</div>
        <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:#0f172a;"><span><strong>${unidad}</strong></span><span>Área: <strong>${lote.area || "-"}</strong></span></div>
        <div style="font-size:0.74rem;color:#475569;margin-top:2px;">Medidas: ${lote.medidas || "-"}</div>
      </div>
      <div style="background:#fff;border:1px solid #cbd5e1;border-radius:9px;padding:10px 11px;margin-bottom:10px;">
        <div style="font-size:0.66rem;font-weight:800;color:#0284c7;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">💰 Liquidación Financiera</div>
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:#64748b;"><span>Precio de Lista:</span><span style="${descMostrarNum > 0 ? "text-decoration:line-through;" : "font-weight:700;color:#0f172a;"}">${pLista}</span></div>
        ${descMostrarNum > 0 ? `<div style="display:flex;justify-content:space-between;font-size:0.78rem;color:#059669;font-weight:800;padding:3px 0;"><span>Descuento Promocional:</span><span>-${desc}</span></div>` : ""}
        <div style="display:flex;justify-content:space-between;font-size:0.84rem;color:#0f172a;font-weight:900;border-top:1px dashed #cbd5e1;margin-top:4px;padding-top:5px;"><span>Precio Final:</span><span>${pFinal}</span></div>
        <div style="margin-top:6px;border-top:1px solid #e2e8f0;padding-top:5px;">${liqHtml}</div>
      </div>
      ${garsHtml ? `<div style="margin-bottom:10px;"><div style="font-size:0.66rem;font-weight:800;color:#475569;text-transform:uppercase;">🛡️ Respaldo Legal</div>${garsHtml}</div>` : ""}
      <div>
        <div style="font-size:0.66rem;font-weight:800;color:#475569;text-transform:uppercase;">🏦 Cuentas Oficiales (${titular}${rucTxt})</div>
        ${ctasHtml}
      </div>`;
    window.ULTIMA_PROFORMA_PDF = { cliente, telefonoCliente: telCli || "-", asesorNombre: _aseP.nombre, asesorTel: _aseP.tel, unidad, area: lote.area || "-", medidas: lote.medidas || "-", precioLista: pLista, descuento: desc, precioFinal: pFinal, separacion: sep, inicial: esContP ? saldoCont : ini, saldoFinanciar: esContP ? "S/ 0.00" : formatSoles(Math.max(0, pFinalNum - sepRealNum - (parseFloat(document.getElementById("xl-inicial").value) || 0))), meses: esContP ? "1 (Pago Único al Contado)" : meses, cuotaMensual: esContP ? pFinal : cuota, cuotaLetras: esContP ? letrasLimpio : letrasCuota };
    abrirModal("modal-proforma");
    const telLimpio = telCli.replace(/[^0-9]/g, ""), destino = telLimpio.length >= 9 ? telLimpio : _aseP.tel, nl = String.fromCharCode(10);
    const textoWsp = ["*PROFORMA LEGAL — " + (CFG.nombreEmpresa || "INMOBILIARIA").toUpperCase() + "*", "📍 *" + (CFG.nombreProyecto || "Proyecto Inmobiliario") + "*", "👤 *Cliente:* " + cliente, "🏡 *" + unidad + "* (" + (lote.area || "-") + ")", "🏷️ *Precio Lista:* " + pLista + (descMostrarNum > 0 ? " | *Descuento:* -" + desc : ""), "💰 *Precio Final:* " + pFinal, esContP ? ("🔒 *Separación:* " + sep + " | *Saldo al contado:* " + saldoCont) : ("🔒 *Separación:* " + sep + " | *Inicial:* " + ini), esContP ? ("💵 *Modalidad:* Pago Único al Contado (" + letrasLimpio + ")") : ("📅 *Plan:* " + meses + " cuotas de *" + cuota + "* (" + letrasCuota + ")"), ctas.length ? ("🏦 *Cuentas (" + titular + rucTxt + "):*" + nl + ctas.join(nl)) : ("🏦 *Titular:* " + titular + " (Solicitar cuenta oficial al asesor)"), "⏳ *Cotización válida por 48 horas.*", "🧑‍💼 *Asesor:* " + _aseP.nombre].join(nl);
    document.getElementById("btn-enviar-proforma-wsp").href = construirUrlWhatsapp(destino, textoWsp);
  };

  document.getElementById("btn-xl-docs").onclick = () => {
    const telCli = document.getElementById("xl-cliente-tel").value.trim();
    document.getElementById("docs-cliente-lbl").innerText = telCli || "Ingresa teléfono en hoja";
    const base = window.location.href.substring(0, window.location.href.lastIndexOf("/") + 1);
    const docs = [
      { nombre: "📜 Partida Registral SUNARP", url: base + (RUTA_PROYECTO + (CFG.docPartidaSunarp || "documentos/partida-sunarp.pdf")) },
      { nombre: "🏘️ Habilitación Urbana", url: base + (RUTA_PROYECTO + (CFG.docHabilitacionUrbana || "documentos/habilitacion-urbana.pdf")) },
      { nombre: "📐 Plano Perimétrico", url: base + (RUTA_PROYECTO + (CFG.docPlanoPerimetrico || "documentos/plano-perimetrico.pdf")) },
      { nombre: "📝 Contrato de Separación", url: base + (RUTA_PROYECTO + (CFG.docContratoSeparacion || "documentos/contrato-separacion.pdf")) }
    ];
    const cont = document.getElementById("lista-docs-legales");
    cont.innerHTML = "";
    docs.forEach(d => {
      const div = document.createElement("div");
      div.className = "doc-item";
      const sp = document.createElement("span");
      sp.innerText = d.nombre;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-enviar-doc";
      btn.innerText = "📲 Enviar";
      btn.onclick = () => {
        const destino = telCli.length >= 9 ? telCli : sesionAsesor.tel;
        abrirWhatsapp(destino, `Documento oficial *${CFG.nombreEmpresa}* (${CFG.nombreProyecto}):\n*${d.nombre}*\n🔗 ${d.url}`);
      };
      div.appendChild(sp);
      div.appendChild(btn);
      cont.appendChild(div);
    });
    abrirModal("modal-docs");
  };

  document.getElementById("btn-xl-bloquear").onclick = async () => {
    const lote = inventarioLotes[loteActivoId];
    const loteFinal = lote || { id: id || 'LOTE-01', manzana: 'A', lote: String(id || '01').replace(/^.*-/, ''), area: 'Consultar', medidas: 'Consultar', precioNum: 0, precio: 'Consultar', estado: 'DISPONIBLE' };
    const cliente = document.getElementById("xl-cliente-nombre").value.trim() || "Cliente en proceso";
    const montoSep = parseFloat(document.getElementById("xl-separacion").value) || 500;
    const pFinalNum = Math.max(0, lote.precioNum - (parseFloat(document.getElementById("xl-descuento").value) || 0));
    if (!confirm(`¿Registrar SEPARACIÓN del Lote ${loteFinal.lote} para ${cliente} por S/ ${montoSep.toLocaleString("es-PE")}?`)) return;
    await registrarCierreLoteAsesor(lote, "SEPARADO", cliente, montoSep, pFinalNum);
  };

  const btnVenderXl = document.getElementById("btn-xl-vender");
  if (btnVenderXl) {
    btnVenderXl.onclick = async () => {
      const lote = inventarioLotes[loteActivoId];
      const loteFinal = lote || { id: id || 'LOTE-01', manzana: 'A', lote: String(id || '01').replace(/^.*-/, ''), area: 'Consultar', medidas: 'Consultar', precioNum: 0, precio: 'Consultar', estado: 'DISPONIBLE' };
      const cliente = document.getElementById("xl-cliente-nombre").value.trim() || "Cliente comprador";
      const montoSep = parseFloat(document.getElementById("xl-separacion").value) || 500;
      const pFinalNum = Math.max(0, lote.precioNum - (parseFloat(document.getElementById("xl-descuento").value) || 0));
      if (!confirm(`¿Confirmar VENTA REALIZADA del Lote ${loteFinal.lote} a ${cliente} por S/ ${pFinalNum.toLocaleString("es-PE")}?\nSe calculará tu comisión confidencial automáticamente.`)) return;
      await registrarCierreLoteAsesor(loteFinal, "VENDIDO", cliente, montoSep, pFinalNum);
    };
  }
  if (false) {
    document.getElementById("panel-excel").style.display = "none";
    abrirWhatsapp(CFG.numeroWhatsapp, `🚨 *BLOQUEO DE LOTE — SEPARADO*\nProyecto: *${CFG.nombreProyecto}*\n🏡 *Lote:* ${lote.lote} (${lote.area})\n👤 *Cliente:* ${cliente}\n💵 *Separación:* ${separacion}\n🧑‍💼 *Asesor:* ${_aseP.nombre} (${_aseP.tel})`);
  };
}

function obtenerTodosLosPostores() {
  const general = leerJSONStorage("arcocasas_postores_general", []);
  const combinados = general.slice();
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("arcocasas_postores_") && k !== "arcocasas_postores_general") {
      const arr = leerJSONStorage(k, []);
      arr.forEach(function(item) {
        const partes = String(item.fecha || "").split(",");
        combinados.push({
          dia: (partes[0] || "-").trim(),
          hora: (partes[1] || "-").trim(),
          cliente: item.cliente || "Sin nombre",
          telefono: item.telefono || "Sin WhatsApp",
          lote: item.lote || "-",
          asesor: item.asesor || ""
        });
      });
    }
  }
  return combinados;
}

function renderizarListaPostores() {
  const lista = obtenerTodosLosPostores();
  const cont = document.getElementById("contenedor-lista-postores");
  cont.innerHTML = "";
  if (lista.length === 0) {
    cont.innerText = "Sin postores registrados aún.";
    cont.style.padding = "12px";
    return;
  }
  lista.forEach(function(p, idx) {
    const telNum = String(p.telefono || "").replace(/[^0-9]/g, "");
    const tieneTel = telNum.length >= 8;
    const el = document.createElement(tieneTel ? "a" : "div");
    el.className = "item-postor";
    el.style.display = "block";
    el.style.textDecoration = "none";
    el.style.color = "#0f172a";
    el.innerText = (idx + 1) + ". 📅 " + p.dia + " ⏰ " + p.hora + " | 👤 " + p.cliente + " | 📲 " + p.telefono + " | 🏡 Lote " + p.lote + (tieneTel ? "  💬" : "");
    if (tieneTel) {
      const saludo = "Hola " + p.cliente + ", te saluda " + (sesionAsesor ? sesionAsesor.nombre : "tu asesor") + " de " + CFG.nombreEmpresa + " sobre tu interés en el Lote " + p.lote + " (" + CFG.nombreProyecto + ").";
      el.href = construirUrlWhatsapp(telNum, saludo);
      el.target = "_self";
      el.style.cursor = "pointer";
      el.onmouseenter = function() { el.style.background = "#f0fdf4"; };
      el.onmouseleave = function() { el.style.background = "#ffffff"; };
    }
    cont.appendChild(el);
  });
}

function formatSoles(num) { return "S/ " + Number(num || 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

function construirUrlWhatsapp(telefono, texto) {
  const limpio = String(telefono || "").replace(/[^0-9]/g, "");
  const telFinal = limpio.startsWith("51") ? limpio : "51" + limpio;
  return ["https://", "api.", "whatsapp.", "com/send?phone="].join("") + telFinal + "&text=" + encodeURIComponent(texto);
}
function abrirWhatsapp(telefono, texto) {
  const url = construirUrlWhatsapp(telefono, texto);
  const win = window.location.assign(url);
  if (!win || win.closed || typeof win.closed === "undefined") {
    window.location.href = url;
  }
}

function abrirModal(id) { document.getElementById(id).style.display = "flex"; }
function cerrarModal(id) { document.getElementById(id).style.display = "none"; }

function numeroALetrasSoles(numero) {
  const entero = Math.floor(numero);
  const centavosStr = String(Math.round((numero - entero) * 100)).padStart(2, "0");
  if (entero === 0) return `CERO CON ${centavosStr}/100 SOLES`;
  const unidades = ["", "UN", "DOS", "TRES", "CUATRO", "CINCO", "SEIS", "SIETE", "OCHO", "NUEVE"];
  const decenas = ["", "DIEZ", "VEINTE", "TREINTA", "CUARENTA", "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"];
  const especiales = { 11: "ONCE", 12: "DOCE", 13: "TRECE", 14: "CATORCE", 15: "QUINCE", 16: "DIECISEIS", 17: "DIECISIETE", 18: "DIECIOCHO", 19: "DIECINUEVE", 21: "VEINTIUN", 22: "VEINTIDOS", 23: "VEINTITRES", 24: "VEINTICUATRO", 25: "VEINTICINCO", 26: "VEINTISEIS", 27: "VEINTISIETE", 28: "VEINTIOCHO", 29: "VEINTINUEVE" };
  const centenas = ["", "CIENTO", "DOSCIENTOS", "TRESCIENTOS", "CUATROCIENTOS", "QUINIENTOS", "SEISCIENTOS", "SETECIENTOS", "OCHOCIENTOS", "NOVECIENTOS"];
  function grupo(n) {
    if (n === 0) return ""; if (n === 100) return "CIEN";
    let s = ""; const c = Math.floor(n / 100), r = n % 100;
    if (c > 0) s += centenas[c] + " ";
    if (r > 0) {
      if (especiales[r]) s += especiales[r];
      else if (r < 10) s += unidades[r];
      else { const d = Math.floor(r / 10), u = r % 10; s += decenas[d] + (u > 0 ? " Y " + unidades[u] : ""); }
    }
    return s.trim();
  }
  let res = ""; const miles = Math.floor(entero / 1000), resto = entero % 1000;
if (miles > 0) res += (miles === 1 ? "MIL" : grupo(miles) + " MIL") + " ";
if (resto > 0) res += grupo(resto);
  return res.trim() + " CON " + centavosStr + "/100 SOLES";
}


function imprimirProformaFormalPDF() {
  const d = window.ULTIMA_PROFORMA_PDF;
  if (!d) { alert("Primero genera una cotización."); return; }
  const mp = typeof MARCA_PERSONAL !== "undefined" ? MARCA_PERSONAL : { nombreAsesor: "Nombre del Asesor", cargoCorto: "Asesor Inmobiliario", logoAsesor: "logo-gerente.png" };
  const _b64Pdf = localStorage.getItem("arcocasas_logo_b64_" + obtenerIdProyAsesor()) || "";
  const logoInmob = _b64Pdf.startsWith("data:") ? _b64Pdf : ((CFG.logoEmpresa && (CFG.logoEmpresa.startsWith("data:") || CFG.logoEmpresa.startsWith("http"))) ? CFG.logoEmpresa : (RUTA_PROYECTO + (CFG.logoEmpresa || "logo.png")));
  const esContadoPdf = (CFG.modoInteres === "solo_contado" || CFG.soloContado === true || String(d.cuotaMensual).toUpperCase().includes("CONTADO"));
  const hoy = new Date();
  const fechaStr = hoy.toLocaleDateString("es-PE", { year: "numeric", month: "long", day: "numeric" });

  let filasCuotas = "";
  const numMeses = Math.max(1, parseInt(d.meses, 10) || 1);
  for (let i = 1; i <= numMeses; i++) {
    const fVenc = new Date(hoy.getFullYear(), hoy.getMonth() + i, hoy.getDate());
    const fTxt = fVenc.toLocaleDateString("es-PE", { year: "numeric", month: "short", day: "2-digit" });
    filasCuotas += "<tr><td style='padding:6px 10px;border-bottom:1px solid #e2e8f0;'>Cuota N° " + String(i).padStart(2, "0") + "</td><td style='padding:6px 10px;border-bottom:1px solid #e2e8f0;'>" + fTxt + "</td><td style='padding:6px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;'>" + d.cuotaMensual + "</td></tr>";
  }

  const ctas = [];
  if (CFG.activoBCP !== false && CFG.cuentaBCP) ctas.push(CFG.cuentaBCP);
  if (CFG.activoInterbank !== false && CFG.cuentaInterbank) ctas.push(CFG.cuentaInterbank);
  if (CFG.activoCaja !== false && CFG.cuentaCajaHuancayo) ctas.push(CFG.cuentaCajaHuancayo);
  if (CFG.activoYape !== false && CFG.numeroYapePlin) ctas.push(CFG.numeroYapePlin);
  const rucTxt = CFG.rucEmpresa ? " | RUC: " + CFG.rucEmpresa : "";

  const win = window.open("", "_blank");

  const htmlDoc = [
    "<!DOCTYPE html><html lang='es'><head><meta charset='UTF-8'><title>Proforma - " + d.unidad + "</title>",
    "<style>*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}body{color:#0f172a;margin:0;padding:24px;background:#fff;}.hoja{max-width:780px;margin:0 auto;border:1px solid #cbd5e1;border-radius:14px;padding:26px;}.hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0284c7;padding-bottom:14px;margin-bottom:18px;}.hdr-izq{display:flex;align-items:center;gap:12px;}.hdr-izq img{height:58px;width:58px;object-fit:contain;border-radius:10px;border:1px solid #e2e8f0;padding:3px;}.tit{font-size:18px;font-weight:900;color:#0f172a;margin:0;}.sub{font-size:12px;color:#0284c7;font-weight:700;}.grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px;}.box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;}.box h4{margin:0 0 8px;font-size:11px;text-transform:uppercase;color:#64748b;letter-spacing:0.05em;}.fila{display:flex;justify-content:space-between;font-size:12.5px;padding:3px 0;}.total-box{background:#eff6ff;border:1.5px solid #38bdf8;border-radius:10px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;}table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px;}th{background:#0f172a;color:#fff;text-align:left;padding:7px 10px;font-size:11px;text-transform:uppercase;}.ctas{background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:12px;font-size:12px;}.no-print{text-align:center;margin-bottom:16px;}@media print{.no-print{display:none;}body{padding:0;}.hoja{border:none;}}</style></head><body>",
    "<div class='no-print'><button onclick='window.print()' style='background:#0284c7;color:#fff;border:none;padding:10px 20px;border-radius:8px;font-weight:800;cursor:pointer;font-size:14px;'>🖨️ Guardar como PDF / Imprimir</button></div>",
    "<div class='hoja'><div class='hdr'><div class='hdr-izq'><img src='" + logoInmob + "' onerror=\"this.style.display='none'\" /><div><h1 class='tit'>" + (CFG.nombreProyecto || "Proyecto Inmobiliario") + "</h1><div class='sub'>" + (CFG.nombreEmpresa || "") + " • Proforma Comercial</div></div></div><div style='text-align:right;font-size:11.5px;color:#475569;'><strong>Fecha:</strong> " + fechaStr + "<br/><strong>Validez:</strong> 48 horas</div></div>",
    "<div class='grid2'><div class='box'><h4>Datos del Cliente y Asesor</h4><div class='fila'><span>Cliente:</span><strong>" + d.cliente + "</strong></div><div class='fila'><span>Teléfono:</span><strong>" + d.telefonoCliente + "</strong></div><div class='fila'><span>Asesor:</span><strong>" + d.asesorNombre + " (" + d.asesorTel + ")</strong></div></div>",
    "<div class='box'><h4>Detalle de la Unidad</h4><div class='fila'><span>Inmueble:</span><strong>" + d.unidad + "</strong></div><div class='fila'><span>Área:</span><strong>" + d.area + "</strong></div><div class='fila'><span>Medidas:</span><strong>" + d.medidas + "</strong></div></div></div>",
    "<div class='box' style='margin-bottom:16px;'><h4>Estructura Económica</h4><div class='fila'><span>Precio de Lista:</span><span>" + d.precioLista + "</span></div><div class='fila'><span>Bono / Descuento Aplicado:</span><span style='color:#16a34a;font-weight:700;'>- " + d.descuento + "</span></div><div class='fila'><span>Precio Final con Descuento:</span><strong>" + d.precioFinal + "</strong></div><div class='fila'><span>Monto de Separación:</span><span>" + d.separacion + "</span></div><div class='fila'><span>Cuota Inicial:</span><span>" + d.inicial + "</span></div><div class='fila'><span>Saldo a Financiar (" + numMeses + " meses):</span><strong>" + d.saldoFinanciar + "</strong></div></div>",
    (esContadoPdf ? ("<div class='total-box'><div><div style='font-size:11px;font-weight:800;color:#0369a1;text-transform:uppercase;'>Modalidad Exclusiva: Pago Único al Contado</div><div style='font-size:11.5px;color:#475569;'>" + d.cuotaLetras + "</div></div><div style='font-size:20px;font-weight:900;color:#0284c7;'>" + d.precioFinal + "</div></div>") : ("<div class='total-box'><div><div style='font-size:11px;font-weight:800;color:#0369a1;text-transform:uppercase;'>Cuota Mensual Referencial</div><div style='font-size:11.5px;color:#475569;'>Son: " + d.cuotaLetras + "</div></div><div style='font-size:20px;font-weight:900;color:#0284c7;'>" + d.cuotaMensual + "</div></div><table><thead><tr><th>N° de Cuota</th><th>Vencimiento Estimado</th><th style='text-align:right;'>Importe</th></tr></thead><tbody>" + filasCuotas + "</tbody></table>")),
    "<div class='ctas'><strong>🏦 Cuentas Oficiales Autorizadas (" + (CFG.titularCuenta || CFG.nombreEmpresa) + rucTxt + "):</strong><br/>" + (ctas.length ? ctas.map(c => "• " + c).join("<br/>") : "Consultar cuentas vigentes con su asesor.") + "</div>",
    "<div style='margin-top:16px;font-size:10.5px;color:#64748b;text-align:center;'>Documento referencial emitido por " + mp.nombreAsesor + " (" + mp.cargoCorto + "). La disponibilidad de la unidad se garantiza únicamente con el abono de separación confirmado.</div>",
    "</div></body></html>"
  ].join("");

  win.document.open();
  if (win) { win.document.write(htmlDoc); win.document.close(); } else { let f = document.getElementById("ifr-pdf-movil") || document.createElement("iframe"); f.id = "ifr-pdf-movil"; f.style.cssText = "position:fixed;width:0;height:0;border:0;visibility:hidden;"; document.body.appendChild(f); f.contentDocument.open(); f.contentDocument.write(htmlDoc); f.contentDocument.close(); setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); }, 250); }
}


function formatearTiempoReserva(ts) {
  if (!ts) return "";
  const diff = Number(ts) - Date.now();
  if (diff <= 0) return "⚠️ Reserva Vencida";
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return "⏳ Quedan " + hrs + "h " + mins + "m";
}


function abrirKitViralidad(datos) {
  let modal = document.getElementById("modal-kit-viralidad");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "modal-kit-viralidad";
    modal.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.78);backdrop-filter:blur(4px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = "none"; };
    document.body.appendChild(modal);
  }
  let modoActual = "proyecto";
  const renderModal = () => {
    const urlActiva = modoActual === "proyecto" ? datos.linkProyecto : datos.linkCatalogo;
    const tituloDestino = modoActual === "proyecto" ? datos.proyecto : "Portafolio Completo de Proyectos";
    const p1 = "api." + "qrserver" + ".com";
    const p2 = "/" + "v1" + "/" + "create-qr-code" + "/?size=280x280&margin=6&data=";
    const qrApi = "https://" + p1 + p2 + encodeURIComponent(urlActiva);
    const msgWsp = encodeURIComponent(`Hola 👋 Soy ${datos.nombre}, tu asesor inmobiliario. Revisa los lotes disponibles y precios actualizados en tiempo real aquí:\n👉 ${urlActiva}`);

    modal.innerHTML = `
      <div style="background:#0f172a;border:1px solid #334155;border-radius:20px;max-width:430px;width:100%;padding:22px;color:#f8fafc;box-shadow:0 20px 45px rgba(0,0,0,0.55);font-family:system-ui,-apple-system,sans-serif;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <div>
            <div style="font-size:0.72rem;font-weight:800;color:#38bdf8;letter-spacing:0.06em;">🚀 KIT DE VIRALIDAD DEL ASESOR</div>
            <h3 style="margin:2px 0 0;font-size:1.12rem;font-weight:900;">Comparte tu Enlace y QR</h3>
          </div>
          <button type="button" id="kv-cerrar" style="background:#1e293b;border:1px solid #334155;color:#cbd5e1;width:32px;height:32px;border-radius:10px;font-weight:900;cursor:pointer;">✕</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
          <button type="button" id="kv-tab-proy" style="padding:9px;border-radius:10px;border:1.5px solid ${modoActual==='proyecto'?'#38bdf8':'#334155'};background:${modoActual==='proyecto'?'#0284c7':'#1e293b'};color:#fff;font-weight:800;font-size:0.78rem;cursor:pointer;">🗺️ Este Proyecto</button>
          <button type="button" id="kv-tab-cat" style="padding:9px;border-radius:10px;border:1.5px solid ${modoActual==='catalogo'?'#38bdf8':'#334155'};background:${modoActual==='catalogo'?'#0284c7':'#1e293b'};color:#fff;font-weight:800;font-size:0.78rem;cursor:pointer;">🏢 Todo mi Catálogo</button>
        </div>

        <div style="background:#ffffff;border-radius:16px;padding:14px;text-align:center;margin-bottom:14px;">
          <img id="kv-qr-img" crossorigin="anonymous" src="${qrApi}" alt="QR Asesor" style="width:185px;height:185px;display:block;margin:0 auto 8px;border-radius:8px;" />
          <div style="color:#0f172a;font-weight:900;font-size:0.88rem;">${datos.nombre}</div>
          <div style="color:#475569;font-size:0.74rem;font-weight:700;">${tituloDestino}</div>
        </div>

        <div style="display:flex;gap:6px;margin-bottom:12px;">
          <input type="text" readonly value="${urlActiva}" style="flex:1;background:#1e293b;border:1px solid #334155;border-radius:10px;padding:9px 11px;color:#e2e8f0;font-size:0.76rem;" />
          <button type="button" id="kv-copiar" style="padding:9px 13px;border-radius:10px;border:0;background:#38bdf8;color:#082f49;font-weight:900;font-size:0.78rem;cursor:pointer;white-space:nowrap;">📋 Copiar</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" id="kv-descargar-qr" style="padding:11px;border-radius:12px;border:1px solid #0d9488;background:#0f766e;color:#fff;font-weight:900;font-size:0.8rem;cursor:pointer;">📥 Descargar Tarjeta QR</button>
          <a href="https://whatsapp.com{msgWsp}" target="_blank" rel="noopener" style="padding:11px;border-radius:12px;background:#16a34a;color:#fff;font-weight:900;font-size:0.8rem;text-decoration:none;text-align:center;display:flex;align-items:center;justify-content:center;">💬 Enviar WhatsApp</a>
        </div>
      </div>`;

    document.getElementById("kv-cerrar").onclick = () => { modal.style.display = "none"; };
    document.getElementById("kv-tab-proy").onclick = () => { modoActual = "proyecto"; renderModal(); };
    document.getElementById("kv-tab-cat").onclick = () => { modoActual = "catalogo"; renderModal(); };
    document.getElementById("kv-copiar").onclick = function() {
      navigator.clipboard.writeText(urlActiva).then(() => {
        this.innerText = "✅ Copiado";
        setTimeout(() => { this.innerText = "📋 Copiar"; }, 1800);
      });
    };
    document.getElementById("kv-descargar-qr").onclick = function() {
      const img = document.getElementById("kv-qr-img");
      const c = document.createElement("canvas");
      c.width = 600; c.height = 760;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#082f49"; ctx.fillRect(0, 0, 600, 760);
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.roundRect(40, 40, 520, 680, 28); ctx.fill();
      ctx.fillStyle = "#0284c7"; ctx.font = "900 22px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("ESCANEA Y COTIZA EN VIVO", 300, 102);
      ctx.fillStyle = "#0f172a"; ctx.font = "900 28px system-ui, sans-serif";
      ctx.fillText(tituloDestino.slice(0, 30), 300, 144);
      if (img && img.complete) ctx.drawImage(img, 125, 175, 350, 350);
      ctx.fillStyle = "#0f172a"; ctx.font = "900 26px system-ui, sans-serif";
      ctx.fillText(datos.nombre.slice(0, 32), 300, 580);
      ctx.fillStyle = "#0369a1"; ctx.font = "700 21px system-ui, sans-serif";
      ctx.fillText("Asesor Inmobiliario • +" + datos.tel.replace(/^51/, "51 "), 300, 618);
      ctx.fillStyle = "#64748b"; ctx.font = "600 17px system-ui, sans-serif";
      ctx.fillText("Plano interactivo • Precios • Cuotas al instante", 300, 668);
      const a = document.createElement("a");
      a.download = "QR_" + datos.nombre.replace(/[^a-zA-Z0-9_-]+/g, "_") + ".png";
      a.href = c.toDataURL("image/png");
      a.click();
    };
  };
  renderModal();
  modal.style.display = "flex";
}


function obtenerLeadsCRM() {
  try { return JSON.parse(localStorage.getItem("arcocasas_leads_crm") || "[]"); } catch (e) { return []; }
}
function guardarLeadsCRM(lista) {
  localStorage.setItem("arcocasas_leads_crm", JSON.stringify(lista));
  if (typeof NubeInmobiliaria !== "undefined" && NubeInmobiliaria.subirDatos) {
    const mapa = {};
    lista.forEach(item => { if (item && item.id) mapa[item.id] = item; });
    NubeInmobiliaria.subirDatos("leads_crm", mapa).catch(() => {});
  }
  actualizarBadgeCRM();
}
let _syncLeadsEnCurso = false;
async function sincronizarLeadsNube(reRender) {
  if (_syncLeadsEnCurso || typeof NubeInmobiliaria === "undefined" || !NubeInmobiliaria.leerDatos) return;
  _syncLeadsEnCurso = true;
  try {
    const rem = await NubeInmobiliaria.leerDatos("leads_crm");
    if (rem && typeof rem === "object") {
      const arrRem = Array.isArray(rem) ? rem : Object.values(rem);
      const loc = obtenerLeadsCRM();
      const mapLoc = new Map(loc.filter(x => x && x.id).map(x => [x.id, x]));
      let cambios = 0;
      arrRem.forEach(item => {
        if (item && item.id && !mapLoc.has(item.id)) {
          mapLoc.set(item.id, item);
          cambios++;
        }
      });
      if (cambios > 0) {
        const fusion = Array.from(mapLoc.values()).sort((a, b) => String(b.id || "").localeCompare(String(a.id || ""))).slice(0, 300);
        localStorage.setItem("arcocasas_leads_crm", JSON.stringify(fusion));
        actualizarBadgeCRM();
        const modal = document.getElementById("modal-crm-asesor");
        if (reRender && modal && modal.style.display !== "none") abrirModalCRM(true);
      }
    }
  } catch (e) {}
  finally { _syncLeadsEnCurso = false; }
}
if (typeof window !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => setTimeout(() => sincronizarLeadsNube(false), 600));
}
function actualizarBadgeCRM() {
  const btn = document.getElementById("btn-crm-leads");
  if (!btn) return;
  const nuevos = obtenerLeadsCRM().filter(x => x.estado === "NUEVO").length;
  btn.innerHTML = nuevos > 0
    ? `📋 Leads <span style="background:#ef4444;color:#fff;padding:1px 6px;border-radius:99px;font-size:0.7rem;margin-left:3px;">${nuevos}</span>`
    : "📋 Leads";
}
function cambiarEstadoLead(id, nuevoEst) {
  const lista = obtenerLeadsCRM();
  const item = lista.find(x => x.id === id);
  if (item) { item.estado = nuevoEst; guardarLeadsCRM(lista); renderizarModalCRM(); }
}
function exportarLeadsCSV() {
  const lista = obtenerLeadsCRM();
  if (!lista.length) return alert("Aún no hay leads registrados.");
  const cab = ["Fecha,Cliente,Telefono,Proyecto,Lote,Precio,Cuota,Asesor,Estado"];
  const filas = lista.map(l => [l.fecha, l.cliente, l.telefono, l.proyecto, l.lote, l.precio, l.cuota, l.asesor, l.estado].map(v => `"${String(v||"").replace(/"/g,'""')}"`).join(","));
  const blob = new Blob(["\uFEFF" + cab.concat(filas).join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "Leads_CRM_" + Date.now() + ".csv"; a.click();
}
function fusionarPostoresEnCRM(){
  try{
    const post=JSON.parse(localStorage.getItem("arcocasas_postores_general")||"[]");
    if(!Array.isArray(post)||!post.length)return;
    const crm=obtenerLeadsCRM(),keys=new Set(crm.map(x=>(x.telefono||x.cliente||"").toLowerCase().trim()));
    let add=0;
    post.forEach((pt,idx)=>{
      const k=String(pt.telefono||pt.tel||pt.nombre||"").toLowerCase().trim();
      if(k&&!keys.has(k)){keys.add(k);crm.unshift({id:"VIP_"+Date.now()+"_"+idx,fecha:pt.fecha||new Date().toLocaleDateString("es-PE"),cliente:pt.nombre||"Cliente VIP",telefono:pt.telefono||pt.tel||"",proyecto:pt.proyecto||"Catálogo VIP",lote:pt.lote||"Interés VIP",precio:pt.precio||"-",cuota:"-",asesor:pt.asesor||"Catálogo",estado:"NUEVO",nota:pt.nota||"Captado desde Catálogo VIP"});add++;}
    });
    if(add>0)guardarLeadsCRM(crm);
  }catch(_){}
}
function abrirModalCRM(esRefresco) {
  fusionarPostoresEnCRM();
  if (!esRefresco) sincronizarLeadsNube(true);
  let m = document.getElementById("modal-crm-asesor");
  if (!m) {
    m = document.createElement("div"); m.id = "modal-crm-asesor";
    m.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.82);backdrop-filter:blur(4px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px;";
    m.onclick = e => { if (e.target === m) m.style.display = "none"; };
    document.body.appendChild(m);
  }
  renderizarModalCRM();
  m.style.display = "flex";
}
let _formNuevoLeadAbierto = false;
window.toggleFormNuevoLeadCRM = function() { _formNuevoLeadAbierto = !_formNuevoLeadAbierto; renderizarModalCRM(); };
window.guardarNuevoLeadManualCRM = function() {
  const nom = (document.getElementById("crm-new-nom")?.value || "").trim();
  const tel = (document.getElementById("crm-new-tel")?.value || "").trim();
  const lote = (document.getElementById("crm-new-lote")?.value || "Por definir").trim();
  const nota = (document.getElementById("crm-new-nota")?.value || "").trim();
  if (!nom) return alert("Ingresa el nombre del prospecto.");
  const lista = obtenerLeadsCRM();
  const asesorNom = (typeof sesionAsesor !== "undefined" && sesionAsesor?.nombre) ? sesionAsesor.nombre : "Asesor";
  lista.unshift({ id: "LEAD_" + Date.now(), fecha: new Date().toLocaleDateString("es-PE"), cliente: nom, telefono: tel, proyecto: (typeof CFG !== "undefined" && CFG?.nombreProyecto) ? CFG.nombreProyecto : "Proyecto", lote, precio: "-", cuota: "-", asesor: asesorNom, estado: "NUEVO", nota });
  _formNuevoLeadAbierto = false;
  guardarLeadsCRM(lista);
  renderizarModalCRM();
};
window.guardarNotaLeadCRM = function(id, val) {
  const lista = obtenerLeadsCRM(), it = lista.find(x => x.id === id);
  if (it) { it.nota = String(val || "").trim(); guardarLeadsCRM(lista); }
};
let _filtroEstadoCRM = "TODOS", _busquedaCRM = "";
window.filtrarCRMAsesor = function(est, txt) {
  if (est !== null) _filtroEstadoCRM = est;
  if (txt !== null) _busquedaCRM = String(txt || "").toLowerCase().trim();
  renderizarModalCRM();
};
function renderizarModalCRM() {
  const m = document.getElementById("modal-crm-asesor");
  if (!m) return;
  const lista = obtenerLeadsCRM();
  const asesorNom = (typeof sesionAsesor !== "undefined" && sesionAsesor?.nombre) ? sesionAsesor.nombre : "tu asesor";
  const waHost = "https://api." + "whatsapp" + ".com/send?";
  const colores = { NUEVO: "#DC2626", CONTACTADO: "#0284C7", VISITA: "#D97706", SEPARADO: "#059669", DESCARTADO: "#64748B" };
  const cnt = { TODOS: lista.length, NUEVO: 0, CONTACTADO: 0, VISITA: 0, SEPARADO: 0 };
  lista.forEach(x => { if (cnt[x.estado] !== undefined) cnt[x.estado]++; });
  const filtrada = lista.filter(l => {
    const okEst = _filtroEstadoCRM === "TODOS" || l.estado === _filtroEstadoCRM;
    const blob = `${l.cliente||""} ${l.telefono||""} ${l.lote||""} ${l.proyecto||""} ${l.nota||""}`.toLowerCase();
    return okEst && (!_busquedaCRM || blob.includes(_busquedaCRM));
  });
  const pill = (k, lbl) => {
    const act = _filtroEstadoCRM === k;
    return `<button type="button" onclick="filtrarCRMAsesor('${k}',null)" style="padding:5px 10px;border-radius:99px;font-size:0.73rem;font-weight:800;cursor:pointer;border:1.5px solid ${act?"#0B1F3A":"#D6CBB8"};background:${act?"#0B1F3A":"#FFFFFF"};color:${act?"#FDE68A":"#0B1F3A"};white-space:nowrap;">${lbl} (${cnt[k]??0})</button>`;
  };
  const cards = filtrada.length ? filtrada.map(l => {
    let tel = String(l.telefono || "").replace(/\D/g, "");
    if (tel.length === 9) tel = "51" + tel;
    const mkWa = (txt) => (tel ? `${waHost}phone=${tel}&text=${encodeURIComponent(txt)}` : `${waHost}text=${encodeURIComponent(txt)}`);
    const w1 = mkWa(`Hola *${l.cliente}* 👋 Soy *${asesorNom}*. Recibí tu solicitud sobre el *${l.lote}* de *${l.proyecto}*. ¿Te comparto la ubicación exacta para coordinar una visita?`);
    const w2 = mkWa(`Hola *${l.cliente}* 📅 Te recuerdo nuestra visita agendada a *${l.proyecto}* para revisar el *${l.lote}* (${l.precio}). ¿Confirmamos horario?`);
    const w3 = mkWa(`Hola *${l.cliente}* 🔥 El *${l.lote}* de *${l.proyecto}* sigue disponible con cuota ref. de *${l.cuota}*. ¿Lo separamos hoy antes de que se reserve?`);
    return `<div style="background:#FFFFFF;border:1.5px solid #DFD4C0;border-left:5px solid ${colores[l.estado]||"#0B1F3A"};border-radius:14px;padding:12px;margin-bottom:10px;box-shadow:0 3px 10px rgba(11,31,58,0.06);">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
        <div>
          <strong style="font-size:0.93rem;color:#0B1F3A;">${l.cliente}</strong>
          <span style="font-size:0.74rem;color:#64748B;display:block;">📞 ${l.telefono || "Sin tel."} • ${l.fecha || ""}</span>
          <div style="font-size:0.78rem;color:#0369A1;font-weight:800;margin-top:3px;">📍 ${l.proyecto} — ${l.lote} (${l.precio})</div><input type="text" value="${String(l.nota||"").replace(/"/g,"&quot;")}" onchange="guardarNotaLeadCRM('${l.id}',this.value)" placeholder="📝 Añadir nota rápida (ej. Visita sábado 10am)..." style="margin-top:6px;width:100%;box-sizing:border-box;padding:5px 8px;border-radius:7px;border:1px dashed #CBD5E1;background:#FAF7F0;color:#0B1F3A;font-size:0.73rem;font-weight:600;" />
        </div>
        <select onchange="cambiarEstadoLead('${l.id}', this.value)" style="background:#FAF7F0;border:1.5px solid #D4AF37;color:#0B1F3A;border-radius:9px;padding:5px 8px;font-size:0.75rem;font-weight:800;">
          <option value="NUEVO" ${l.estado==="NUEVO"?"selected":""}>🔴 Nuevo</option>
          <option value="CONTACTADO" ${l.estado==="CONTACTADO"?"selected":""}>🔵 Contactado</option>
          <option value="VISITA" ${l.estado==="VISITA"?"selected":""}>🟡 Visita Agendada</option>
          <option value="SEPARADO" ${l.estado==="SEPARADO"?"selected":""}>🟢 Separado</option>
          <option value="DESCARTADO" ${l.estado==="DESCARTADO"?"selected":""}>⚪ Descartado</option>
        </select>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px;">
        <a href="${w1}" target="_blank" rel="noopener" style="text-align:center;padding:6px 6px;border-radius:8px;background:#0284C7;color:#fff;font-size:0.71rem;font-weight:800;text-decoration:none;">💬 1. Contacto</a>
        <a href="${w2}" target="_blank" rel="noopener" style="text-align:center;padding:6px 6px;border-radius:8px;background:#D97706;color:#fff;font-size:0.71rem;font-weight:800;text-decoration:none;">📅 2. Visita</a>
        <a href="${w3}" target="_blank" rel="noopener" style="text-align:center;padding:6px 6px;border-radius:8px;background:#059669;color:#fff;font-size:0.71rem;font-weight:800;text-decoration:none;">🔥 3. Cierre</a>
      </div>
    </div>`;
  }).join("") : `<p style="text-align:center;color:#64748B;padding:24px;font-weight:700;">Sin prospectos en esta vista.</p>`;
  m.innerHTML = `<div style="background:#FAF7F0;border:2px solid #D4AF37;border-radius:18px;max-width:640px;width:100%;max-height:88vh;display:flex;flex-direction:column;color:#0B1F3A;font-family:'Plus Jakarta Sans',system-ui,sans-serif;box-shadow:0 20px 45px rgba(8,23,43,0.55);overflow:hidden;">
    <div style="padding:14px 16px;background:linear-gradient(135deg,#08172B,#0B1F3A);color:#fff;border-bottom:2px solid #D4AF37;display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <div>
        <div style="font-size:0.68rem;font-weight:900;color:#FDE68A;letter-spacing:0.06em;">🎯 CRM EJECUTIVO DEL ASESOR</div>
        <h3 style="margin:2px 0 0;font-size:1.02rem;font-weight:900;">Prospectos y Seguimiento (${lista.length})</h3>
      </div>
      <div style="display:flex;gap:6px;">
        <button type="button" onclick="toggleFormNuevoLeadCRM()" style="background:#D4AF37;border:1px solid #FDE68A;color:#0B1F3A;border-radius:8px;padding:6px 10px;font-size:0.74rem;font-weight:900;cursor:pointer;">+ Lead</button><button type="button" onclick="exportarLeadsCSV()" style="background:#059669;border:1px solid #6EE7B7;color:#fff;border-radius:8px;padding:6px 10px;font-size:0.74rem;font-weight:800;cursor:pointer;">📥 CSV</button>
        <button type="button" onclick="document.getElementById('modal-crm-asesor').style.display='none'" style="background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.3);color:#fff;border-radius:8px;padding:6px 10px;font-weight:900;cursor:pointer;">✕</button>
      </div>
    </div>
    <div style="padding:10px 14px;background:#F3EDE0;border-bottom:1px solid #DFD4C0;display:flex;flex-direction:column;gap:8px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;">${pill("TODOS","Todos")}${pill("NUEVO","🔴 Nuevos")}${pill("CONTACTADO","🔵 Contact.")}${pill("VISITA","🟡 Visitas")}${pill("SEPARADO","🟢 Separados")}</div>
      <input type="text" value="${_busquedaCRM}" oninput="filtrarCRMAsesor(null,this.value)" placeholder="🔍 Buscar por nombre, teléfono o lote..." style="width:100%;box-sizing:border-box;padding:8px 11px;border-radius:10px;border:1.5px solid #D6CBB8;background:#FFFFFF;color:#0B1F3A;font-size:0.8rem;font-weight:700;" />
    </div>
    <div id="crm-slot-nuevo">${_formNuevoLeadAbierto ? `<div style="padding:11px 14px;background:#FFFBEB;border-bottom:1.5px solid #D4AF37;display:grid;grid-template-columns:1fr 1fr;gap:7px;"><input id="crm-new-nom" placeholder="Nombre del cliente *" style="padding:7px 9px;border-radius:8px;border:1px solid #CBD5E1;font-size:0.78rem;font-weight:700;" /><input id="crm-new-tel" placeholder="Celular / WhatsApp" style="padding:7px 9px;border-radius:8px;border:1px solid #CBD5E1;font-size:0.78rem;font-weight:700;" /><input id="crm-new-lote" placeholder="Lote de interés (ej. Mz A - Lt 4)" style="padding:7px 9px;border-radius:8px;border:1px solid #CBD5E1;font-size:0.78rem;font-weight:700;" /><input id="crm-new-nota" placeholder="Nota / presupuesto" style="padding:7px 9px;border-radius:8px;border:1px solid #CBD5E1;font-size:0.78rem;font-weight:700;" /><button type="button" onclick="guardarNuevoLeadManualCRM()" style="grid-column:1/-1;padding:8px;border-radius:9px;border:0;background:#0B1F3A;color:#FDE68A;font-size:0.78rem;font-weight:900;cursor:pointer;">💾 Guardar Prospecto en Nube</button></div>` : ""}</div>
    <div style="padding:12px 14px;overflow-y:auto;">${cards}</div>
  </div>`;
}
(function initBotonCRMAsesor() {
  const montar = () => {
    const refBtn = document.getElementById("btn-mi-enlace");
    if (!refBtn || document.getElementById("btn-crm-leads")) return;
    const b = document.createElement("button");
    b.id = "btn-crm-leads"; b.type = "button"; b.className = "btn-nav";
    b.style.cssText = "background:rgba(250,204,21,0.16);border:1px solid rgba(250,204,21,0.5);color:#fde047;";
    b.onclick = abrirModalCRM;
    refBtn.parentNode.insertBefore(b, refBtn);
    actualizarBadgeCRM();
  };
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", montar);
  else montar();
})();

function claveFotoAsesor() {
  const tel = (typeof sesionAsesor !== "undefined" && sesionAsesor?.tel) ? sesionAsesor.tel.replace(/\D/g, "") : "";
  return tel ? ("arcocasas_foto_" + tel) : "arcocasas_foto_asesor";
}
function abrirModalFotoAsesor(esPrimerIngreso = false) {
  let m = document.getElementById("modal-foto-asesor");
  if (!m) {
    m = document.createElement("div");
    m.id = "modal-foto-asesor";
    m.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.84);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
    document.body.appendChild(m);
  }
  const actual = localStorage.getItem(claveFotoAsesor()) || localStorage.getItem("arcocasas_foto_asesor") || "logo-gerente.png";
  m.innerHTML = `<div style="background:#0f172a;border:1.5px solid #38bdf8;border-radius:20px;max-width:390px;width:100%;padding:20px;color:#fff;text-align:center;font-family:system-ui,sans-serif;">
    <h3 style="margin:0 0 6px;">${esPrimerIngreso ? "¡PIN Guardado! Sube tu foto" : "📸 Foto de Perfil del Asesor"}</h3>
    <p style="margin:0 0 12px;font-size:0.78rem;color:#94a3b8;">Saldrá en tus proformas PNG, QR y catálogo.</p>
    <div id="box-camara-selfie" style="display:none;margin-bottom:12px;">
      <video id="vid-camara-selfie" autoplay playsinline muted style="width:170px;height:170px;border-radius:50%;object-fit:cover;border:3px solid #22c55e;transform:scaleX(-1);background:#000;"></video>
      <div style="margin-top:8px;display:flex;gap:6px;justify-content:center;">
        <button type="button" onclick="capturarSelfieEnVivo()" style="padding:7px 14px;border-radius:9px;border:0;background:#16a34a;color:#fff;font-weight:900;font-size:0.78rem;cursor:pointer;">📸 Capturar Foto</button>
        <button type="button" onclick="cerrarCamaraSelfie()" style="padding:7px 10px;border-radius:9px;border:0;background:#334155;color:#fff;font-size:0.76rem;cursor:pointer;">Cancelar</button>
      </div>
    </div>
    <img id="prev-foto-asesor" src="${actual}" onerror="this.src='logo-gerente.png'" style="width:120px;height:120px;border-radius:50%;object-fit:cover;border:3px solid #38bdf8;margin:0 auto 14px;display:block;background:#1e293b;" />
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
      <button type="button" onclick="iniciarCamaraSelfie()" style="padding:10px;border-radius:10px;border:0;background:#0284c7;color:#fff;font-weight:900;font-size:0.8rem;cursor:pointer;">🤳 Tomar Selfie</button>
      <label style="padding:10px;border-radius:10px;background:#0f766e;color:#fff;font-weight:900;font-size:0.8rem;cursor:pointer;">🖼️ Subir Foto<input id="inp-selfie-fallback" type="file" accept="image/*" onchange="procesarFotoAsesor(this)" style="display:none;" /></label>
    </div>
    <button type="button" onclick="cerrarCamaraSelfie();document.getElementById('modal-foto-asesor').style.display='none'" style="width:100%;padding:9px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#cbd5e1;font-weight:800;cursor:pointer;">Listo</button>
  </div>`;
  m.style.display = "flex";
}
let streamSelfieActual = null;
function cerrarCamaraSelfie() {
  if (streamSelfieActual) { streamSelfieActual.getTracks().forEach(t => t.stop()); streamSelfieActual = null; }
  const b = document.getElementById("box-camara-selfie"); if (b) b.style.display = "none";
}
async function iniciarCamaraSelfie() {
  const b = document.getElementById("box-camara-selfie"), v = document.getElementById("vid-camara-selfie");
  if (!b || !v || !navigator.mediaDevices?.getUserMedia) return document.getElementById("inp-selfie-fallback")?.click();
  try {
    cerrarCamaraSelfie();
    streamSelfieActual = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    v.srcObject = streamSelfieActual;
    b.style.display = "block";
  } catch (e) {
    alert("⚠️ Permiso de cámara no disponible (" + e.name + "). Selecciona una foto de tu galería.");
    document.getElementById("inp-selfie-fallback")?.click();
  }
}
function capturarSelfieEnVivo() {
  const v = document.getElementById("vid-camara-selfie"); if (!v || !v.videoWidth) return;
  const c = document.createElement("canvas"); c.width = 320; c.height = 320;
  const l = Math.min(v.videoWidth, v.videoHeight), ctx = c.getContext("2d");
  ctx.translate(320, 0); ctx.scale(-1, 1);
  ctx.drawImage(v, (v.videoWidth - l)/2, (v.videoHeight - l)/2, l, l, 0, 0, 320, 320);
  const url = c.toDataURL("image/jpeg", 0.85);
  localStorage.setItem(claveFotoAsesor(), url); localStorage.setItem("arcocasas_foto_asesor", url);
  const p = document.getElementById("prev-foto-asesor"); if (p) p.src = url;
  cerrarCamaraSelfie();
}
function procesarFotoAsesor(input) {
  const f = input?.files?.[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas"); c.width = 320; c.height = 320;
      const l = Math.min(im.width, im.height);
      c.getContext("2d").drawImage(im, (im.width - l)/2, (im.height - l)/2, l, l, 0, 0, 320, 320);
      const url = c.toDataURL("image/jpeg", 0.85);
      localStorage.setItem(claveFotoAsesor(), url); localStorage.setItem("arcocasas_foto_asesor", url);
      const p = document.getElementById("prev-foto-asesor"); if (p) p.src = url;
    };
    im.src = r.result;
  };
  r.readAsDataURL(f);
}
(function() {
  const fn = () => {
    const ref = document.getElementById("btn-mi-enlace");
    if (!ref || document.getElementById("btn-foto-asesor")) return;
    const b = document.createElement("button"); b.id = "btn-foto-asesor"; b.type = "button"; b.className = "btn-nav";
    b.style.cssText = "background:rgba(168,85,247,0.18);border:1px solid rgba(192,132,252,0.5);color:#e9d5ff;";
    b.innerText = "📸 Mi Foto"; b.onclick = () => abrirModalFotoAsesor(false);
    ref.parentNode.insertBefore(b, ref);
  };
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", fn); else fn();
})();


(function syncPlazoYReglaInteresAsesor() {
  const aplicar = () => {
    const p = (typeof CFG !== "undefined" && CFG && Object.keys(CFG).length) ? CFG : ((typeof PROYECTO !== "undefined" && PROYECTO) ? PROYECTO : {});
    const inp = document.getElementById("xl-cuotas");
    if (inp && p.tiempoFinanciamiento) inp.max = Number(p.tiempoFinanciamiento) || 60;
  };
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", aplicar);
  else aplicar();
})();


(function mejorarPlanoYEstadosAsesor() {
  const refrescar = () => {
    const mapa = (typeof mapaLotes !== "undefined" && mapaLotes) ? mapaLotes : ((typeof LOTES !== "undefined" && LOTES) ? LOTES : null);
    if (!mapa) return;
    document.querySelectorAll("#caja-mapa [data-id], #caja-mapa .lote-label, #caja-mapa .etiqueta-lote, #caja-mapa .poligono-lote").forEach(el => {
      const id = el.dataset?.id || el.getAttribute("data-lote") || "";
      const info = id ? mapa[id] : null;
      if (!info) return;
      const est = String(info.estado || "DISPONIBLE").toUpperCase();
      // Sincronizar clase visual de estado con el inventario real
      el.classList.remove("disponible", "separado", "vendido", "est-disponible", "est-separado", "est-vendido");
      el.classList.add(est.toLowerCase(), "est-" + est.toLowerCase());
      if (est !== "VENDIDO" && !el.querySelector(".lbl-sub-lote") && (el.classList.contains("lote-label") || el.classList.contains("etiqueta-lote"))) {
        const p = Number(String(info.precio || 0).replace(/[^0-9.]/g, ""));
        const a = String(info.area || "").trim();
        const sub = [a, p > 0 ? ("S/ " + p.toLocaleString("es-PE")) : ""].filter(Boolean).join(" • ");
        if (sub) {
          const sp = document.createElement("span");
          sp.className = "lbl-sub-lote";
          sp.innerText = sub;
          el.appendChild(sp);
        }
      }
    });
  };
  setTimeout(refrescar, 500);
  setTimeout(refrescar, 1500);
})();


(function mantenerEtiquetasAlFrenteAsesor() {
  const subir = () => {
    const svg = document.querySelector("#caja-mapa svg");
    const grp = document.getElementById("grupo-etiquetas");
    if (svg && grp && svg.lastElementChild !== grp) svg.appendChild(grp);
  };
  setTimeout(subir, 400);
  setTimeout(subir, 1200);
})();


(function autoReglaOficialCotizadorAsesor() {
  const sincronizarRegla = () => {
    const p = (typeof PROYECTO !== "undefined" && PROYECTO) ? PROYECTO : {};
    const hTit = document.getElementById("xl-titulo-proyecto");
    if (hTit && p.nombreProyecto) hTit.innerText = "📊 HOJA DE COTIZACIÓN — " + p.nombreProyecto.toUpperCase();

    const inpCuotas = document.getElementById("xl-cuotas");
    const inpInt = document.getElementById("xl-interes");
    const filaInt = document.getElementById("fila-interes-xl");
    if (!inpCuotas || !inpInt) return;

    inpInt.readOnly = true;
    inpInt.style.background = "#f1f5f9";
    inpInt.style.color = "#0369a1";
    inpInt.style.fontWeight = "900";

    const aplicarTasaOficial = () => {
      const esSoloContado = (p.modoInteres === "solo_contado" || p.soloContado === true);
      let bannerCont = document.getElementById("aviso-solo-contado-asesor");
      if (esSoloContado) {
        inpCuotas.value = 1;
        inpCuotas.readOnly = true;
        inpCuotas.style.background = "#fef3c7";
        inpCuotas.style.color = "#92400e";
        if (!bannerCont) {
          bannerCont = document.createElement("div");
          bannerCont.id = "aviso-solo-contado-asesor";
          bannerCont.style.cssText = "background:#fef3c7;border:1.5px solid #f59e0b;color:#92400e;padding:8px 12px;border-radius:8px;font-size:0.78rem;font-weight:900;margin:8px 0;text-align:center;";
          bannerCont.innerText = "💵 MODALIDAD EXCLUSIVA AL CONTADO: Este proyecto no admite financiamiento mensual.";
          inpCuotas.closest("table, .card, div")?.parentElement?.insertBefore(bannerCont, inpCuotas.closest("table, .card, div"));
        }
      } else {
        inpCuotas.readOnly = false;
        if (bannerCont) bannerCont.remove();
      }
      const meses = esSoloContado ? 1 : Math.max(1, parseInt(inpCuotas.value, 10) || 12);
      const tea = Number(p.tasaTea ?? 0);
      const mSin = Number(p.mesesSinInteres ?? 12);
      const modo = esSoloContado ? "solo_contado" : (p.modoInteres || (tea <= 0 ? "sin_interes" : (mSin > 0 ? "mixto" : "desde_mes_1")));
      const aplicaTea = (modo === "desde_mes_1") || (modo === "mixto" && meses > mSin);
      const tasaFinal = (aplicaTea && tea > 0) ? tea : 0;
      if (filaInt) filaInt.style.display = "table-row";
      if (Number(inpInt.value) !== tasaFinal) {
        inpInt.value = tasaFinal;
        inpInt.dispatchEvent(new Event("input", { bubbles: true }));
      }
    };
    inpCuotas.addEventListener("input", aplicarTasaOficial);
    aplicarTasaOficial();
    setTimeout(aplicarTasaOficial, 700);
    setTimeout(aplicarTasaOficial, 1800);
    setTimeout(aplicarTasaOficial, 3200);
  };
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", sincronizarRegla);
  else sincronizarRegla();
})();

(function aplicarVistaLimpiaCliente() {
  const esCli = new URLSearchParams(window.location.search).get("modo") === "cliente";
  if (!esCli) return;
  const aplicar = () => {
    document.body.classList.add("vista-cliente-activa");
    ["btn-vista-cliente","btn-mi-enlace","btn-mi-foto","btn-leads","btn-salir-asesor","caja-comision"].forEach(id => {
      const el = document.getElementById(id); if (el) el.style.display = "none";
    });
    document.querySelectorAll('a[href*="catalogo-asesor.html"]').forEach(a => { a.setAttribute("href", "catalogo.html"); });
    document.querySelectorAll(".btn-nav, header button, header a").forEach(el => {
      const t = (el.innerText || "").toLowerCase();
      if (t.includes("comis") || t.includes("leads") || t.includes("mi foto") || t.includes("mi enlace") || t.includes("vista cliente") || t.includes("salir")) {
        el.style.display = "none";
      }
    });
    const elProy = document.getElementById("hdr-proyecto") || document.querySelector(".hdr-proy");
    if (elProy && elProy.innerText.includes("— Asesor:")) {
      elProy.innerText = elProy.innerText.split("— Asesor:")[0].trim();
    }
    const pEx = document.getElementById("panel-excel");
    if (pEx) {
      pEx.style.borderColor = "#0284c7";
      const hdrEx = pEx.querySelector(".excel-header");
      if (hdrEx) hdrEx.style.background = "linear-gradient(135deg, #0369a1 0%, #0284c7 100%)";
      const titEx = pEx.querySelector(".excel-header h3");
      if (titEx) titEx.textContent = "🏡 COTIZADOR INTERACTIVO — " + (CFG.nombreProyecto || "PROYECTO");
      const inpDesc = document.getElementById("xl-descuento");
      if (inpDesc) { inpDesc.value = 0; if (inpDesc.closest("tr")) inpDesc.closest("tr").style.display = "none"; }
      const trPromo = document.getElementById("xl-precio-final");
      if (trPromo && trPromo.closest("tr")) trPromo.closest("tr").style.display = "none";
      ["btn-xl-postores", "btn-xl-bloquear"].forEach(idB => {
        const b = document.getElementById(idB);
        if (b) b.style.display = "none";
      });
    }
  };
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", aplicar);
  else aplicar();
  setTimeout(aplicar, 500);
  setTimeout(aplicar, 1400);
})();

(function poblarSelectorProyectosAsesor() {
  const cargarSel = async () => {
    const sel = document.getElementById("sel-proyecto-asesor");
    if (!sel) return;
    const pidActual = obtenerIdProyAsesor();
    const mapa = {};
    if (typeof PROYECTOS === "object" && PROYECTOS) {
      Object.entries(PROYECTOS).forEach(([k, v]) => { mapa[k] = v?.nombreProyecto || k; });
    }
    try {
      const loc = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
      Object.entries(loc).forEach(([k, v]) => { if (v && typeof v === "object") mapa[k] = v.nombreProyecto || mapa[k] || k; });
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        const m = k.match(/^arcocasas_(?:excel|svg_local|bloqueos)_(.+)$/);
        if (m && m[1] && !mapa[m[1]]) mapa[m[1]] = m[1].replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
      }
    } catch (_) {}
    const fbBase = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : "");
    if (!fbBase || !fbBase.includes(".firebaseio.com") || fbBase.replace("https://","").startsWith("firebaseio.com")) fbBase = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
    if (fbBase && fbBase.startsWith("http")) {
      try {
        const res = await fetch(fbBase + "/inmobiliaria.json?shallow=true&t=" + Date.now());
        if (res.ok) {
          const keys = await res.json();
          if (keys && typeof keys === "object") {
            await Promise.all(Object.keys(keys).map(async k => {
              const rc = await fetch(`${fbBase}/inmobiliaria/${k}/config/nombreProyecto.json`).then(r => r.ok ? r.json() : null).catch(() => null);
              mapa[k] = rc || mapa[k] || k;
            }));
          }
        }
      } catch (_) {}
    }
    if (!mapa[pidActual]) mapa[pidActual] = CFG.nombreProyecto || pidActual;
    ["publicados", "matriz_saas", "marca_personal", "licencias", "suscripciones", "config_global"].forEach(x => delete mapa[x]);
    const entradas = Object.entries(mapa);
    sel.innerHTML = entradas.map(([k, nom]) => `<option value="${k}" ${k === pidActual ? "selected" : ""}>📂 ${nom}</option>`).join("");
    if (entradas.length <= 1) sel.style.display = "none";
    const esCli = new URLSearchParams(window.location.search).get("modo") === "cliente";
    const bCom = document.getElementById("badge-comision-asesor");
    if (bCom) bCom.style.display = esCli ? "none" : "inline-flex";
    const btnCli = document.getElementById("btn-vista-cliente");
    if (btnCli) btnCli.href = "asesor.html?proyecto=" + encodeURIComponent(pidActual) + "&modo=cliente";
  };
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", cargarSel);
  else cargarSel();
})();

(function(){ function ajV(){ const h=document.querySelector("header"), v=document.getElementById("visor"); if(h&&v) v.style.top=h.offsetHeight+"px"; } window.addEventListener("DOMContentLoaded", ajV); window.addEventListener("resize", ajV); setTimeout(ajV, 350); })();

window.addEventListener("resize", function(){ if (typeof aplicarCalibracionAsesor === "function") aplicarCalibracionAsesor(); });

function renderizarGarantiasHeader() { const box = document.getElementById("hdr-garantias"); if (box) { box.innerHTML = ""; box.style.display = "none"; } }

/* === VENTANA AZUL ORIGINAL DEL CLIENTE (TRASPLANTE OFICIAL MATRIZ) === */
(function() {
  const esCli = new URLSearchParams(window.location.search).get("modo") === "cliente";
  if (!esCli) return;
  document.documentElement.classList.add("modo-cliente");
  if (document.body) document.body.classList.add("modo-cliente");
  else window.addEventListener("DOMContentLoaded", () => document.body.classList.add("modo-cliente"));

  let relojOferta = null, ofertaMostrada = false, estadoLoteActivo = "";
  let cotizData = { precio: 0, plazo: 12, titulo: "", baseWsp: "", firma: "" };

  window.descargarProformaPNG = function descargarProformaPNG() {
      const titulo = (document.getElementById("t-titulo")?.innerText || "Lote Seleccionado").trim();
      const estado = (document.getElementById("t-estado")?.innerText || "DISPONIBLE").trim();
      const proyecto = (document.getElementById("t-proyecto")?.innerText || document.getElementById("hdr-proyecto")?.innerText || "Proyecto Inmobiliario").trim();
      const empresa = (document.getElementById("hdr-empresa")?.innerText || (typeof MARCA_PERSONAL !== "undefined" ? MARCA_PERSONAL.nombreAsesor : "Asesoría Inmobiliaria")).trim();
      const areaTxt = (document.getElementById("t-area")?.innerText || "-").trim();
      const precioTxt = (document.getElementById("t-precio")?.innerText || "S/ 0").trim();
      const iniPct = (document.getElementById("cotiz-ini-pct")?.innerText || "20").trim();
      const iniMonto = (document.getElementById("cotiz-ini-monto")?.innerText || "S/ 0").trim();
      const tipoTasa = (document.getElementById("cotiz-tipo-tasa")?.innerText || "12m sin intereses").trim();
      const cuotaTxt = (document.getElementById("cotiz-cuota")?.innerText || "S/ 0 / mes").trim();
      const bonoTag = (document.getElementById("cotiz-bono-tag")?.innerText || "").trim();
      const sepTxt = (document.getElementById("txt-sep")?.innerText || "S/ 500").trim();
      const asesorRef = localStorage.getItem("arcocasas_ref_asesor") || (typeof MARCA_PERSONAL !== "undefined" ? MARCA_PERSONAL.nombreAsesor : "") || empresa;
      const telRef = localStorage.getItem("arcocasas_ref_tel") || (typeof MARCA_PERSONAL !== "undefined" ? MARCA_PERSONAL.whatsappAsesor : "") || "";

      const canvas = document.createElement("canvas");
      canvas.width = 900;
      canvas.height = 1140;
      const ctx = canvas.getContext("2d");
      if (!ctx.roundRect) ctx.roundRect = function(x, y, w, h) { this.rect(x, y, w, h); };

      // Fondo tarjeta limpia
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, 0, 900, 1140);

      // Cabecera degradado azul corporativo
      const grad = ctx.createLinearGradient(0, 0, 900, 230);
      grad.addColorStop(0, "#082f49");
      grad.addColorStop(1, "#0284c7");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 900, 230);

      ctx.fillStyle = "#7dd3fc";
      ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
      ctx.fillText("PROFORMA COMERCIAL OFICIAL", 54, 62);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 38px system-ui, -apple-system, sans-serif";
      ctx.fillText(proyecto.slice(0, 34), 54, 115);

      ctx.fillStyle = "#e0f2fe";
      ctx.font = "600 22px system-ui, -apple-system, sans-serif";
      ctx.fillText(empresa.slice(0, 44), 54, 158);

      const hoy = new Date().toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" });
      ctx.fillStyle = "#bae6fd";
      ctx.font = "500 18px system-ui, -apple-system, sans-serif";
      ctx.fillText("Emitido el " + hoy, 54, 196);

      // Tarjeta Principal Lote
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(48, 258, 804, 240, 22);
      ctx.fill();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#082f49";
      ctx.font = "900 42px system-ui, -apple-system, sans-serif";
      ctx.fillText(titulo, 82, 326);

      // Badge Estado
      const esDisp = estado.includes("DISP");
      ctx.fillStyle = esDisp ? "#dcfce7" : "#fef3c7";
      ctx.beginPath();
      ctx.roundRect(82, 346, 220, 40, 20);
      ctx.fill();
      ctx.fillStyle = esDisp ? "#15803d" : "#b45309";
      ctx.font = "900 19px system-ui, -apple-system, sans-serif";
      ctx.fillText(estado, 108, 373);

      // Área y Precio
      ctx.fillStyle = "#475569";
      ctx.font = "600 22px system-ui, -apple-system, sans-serif";
      ctx.fillText("Área Total del Terreno:", 82, 432);
      const _numAreaM2 = Number(String(areaTxt || "").replace(/[^0-9.]/g, "")) || 0;
      const _numPrecM2 = Number(String(precioTxt || "").replace(/[^0-9.]/g, "")) || 0;
      const _pm2Str = (_numAreaM2 > 0 && _numPrecM2 > 0) ? ("  (S/ " + (_numPrecM2 / _numAreaM2).toFixed(2) + " / m²)") : "";
      ctx.fillStyle = "#0f172a";
      ctx.font = "900 25px system-ui, -apple-system, sans-serif";
      ctx.fillText(areaTxt + _pm2Str, 355, 432);

      ctx.fillStyle = "#475569";
      ctx.font = "600 22px system-ui, -apple-system, sans-serif";
      ctx.fillText("Valor del Lote:", 82, 474);
      ctx.fillStyle = "#0284c7";
      ctx.font = "900 30px system-ui, -apple-system, sans-serif";
      ctx.fillText(precioTxt, 355, 474);

      // Tarjeta Plan de Financiamiento
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(48, 524, 804, 390, 22);
      ctx.fill();
      ctx.strokeStyle = "#cbd5e1";
      ctx.stroke();

      ctx.fillStyle = "#0369a1";
      ctx.font = "900 24px system-ui, -apple-system, sans-serif";
      const _esContP = (typeof CFG !== "undefined") && (CFG.modoInteres === "solo_contado" || CFG.soloContado === true);
      ctx.fillText(_esContP ? "🔥 OFERTA ESPECIAL AL CONTADO" : "📊 SIMULACIÓN DE FINANCIAMIENTO", 82, 576);

      const _tachP = (document.getElementById("contado-precio-tachado")?.innerText || "").trim();
      const _finP = (document.getElementById("contado-precio-final")?.innerText || precioTxt).replace(/^Hoy al contado:\s*/i, "").trim();
      const filas = _esContP ? [
        ["Precio Referencial:", _tachP || precioTxt],
        ["Precio Final Contado:", _finP],
        ["Separa hoy con:", sepTxt],
        ["Modalidad:", "Pago 100% al Contado"]
      ] : [
        ["Separa hoy con:", sepTxt],
        ["Cuota Inicial (" + iniPct + "%):", iniMonto],
        ["Plazo y Modalidad:", tipoTasa]
      ];
      if (bonoTag) filas.unshift(["Beneficio Aplicado:", bonoTag]);

      let yPos = 632;
      filas.forEach(([lbl, val]) => {
        const esRefTach = _esContP && lbl.startsWith("Precio Referencial");
        const esFinalCont = _esContP && lbl.startsWith("Precio Final Contado");
        ctx.fillStyle = "#475569";
        ctx.font = "600 22px system-ui, -apple-system, sans-serif";
        ctx.fillText(lbl, 82, yPos);
        ctx.fillStyle = esRefTach ? "#94a3b8" : (esFinalCont ? "#047857" : "#0f172a");
        ctx.font = esFinalCont ? "900 25px system-ui, -apple-system, sans-serif" : "800 23px system-ui, -apple-system, sans-serif";
        const txtV = val.slice(0, 34);
        ctx.fillText(txtV, 385, yPos);
        if (esRefTach) {
          const wV = ctx.measureText(txtV).width || 110;
          ctx.save();
          ctx.strokeStyle = "#dc2626";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(382, yPos - 8);
          ctx.lineTo(388 + wV, yPos - 8);
          ctx.stroke();
          ctx.restore();
        }
        yPos += 52;
      });

      // Caja Destacada (Ahorro Contado vs Cuota Mensual)
      const _nTach = Number(String(_tachP || "").replace(/[^0-9.]/g, "")) || 0;
      const _nFin = Number(String(_finP || "").replace(/[^0-9.]/g, "")) || 0;
      const _ahorroC = Math.max(0, Math.round(_nTach - _nFin));
      ctx.fillStyle = _esContP ? "#ecfdf5" : "#eff6ff";
      ctx.beginPath();
      ctx.roundRect(78, 800, 744, 88, 16);
      ctx.fill();
      ctx.strokeStyle = _esContP ? "#10b981" : "#38bdf8";
      ctx.stroke();

      ctx.fillStyle = _esContP ? "#047857" : "#0369a1";
      ctx.font = "800 23px system-ui, -apple-system, sans-serif";
      ctx.fillText(_esContP ? (_ahorroC > 0 ? "AHORRO DIRECTO AL CONTADO:" : "PRECIO FINAL AL CONTADO:") : "CUOTA MENSUAL ESTIMADA:", 104, 853);
      ctx.fillStyle = _esContP ? "#065f46" : "#082f49";
      ctx.font = "900 32px system-ui, -apple-system, sans-serif";
      ctx.fillText(_esContP ? (_ahorroC > 0 ? "S/ " + _ahorroC.toLocaleString("es-PE") : _finP) : cuotaTxt, 480, 855);

      // Pie de Asesor
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(48, 926, 804, 184, 20);
      ctx.fill();

      ctx.fillStyle = "#38bdf8";
      ctx.font = "800 18px system-ui, -apple-system, sans-serif";
      ctx.fillText("ATENCIÓN PERSONALIZADA Y RESERVAS", 82, 964);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 26px system-ui, -apple-system, sans-serif";
      ctx.fillText("Asesor: " + asesorRef.slice(0, 36), 82, 1004);

      const _numCfgW = String(telRef || (typeof CFG !== "undefined" && CFG.numeroWhatsapp) || "").replace(/[^0-9]/g, "");
      if (_numCfgW) {
        const _loc9 = _numCfgW.startsWith("51") ? _numCfgW.slice(2) : _numCfgW;
        const _wspFmt = _loc9.length === 9 ? ("+51 " + _loc9.slice(0,3) + " " + _loc9.slice(3,6) + " " + _loc9.slice(6)) : ("+51 " + _loc9);
        ctx.fillStyle = "#4ade80";
        ctx.font = "800 21px system-ui, -apple-system, sans-serif";
        ctx.fillText("📱 WhatsApp directo: " + _wspFmt, 82, 1044);
      }

      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 18px system-ui, -apple-system, sans-serif";
      ctx.fillText("Consulta disponibilidad inmediata en nuestro plano interactivo", 82, _numCfgW ? 1084 : 1046);

      // Dibujar logo si ya cargó en el DOM
      const logoEl = document.getElementById("hdr-logo");
      const finalizarDescarga = () => {
        const link = document.createElement("a");
        if (typeof registrarLeadEmbudo === "function") registrarLeadEmbudo(titulo, "Proforma PNG");
        const slugLote = titulo.replace(/[^a-zA-Z0-9_-]/g, "_");
        link.download = "Proforma_" + slugLote + ".png";
        link.href = canvas.toDataURL("image/png");
        link.click();
      };

      if (logoEl && logoEl.complete && logoEl.naturalWidth > 0) {
        try {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.roundRect(720, 48, 126, 126, 18);
          ctx.fill();
          ctx.drawImage(logoEl, 730, 58, 106, 106);
        } catch (e) {}
      }
      finalizarDescarga();
    }

  
    let lotesComparados = [];

    function _parseNum(str) {
      const n = parseFloat(String(str || "").replace(/[^0-9.]/g, ""));
      return isNaN(n) ? 0 : n;
    }

    function actualizarContadorComparador() {
      const el = document.getElementById("comp-count");
      if (el) el.innerText = String(lotesComparados.length);
    }

    function agregarLoteAComparador() {
      const titulo = (document.getElementById("t-titulo")?.innerText || "").trim();
      if (!titulo) return;
      const areaTxt = (document.getElementById("t-area")?.innerText || "-").trim();
      const precioTxt = (document.getElementById("t-precio")?.innerText || "S/ 0").trim();
      const iniTxt = (document.getElementById("cotiz-ini-monto")?.innerText || "-").trim();
      const cuotaTxt = (document.getElementById("cotiz-cuota")?.innerText || "-").trim();
      const estado = (document.getElementById("t-estado")?.innerText || "DISPONIBLE").trim();
      const areaN = _parseNum(areaTxt);
      const precioN = _parseNum(precioTxt);
      const pm2 = (areaN > 0 && precioN > 0) ? ("S/ " + (precioN / areaN).toFixed(2)) : "-";

      const idxExist = lotesComparados.findIndex(x => x.titulo === titulo);
      const item = { titulo, estado, areaTxt, precioTxt, pm2, iniTxt, cuotaTxt, precioN };
      if (idxExist !== -1) {
        lotesComparados[idxExist] = item;
      } else {
        if (lotesComparados.length >= 3) lotesComparados.shift();
        lotesComparados.push(item);
      }
      actualizarContadorComparador();
      abrirModalComparador();
    }

    function abrirModalComparador() {
      const modal = document.getElementById("modal-comparador");
      const wrap = document.getElementById("comp-tabla-wrap");
      if (!modal || !wrap) return;
      if (!lotesComparados.length) {
        wrap.innerHTML = '<p style="text-align:center;color:#64748b;padding:24px;font-weight:600;">Aún no has agregado lotes. Selecciona un lote en el plano y presiona <b>"⚖️ Agregar a Comparador"</b> (hasta 3 lotes).</p>';
      } else {
        const minPrecio = Math.min(...lotesComparados.filter(x => x.precioN > 0).map(x => x.precioN));
        const cols = lotesComparados.map(l => `<th style="padding:10px;background:#082f49;color:#fff;text-align:center;border-radius:8px 8px 0 0;">${l.titulo}${l.precioN === minPrecio && lotesComparados.length > 1 ? '<div style="font-size:0.68rem;background:#22c55e;color:#052e16;padding:2px 6px;border-radius:99px;margin-top:4px;">🏆 MEJOR PRECIO</div>' : ''}</th>`).join("");
        const fila = (lbl, fn) => `<tr><td style="padding:10px;font-weight:800;background:#f1f5f9;border-bottom:1px solid #e2e8f0;">${lbl}</td>${lotesComparados.map(l => `<td style="padding:10px;text-align:center;border-bottom:1px solid #e2e8f0;font-weight:700;">${fn(l)}</td>`).join("")}</tr>`;
        wrap.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:0.86rem;">
          <thead><tr><th style="padding:10px;text-align:left;color:#64748b;">Atributo</th>${cols}</tr></thead>
          <tbody>
            ${fila("Estado", l => l.estado)}
            ${fila("Área Total", l => l.areaTxt)}
            ${fila("Precio Lista", l => '<span style="color:#0284c7;font-weight:900;">' + l.precioTxt + '</span>')}
            ${fila("Precio por m²", l => l.pm2)}
            ${fila("Cuota Inicial", l => l.iniTxt)}
            ${fila("Cuota Mensual Est.", l => '<span style="color:#15803d;font-weight:900;">' + l.cuotaTxt + '</span>')}
          </tbody>
        </table>`;
      }
      modal.style.display = "flex";
    }

    function cerrarModalComparador() {
      const m = document.getElementById("modal-comparador");
      if (m) m.style.display = "none";
    }

    function limpiarComparador() {
      lotesComparados = [];
      actualizarContadorComparador();
  }
  window.abrirTarjetaAzulCliente = function(d, id) {
    if (!d) return;
    try { if (typeof window.syncGarantiasCliente === "function") window.syncGarantiasCliente(); } catch (_) {}
    const pEx = document.getElementById("panel-excel");
    if (pEx) pEx.style.display = "none";
    const tar = document.getElementById("tarjeta");
    const _btnComp = document.getElementById("btn-agregar-comparador");
    if (_btnComp) {
      const _dispCount = Object.values(typeof inventarioLotes !== "undefined" ? inventarioLotes : {}).filter(x => x && String(x.estado || "DISPONIBLE").toUpperCase() === "DISPONIBLE").length;
      _btnComp.style.display = (_dispCount > 2) ? "block" : "none";
    }
    if (!tar) return;
    if (tar.parentElement && tar.parentElement.id === "visor") document.body.appendChild(tar);

    clearTimeout(relojOferta);
    ofertaMostrada = false;
    estadoLoteActivo = d.estado || "DISPONIBLE";

    const emp = (typeof CFG !== "undefined" && CFG.nombreEmpresa) ? CFG.nombreEmpresa : "Inmobiliaria";
    const proy = (typeof CFG !== "undefined" && CFG.nombreProyecto) ? CFG.nombreProyecto : "Proyecto";
    const _invReal = (typeof CFG !== "undefined" && Array.isArray(CFG.inventarioLotes)) ? CFG.inventarioLotes : [];
    const _matchLote = _invReal.find(x => (id && String(x.id).toUpperCase() === String(id).toUpperCase()) || (String(x.manzana || "").toUpperCase() === String(d.manzana || "").toUpperCase() && String(x.lote || "").replace(/^0+/, "") === String(d.lote || "").replace(/^0+/, "")));
    if (_matchLote) {
      if ((!d.area || d.area === "-" || d.area === "Consultar") && _matchLote.area) d.area = _matchLote.area;
      if ((!d.medidas || d.medidas === "-" || d.medidas === "Consultar") && _matchLote.medidas) d.medidas = _matchLote.medidas;
      const _pMatch = Number(_matchLote.precio || _matchLote.precioNum || 0) || Number((window._POLIGONOS_PLANO_NUBE || []).find(z => String(z.id).toUpperCase() === String(id || d.id || "").toUpperCase())?.precio || 0);
      if ((!Number(d.precioNum) || Number(d.precioNum) <= 0) && _pMatch > 0) { d.precioNum = _pMatch; d.precio = "S/ " + _pMatch.toLocaleString("es-PE"); }
    }
    const titulo = (d.manzana ? "Mz. " + d.manzana + " • " : "") + "Lote " + (d.lote || id || "");
    const precioTxt = (typeof formatSoles === "function") ? formatSoles(d.precioNum) : (d.precio || ("S/ " + (d.precioNum || 0)));

    const setTxt = (elId, val) => { const el = document.getElementById(elId); if (el) el.innerText = val; };
    setTxt("t-empresa", emp);
    setTxt("t-proyecto", proy);
    const logoEl = document.getElementById("t-logo");
    const _lgSrc = (CFG.estilos && CFG.estilos.archivoLogo) || CFG.logo || localStorage.getItem("arcocasas_logo_b64_" + obtenerIdProyAsesor()) || "";
    if (logoEl && _lgSrc) logoEl.src = _lgSrc;

    setTxt("t-titulo", titulo);
    const badge = document.getElementById("t-estado");
    if (badge) {
      badge.innerText = estadoLoteActivo;
      badge.style.background = estadoLoteActivo === "DISPONIBLE" ? "#86efac" : (estadoLoteActivo === "SEPARADO" ? "#fde047" : "#fda4af");
      badge.style.color = estadoLoteActivo === "DISPONIBLE" ? "#064e3b" : (estadoLoteActivo === "SEPARADO" ? "#713f12" : "#881337");
    }
    setTxt("t-area", d.area || "-");
    setTxt("t-med", d.medidas || "-");
    setTxt("t-precio", precioTxt);
    const q = new URLSearchParams(window.location.search);
    const asesorNom = (q.get("asesor") || (typeof MARCA_PERSONAL !== "undefined" ? MARCA_PERSONAL.nombreAsesor : "") || "").trim();
    const boxAs = document.getElementById("t-asesor-box");
    if (boxAs) {
      if (asesorNom) { boxAs.style.display = "inline-flex"; setTxt("t-asesor-nombre", asesorNom); }
      else boxAs.style.display = "none";
    }
    const firma = asesorNom ? " (Atención: " + asesorNom + ")" : "";

    const est = (typeof CFG !== "undefined" && CFG.estilos) ? CFG.estilos : {};
    const _locP = (leerJSONStorage("arcocasas_proyectos_local", {}) || {})[obtenerIdProyAsesor()] || {};
    const _cfgMix = Object.assign({}, _locP, CFG || {});
    const sepAct = (_cfgMix.activoSeparacionPromo !== false);
    const sep = sepAct ? Number(_cfgMix.montoSeparacionPromo ?? est.montoSeparacion ?? _cfgMix.montoSeparacion ?? 0) : 0;
    const bonoAct = (_cfgMix.activoBonoDescuento !== false);
    const bono = bonoAct ? Number(_cfgMix.bonoDescuentoPromo ?? est.descuentoDirecto ?? _cfgMix.bonoDescuento ?? 0) : 0;
    setTxt("txt-sep", "S/ " + sep.toLocaleString("es-PE"));
    setTxt("txt-bono", "S/ " + bono.toLocaleString("es-PE"));
    const _liSep = document.getElementById("txt-sep")?.closest("li");
    if (_liSep) _liSep.style.display = (sepAct && sep > 0) ? "list-item" : "none";
    const _liBono = document.getElementById("txt-bono")?.closest("li");
    if (_liBono) _liBono.style.display = (bonoAct && bono > 0) ? "list-item" : "none";
    const _mesesCfg = Number(CFG.tiempoFinanciamientoMeses || est.tiempoFinanciamientoMeses || 12);
    const _teaCfg = Number(CFG.tasaTea || est.tasaTea || 0);
    const _liPlazo = Array.from(document.querySelectorAll("#promo li")).find(li => /facilidades|intereses|meses|contado/i.test(li.innerText));
    if (_liPlazo) _liPlazo.innerText = (CFG.modoInteres === "solo_contado") ? "Modalidad: Pago al contado" : ("Facilidades de pago: hasta " + _mesesCfg + " meses" + (_teaCfg > 0 ? " (TEA " + _teaCfg + "%)" : " sin intereses"));

    const mEl = document.getElementById("t-maps");
    if (mEl) {
      const urlMaps = (typeof CFG !== "undefined" && CFG.enlaceGoogleMaps) ? CFG.enlaceGoogleMaps : "";
      if (urlMaps) { mEl.href = urlMaps; mEl.style.display = "flex"; }
      else mEl.style.display = "none";
    }
    const telRaw = (q.get("tel") || (typeof CFG !== "undefined" ? CFG.numeroWhatsapp : "") || (typeof MARCA_PERSONAL !== "undefined" ? MARCA_PERSONAL.whatsappAsesor : "") || "51964910011").replace(/[^0-9]/g, "");
    const telF = telRaw.startsWith("51") ? telRaw : "51" + telRaw;
    const baseWsp = ["https://", "api.", "whatsapp.", "com/send?phone="].join("") + telF + "&text=";

    const boxCotiz = document.getElementById("box-cotizador");
    const esSoloContado = (typeof CFG !== "undefined") && (CFG.modoInteres === "solo_contado" || CFG.soloContado === true);
    if (boxCotiz) {
      const _pReal = Number(d.precioNum) || Number(String(d.precio || '').replace(/[^0-9.]/g, '')) || 0;
      if (estadoLoteActivo === "DISPONIBLE" && _pReal > 0 && !esSoloContado) {
        cotizData = { precio: _pReal, plazo: 12, titulo: titulo, baseWsp: baseWsp, firma: firma };
        const tagBono = document.getElementById("cotiz-bono-tag");
        if (tagBono) tagBono.innerText = bono > 0 ? "-S/ " + bono.toLocaleString("es-PE") + " bono" : "";
        const sl = document.getElementById("cotiz-slider");
        if (sl) sl.value = 20;
        document.querySelectorAll(".btn-mes").forEach((b, i) => b.classList.toggle("activo", i === 0));
        boxCotiz.style.display = "block";
        window.recalcularCuota();
        const bCont = document.getElementById("box-oferta-contado");
        if (bCont) bCont.style.display = "none";
      } else {
        boxCotiz.style.display = "none";
        const bCont = document.getElementById("box-oferta-contado");
        if (bCont) {
          if (estadoLoteActivo === "DISPONIBLE" && esSoloContado) {
            if (_pReal > 0) {
              const pctGerC = Number(d.pctPromo || (inventarioLotes[id] && inventarioLotes[id].pctPromo) || 0);
              const pFinalC = _pReal;
              const pTachado = pctGerC > 0 ? Math.round(pFinalC * (1 + pctGerC / 100)) : pFinalC;
              const badgeAhorra = Array.from(bCont.querySelectorAll("span,div")).find(el => el.children.length === 0 && /AHORRA/i.test(el.textContent));
              if (badgeAhorra) { badgeAhorra.textContent = pctGerC > 0 ? ("AHORRA " + pctGerC + "%") : "PRECIO DIRECTO"; }
              const elTach = document.getElementById("contado-precio-tachado");
              if (elTach) {
                elTach.textContent = "S/ " + pTachado.toLocaleString("es-PE");
                elTach.style.textDecoration = pctGerC > 0 ? "line-through" : "none";
              }
              const elAhorroTag = document.getElementById("contado-ahorro-tag");
              if (elAhorroTag) {
                elAhorroTag.style.display = pctGerC > 0 ? "inline-block" : "none";
                elAhorroTag.textContent = "Ahorras S/ " + Math.max(0, pTachado - pFinalC).toLocaleString("es-PE");
              }
              setTxt("contado-precio-final", "Hoy al contado: S/ " + pFinalC.toLocaleString("es-PE"));
            } else {
              setTxt("contado-precio-tachado", "Precio lista: Consultar");
              setTxt("contado-precio-final", "Hoy al contado: Oferta directa");
            }
            bCont.style.display = "block";
          } else {
            bCont.style.display = "none";
          }
        }
      }
    }

    const m1 = encodeURIComponent("Hola " + emp + firma + ", vi el plano de " + proy + " y deseo información del " + titulo + " (" + (d.area || "") + ", " + precioTxt + ").");
    const m2 = encodeURIComponent("Hola " + emp + firma + "! Deseo SEPARAR CON S/ " + sep.toLocaleString("es-PE") + " el " + titulo + " (" + (d.area || "") + ") en " + proy + ((!esSoloContado && bono > 0) ? (" con el bono de S/ " + bono.toLocaleString("es-PE") + ".") : "."));
    const btnW1 = document.getElementById("t-wsp");
    if (btnW1) { btnW1.href = baseWsp + m1; btnW1.onclick = e => { e.preventDefault(); window.location.href = baseWsp + m1; }; }
    const btnW2 = document.getElementById("t-wsp-promo");
    if (btnW2) { btnW2.href = baseWsp + m2; btnW2.onclick = e => { e.preventDefault(); window.location.href = baseWsp + m2; }; }

    const promoEl = document.getElementById("promo");
    if (promoEl) promoEl.style.display = "none";
    tar.style.setProperty("display", "block", "important"); tar.style.zIndex = "9999";
    document.body.classList.add("tarjeta-abierta");
    if (estadoLoteActivo === "DISPONIBLE" && promoEl) {
      relojOferta = setTimeout(function() { promoEl.style.display = "block"; ofertaMostrada = true; }, 1400);
    }
  };
})();


/* === DELEGADO CLIC MAPA VIVO (SOPORTE SVG DINAMICO FIREBASE) === */
(function() {
  const bindMapaClick = () => {
    const caja = document.getElementById("caja-mapa");
    if (!caja || caja._delegadoLoteOk) return;
    caja._delegadoLoteOk = true;
    caja.addEventListener("click", function(e) {
      if (typeof seMovioMapa !== "undefined" && seMovioMapa) return;
      let poly = e.target.closest(".lote, polygon[id^='LOTE'], path[id^='LOTE']");
      if (!poly && e.target.tagName && e.target.tagName.toLowerCase() === "text") {
        const num = (e.target.textContent || "").replace(/[^0-9]/g, "");
        poly = Array.from(caja.querySelectorAll(".lote, polygon[id], path[id]")).find(el => {
          const eid = (el.id || "").toUpperCase();
          return num && (eid.endsWith("-" + num) || eid.endsWith("-" + num.padStart(2, "0")) || eid.includes(num));
        });
      }
      if (!poly) return;
      const pid = poly.id || Object.keys(inventarioLotes || {})[0];
      if (pid && typeof abrirCotizadorParaLote === "function") abrirCotizadorParaLote(pid);
    }, true);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindMapaClick);
  else bindMapaClick();
  setTimeout(bindMapaClick, 800);
})();


window.abrirModalLeadRapido = function() {
  const m = document.getElementById("modal-lead-rapido"); if (!m) return;
  const tit = (document.getElementById("t-titulo")?.innerText || "Unidad seleccionada").trim();
  const area = (document.getElementById("t-area")?.innerText || "").trim();
  const prec = (document.getElementById("t-precio")?.innerText || "").trim();
  const sub = document.getElementById("lead-sub-unidad");
  if (sub) sub.innerText = tit + (area ? " • " + area : "") + (prec ? " (" + prec + ")" : "");
  const sel = document.getElementById("lead-motivo");
  const esCont = (typeof CFG !== "undefined") && (CFG.modoInteres === "solo_contado" || CFG.soloContado === true);
  if (sel && esCont) {
    sel.innerHTML = '<option value="Agendar visita guiada al terreno">📅 Agendar visita guiada al terreno</option><option value="Solicitar ficha técnica y ubicación exacta">📍 Solicitar ficha técnica y ubicación</option>';
  }
  document.body.appendChild(m);
  m.style.setProperty("z-index", "999999", "important");
  m.style.setProperty("display", "flex", "important");
  m.style.setProperty("pointer-events", "auto", "important");
};
window.cerrarModalLeadRapido = window.cerrarLeadRapido = function() {
  const m = document.getElementById("modal-lead-rapido"); if (m) m.style.display = "none";
};
window.enviarLeadRapido = async function() {
  const nom = (document.getElementById("lead-nombre")?.value || "").trim();
  const tel = (document.getElementById("lead-tel")?.value || "").trim();
  const mot = (document.getElementById("lead-motivo")?.value || "Agendar visita guiada al terreno").trim();
  if (!nom) { alert("Por favor ingresa tu nombre completo."); document.getElementById("lead-nombre")?.focus(); return; }
  if (tel.replace(/[^0-9]/g, "").length < 6) { alert("Por favor ingresa un número de WhatsApp válido."); document.getElementById("lead-tel")?.focus(); return; }
  const pid = (typeof obtenerIdProyAsesor === "function") ? obtenerIdProyAsesor() : "proyecto-principal";
  const tit = (document.getElementById("t-titulo")?.innerText || "Unidad").trim();
  const emp = (typeof CFG !== "undefined" && CFG.nombreEmpresa) ? CFG.nombreEmpresa : "Asesoría Inmobiliaria";
  const proy = (typeof CFG !== "undefined" && CFG.nombreProyecto) ? CFG.nombreProyecto : "Proyecto";
  const leadObj = { fecha: new Date().toLocaleString("es-PE"), nombre: nom, telefono: tel, unidad: tit, motivo: mot, proyecto: proy };
  try {
    const kP = "arcocasas_postores_" + pid;
    const arr = JSON.parse(localStorage.getItem(kP) || "[]");
    arr.unshift(leadObj);
    localStorage.setItem(kP, JSON.stringify(arr));
  } catch (_) {}
  try {
    await fetch("https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com/inmobiliaria/" + pid + "/leads.json", { method: "POST", body: JSON.stringify(leadObj) });
  } catch (_) {}
  window.cerrarModalLeadRapido();
  const numWsp = String((typeof CFG !== "undefined" && CFG.numeroWhatsapp) || "").replace(/[^0-9]/g, "");
  const telF = numWsp ? (numWsp.startsWith("51") ? numWsp : "51" + numWsp) : "";
  const msg = encodeURIComponent("Hola " + emp + "! Soy " + nom + " (Cel: " + tel + "). Deseo: " + mot + " para " + tit + " en " + proy + ".");
  window.location.href = (telF ? "https://wa.me" + telF + "?text=" : "https://wa.me") + msg;
};

document.addEventListener("click", function(ev){ if (ev.target && ev.target.closest("#btn-agendar-visita")) { ev.preventDefault(); ev.stopPropagation(); if (typeof window.abrirModalLeadRapido === "function") window.abrirModalLeadRapido(); } }, true);

document.addEventListener("click", function(ev){ if (ev.target && ev.target.closest("#btn-descargar-proforma")) { ev.preventDefault(); ev.stopPropagation(); if (typeof window.descargarProformaPNG === "function") window.descargarProformaPNG(); } }, true);


window.actualizarCintilloGarantias = function() {
  try {
    const pid = (typeof obtenerIdProyAsesor === "function") ? obtenerIdProyAsesor() : "proyecto-principal";
    const locP = (typeof leerJSONStorage === "function" ? leerJSONStorage("arcocasas_proyectos_local", {}) : {})[pid] || {};
    const cfgM = Object.assign({}, locP, (typeof CFG !== "undefined" ? CFG : {}));
    const est = Object.assign({}, locP.estilos || {}, cfgM.estilos || {});
    const g1 = String(est.garantia1 ?? cfgM.garantia1 ?? "").trim();
    const g2 = String(est.garantia2 ?? cfgM.garantia2 ?? "").trim();
    const g3 = String(est.garantia3 ?? cfgM.garantia3 ?? "").trim();
    const cont = document.getElementById("cintillo-garantias");
    let visibles = 0;
    [["badge-1", g1], ["badge-2", g2], ["badge-3", g3]].forEach(([id, txt]) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (txt) { el.innerText = txt; el.style.display = "inline-flex"; visibles++; }
      else { el.style.display = "none"; }
    });
    if (cont) { const hdr = document.querySelector("header"); if (hdr) cont.style.top = hdr.offsetHeight + "px"; cont.style.display = visibles > 0 ? "flex" : "none"; }
  } catch (_) {}
};
document.addEventListener("DOMContentLoaded", () => { if (typeof window.actualizarCintilloGarantias === "function") window.actualizarCintilloGarantias(); });
setTimeout(() => { if (typeof window.actualizarCintilloGarantias === "function") window.actualizarCintilloGarantias(); }, 900);
setTimeout(() => { if (typeof window.actualizarCintilloGarantias === "function") window.actualizarCintilloGarantias(); }, 2200);
window.addEventListener("resize", () => { if (typeof window.actualizarCintilloGarantias === "function") window.actualizarCintilloGarantias(); });


window._GALERIA_CLIENT_FOTOS = [];
window._GALERIA_CLIENT_IDX = 0;
window.renderizarFotoGaleriaCliente = function() {
  const arr = window._GALERIA_CLIENT_FOTOS || [];
  const img = document.getElementById("gal-cli-img");
  const tit = document.getElementById("gal-cli-tit");
  const cnt = document.getElementById("gal-cli-cnt");
  if (!arr.length || !img) return;
  const i = ((window._GALERIA_CLIENT_IDX % arr.length) + arr.length) % arr.length;
  window._GALERIA_CLIENT_IDX = i;
  const item = arr[i];
  const src = typeof item === "string" ? item : (item.url || item.src || item.dataUrl || item.imagen || "");
  const label = (typeof item === "object" && item) ? (item.titulo || item.nombre || item.descripcion || ("Foto " + (i + 1))) : ("Foto " + (i + 1) + " del Proyecto");
  img.src = src;
  if (tit) tit.innerText = label;
  if (cnt) cnt.innerText = (i + 1) + " / " + arr.length;
};
window.navegarGaleriaCliente = function(delta) {
  window._GALERIA_CLIENT_IDX = (window._GALERIA_CLIENT_IDX || 0) + delta;
  window.renderizarFotoGaleriaCliente();
};
window.abrirGaleriaFotosCliente = async function() {
  const pid = (typeof obtenerIdProyAsesor === "function") ? obtenerIdProyAsesor() : "proyecto-principal";
  let fotos = (typeof CFG === "object" && Array.isArray(CFG.galeriaFotos)) ? CFG.galeriaFotos : [];
  try {
    const r = await fetch(`https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com/inmobiliaria/${pid}/config/galeriaFotos.json?t=${Date.now()}`);
    if (r.ok) {
      const d = await r.json();
      if (Array.isArray(d)) fotos = d;
      else if (d && typeof d === "object") fotos = Object.values(d);
    }
  } catch (_) {}
  fotos = (fotos || []).filter(x => x && (typeof x === "string" ? x.trim() : (x.url || x.src || x.dataUrl || x.imagen)));
  if (!fotos.length) { alert("📸 Aún no se han subido fotos a la galería de este proyecto."); return; }
  window._GALERIA_CLIENT_FOTOS = fotos;
  window._GALERIA_CLIENT_IDX = 0;
  window.renderizarFotoGaleriaCliente();
  const m = document.getElementById("modal-galeria-cliente");
  if (m) m.style.display = "flex";
};


window._galeriaFotosCache = [];
window._galIdx = 0;
async function cargarFotosProyectoNube() {
  if (window._galeriaFotosCache.length) return window._galeriaFotosCache;
  const pid = (typeof obtenerIdProyAsesor === "function") ? obtenerIdProyAsesor() : "proyecto-principal";
  try {
    const r = await fetch("https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com/inmobiliaria/" + pid + "/config/galeriaFotos.json?t=" + Date.now());
    if (r.ok) {
      const d = await r.json();
      const arr = Array.isArray(d) ? d : (d && typeof d === "object" ? Object.values(d) : []);
      window._galeriaFotosCache = arr.map(x => typeof x === "string" ? x : (x && (x.url || x.src || x.data) || "")).filter(Boolean);
    }
  } catch (_) {}
  const bdg = document.getElementById("badge-cnt-fotos");
  if (bdg && window._galeriaFotosCache.length) bdg.innerText = window._galeriaFotosCache.length;
  return window._galeriaFotosCache;
}
window.renderGaleriaSlide = function(idx) {
  const fotos = window._galeriaFotosCache || [];
  if (!fotos.length) return;
  window._galIdx = (idx + fotos.length) % fotos.length;
  const img = document.getElementById("gal-img-activa");
  const cnt = document.getElementById("gal-contador");
  const mini = document.getElementById("gal-miniaturas");
  if (img) img.src = fotos[window._galIdx];
  if (cnt) cnt.innerText = "(" + (window._galIdx + 1) + " / " + fotos.length + ")";
  if (mini) {
    mini.innerHTML = fotos.map((u, i) => `<img src="${u}" onclick="window.renderGaleriaSlide(${i})" style="width:62px;height:46px;object-fit:cover;border-radius:8px;cursor:pointer;flex-shrink:0;border:${i === window._galIdx ? '2px solid #38bdf8' : '1px solid rgba(148,163,184,0.3)'};opacity:${i === window._galIdx ? '1' : '0.6'};" />`).join("");
  }
};
window.navegarGaleriaProyecto = function(delta) { window.renderGaleriaSlide((window._galIdx || 0) + delta); };
window.cerrarGaleriaFotosProyecto = function() {
  const mod = document.getElementById("modal-galeria-proyecto");
  if (mod) mod.style.display = "none";
  if (window._reabrirTarjetaTrasGaleria) {
    const tar = document.getElementById("tarjeta");
    if (tar) tar.style.display = "block";
    window._reabrirTarjetaTrasGaleria = false;
  }
};
window.abrirGaleriaFotosProyecto = async function() {
  const fotos = await cargarFotosProyectoNube();
  if (!fotos.length) return alert("Aún no se han subido fotos en Configuración para este proyecto.");
  const tar = document.getElementById("tarjeta");
  if (tar && tar.style.display !== "none") { tar.style.display = "none"; window._reabrirTarjetaTrasGaleria = true; }
  const mod = document.getElementById("modal-galeria-proyecto");
  if (mod) mod.style.display = "flex";
  window.renderGaleriaSlide(0);
};
setTimeout(cargarFotosProyectoNube, 1000);


(function(){
  let sx = 0;
  document.addEventListener("touchstart", e => { if (e.target && e.target.id === "gal-img-activa") sx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener("touchend", e => {
    if (!sx || !e.target || e.target.id !== "gal-img-activa") return;
    const dx = e.changedTouches[0].clientX - sx; sx = 0;
    if (Math.abs(dx) > 40 && typeof window.navegarGaleriaProyecto === "function") window.navegarGaleriaProyecto(dx < 0 ? 1 : -1);
  }, { passive: true });
})();


(function(){
  const qp = new URLSearchParams(location.search);
  const esPreview = qp.get("modo") === "preview" || qp.get("preview") === "1";
  const esRolGerente = qp.get("rol") === "gerente";
  function aplicarRolExplicitAsesor() {
    const pid = (typeof obtenerIdProyAsesor === "function") ? obtenerIdProyAsesor() : "proyecto-principal";
    const btnCli = document.getElementById("btn-vista-cliente");
    const modLogin = document.getElementById("modal-login");
    if (esPreview) {
      if (modLogin) modLogin.style.display = "none";
      const emp = document.getElementById("hdr-empresa");
      if (emp) emp.innerText = "VISTA PREVIA • CONFIGURACIÓN";
      const boxAs = document.getElementById("t-asesor-box");
      if (boxAs) boxAs.style.display = "none";
      const bdgCom = document.getElementById("badge-comision-asesor");
      if (bdgCom) bdgCom.style.display = "none";
      if (btnCli) btnCli.href = "asesor.html?proyecto=" + encodeURIComponent(pid) + "&modo=cliente&preview=1";
    } else if (esRolGerente) {
      if (modLogin) modLogin.style.display = "none";
      const telG = String((typeof CFG !== "undefined" && CFG.numeroWhatsapp) || "51964910011").replace(/[^0-9]/g, "");
      if (typeof sesionAsesor !== "undefined" && sesionAsesor) {
        sesionAsesor.nombre = "Gerencia";
        sesionAsesor.tel = telG.startsWith("51") ? telG : "51" + telG;
      }
      const emp = document.getElementById("hdr-empresa");
      if (emp) emp.innerText = "GERENCIA • VISTA EJECUTIVA";
      const nomAs = document.getElementById("t-asesor-nombre");
      const boxAs = document.getElementById("t-asesor-box");
      if (nomAs && boxAs) { nomAs.innerText = "Gerencia"; boxAs.style.display = "inline-block"; }
      const bdgCom = document.getElementById("badge-comision-asesor");
      if (bdgCom) bdgCom.style.display = "none";
      if (btnCli) btnCli.href = "asesor.html?proyecto=" + encodeURIComponent(pid) + "&modo=cliente&rol=gerente";
    } else if (qp.get("asesor")) {
      if (modLogin) modLogin.style.display = "none";
      if (btnCli) btnCli.href = "asesor.html?proyecto=" + encodeURIComponent(pid) + "&modo=cliente&asesor=" + encodeURIComponent(qp.get("asesor")) + (qp.get("tel") ? "&tel=" + encodeURIComponent(qp.get("tel")) : "");
    }
  }
  if (esPreview) {
    document.addEventListener("click", function(ev) {
      const btn = ev.target && ev.target.closest("#btn-xl-bloquear, #btn-xl-vender, #btn-registrar-postor");
      if (btn) {
        ev.preventDefault(); ev.stopPropagation();
        alert("👁️ Estás en Vista Previa de Configuración (solo lectura). Para registrar separaciones o ventas reales, abre el enlace desde Gerencia o desde el enlace de un Asesor.");
      }
    }, true);
  }
  document.addEventListener("DOMContentLoaded", aplicarRolExplicitAsesor);
  setTimeout(aplicarRolExplicitAsesor, 500);
  setTimeout(aplicarRolExplicitAsesor, 1500);
})();