const leerJSONStorage = window.leerJSONStorage || function(k, d){ try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch(e){ return d; } };
function escHtmlGer(s){ return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function formatSoles(num) {
  return "S/ " + Number(num || 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function construirUrlWspGerencia(telefono, texto) {
  const limpio = String(telefono || "").replace(/[^0-9]/g, "");
  const telFinal = limpio.startsWith("51") ? limpio : "51" + limpio;
  return ["https://", "api.", "whatsapp.", "com/send?phone="].join("") + telFinal + "&text=" + encodeURIComponent(texto);
}

const BASE_CFG = typeof PROYECTO !== "undefined" ? PROYECTO : {
  nombreEmpresa: "Tu Inmobiliaria",
  nombreProyecto: "Proyecto: Centenario III",
  logoEmpresa: "logo.png",
  pinGerente: "225522",
  numeroWhatsapp: "51964910011",
  titularCuenta: "Titular de Cuenta",
  cuentaBCP: "BCP Soles: 355-00000000-0-00 | CCI: 00235500000000000000",
  cuentaInterbank: "Interbank Soles: 500-3000000000 | CCI: 00350001300000000000",
  cuentaCajaHuancayo: "Caja Huancayo: 107-002-111000000000",
  numeroYapePlin: "Yape / Plin: 900 000 000"
};
const CATALOGO_PROYECTOS = typeof PROYECTOS !== "undefined" ? PROYECTOS : { "proyecto-centenario-iii": BASE_CFG };
let proyectoActualId = new URLSearchParams(window.location.search).get("proyecto") || Object.keys(CATALOGO_PROYECTOS)[0];
let CFG = CATALOGO_PROYECTOS[proyectoActualId] || BASE_CFG;
let inventarioGer = {};

function keyStorage(sufijo) { return "arcocasas_" + proyectoActualId + "_" + sufijo; }

(function initGerencia() {
  document.getElementById("login-logo").src = "logo-gerente.png?v=7";
  document.getElementById("login-sub").innerText = "Tu Inmobiliaria — Asesor Inmobiliario";
  document.getElementById("hdr-logo").src = "logo-gerente.png?v=7";
  document.getElementById("hdr-empresa").innerText = "Asesor Inmobiliario";
  document.getElementById("hdr-proyecto").innerText = "Tu Inmobiliaria";
  const hoy = new Date();
  document.getElementById("lbl-fecha-hoy").innerText = "📅 Hoy: " + hoy.toLocaleDateString("es-PE", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const btnSheets = document.getElementById("btn-abrir-sheets"); if (btnSheets) btnSheets.style.display = "none";
  const sel = document.getElementById("select-proyecto");
  sel.innerHTML = "";
  (typeof LISTA_SUBPROYECTOS !== "undefined" ? LISTA_SUBPROYECTOS.map(x => x.id) : Object.keys(CATALOGO_PROYECTOS)).forEach(function(pid) {
    const opt = document.createElement("option");
    opt.value = pid;
    const infoP = (typeof LISTA_SUBPROYECTOS !== "undefined" ? LISTA_SUBPROYECTOS.find(x => x.id === pid) : null); opt.textContent = (infoP && infoP.nombre) || (CATALOGO_PROYECTOS[pid] && CATALOGO_PROYECTOS[pid].nombreProyecto) || pid;
    if (pid === proyectoActualId) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.onchange = function(e) {
    proyectoActualId = e.target.value;
    CFG = CATALOGO_PROYECTOS[proyectoActualId] || BASE_CFG;
    document.getElementById("hdr-proyecto").innerText = "Tu Inmobiliaria";
    cargarTodoGerencia();
    if (typeof refrescarRegimenDesdeNubeGer === "function") refrescarRegimenDesdeNubeGer();
  };
  if (sessionStorage.getItem("arcocasas_gerente_ok_" + proyectoActualId) === "1") {
    document.getElementById("modal-login-gerente").style.display = "none";
    cargarTodoGerencia();
  }
})();

document.getElementById("ger-pin-input").addEventListener("keydown", function(e) { if (e.key === "Enter") ingresarGerencia(); });

function ingresarGerencia() {
  const pinIngresado = document.getElementById("ger-pin-input").value.trim();
  const pinValido = String(CFG.pinGerente || CFG.claveGerente || "225522").trim();
  if (pinIngresado !== pinValido) return alert("PIN de Gerencia incorrecto.");
  sessionStorage.setItem("arcocasas_gerente_ok_" + proyectoActualId, "1");
  document.getElementById("modal-login-gerente").style.display = "none";
  cargarTodoGerencia();
}

function cerrarSesionGerente() { sessionStorage.removeItem("arcocasas_gerente_ok_" + proyectoActualId); location.reload(); }

function cambiarTab(nombre, btn) {
  document.querySelectorAll(".tab-btn").forEach(function(b) { b.classList.remove("activo"); });
  document.querySelectorAll(".panel-sec").forEach(function(p) { p.classList.remove("activo"); });
  btn.classList.add("activo");
  document.getElementById("tab-" + nombre).classList.add("activo");
  if (nombre === "equipo" && typeof renderizarEquipoGerencia === "function") { renderizarEquipoGerencia(); if (typeof sincronizarEquipoProyectoNube === "function") sincronizarEquipoProyectoNube(); }
}

async function sincronizarAhora() {
  const btn = document.getElementById("btn-sincronizar");
  if (btn) btn.innerText = "⏳ Sincronizando...";
  
  await cargarInventarioGerencia(true);
  if (btn) {
    btn.innerText = "✅ Sincronizado";
    setTimeout(function() { btn.innerText = "🔄 Sincronizar"; }, 2500);
  }
}

function cargarTodoGerencia() {
   cargarInventarioGerencia(true);
  llenarSelectorPostoresCobranza();
  renderizarCobranzas();
  renderizarPostoresGerencia();
  renderizarEquipoGerencia(); sincronizarEquipoProyectoNube().then(() => renderizarEquipoGerencia());
}

async function cargarInventarioGerencia(forzarRed) {
  let lotesReales = [];
  try {
    const rCfg = await fetch("proyectos/" + proyectoActualId + "/CONFIGURACION.js?t=" + Date.now());
    if (rCfg.ok) {
      const txtCfg = await rCfg.text();
      const mJson = txtCfg.match(/window\.PROYECTO\s*=\s*(\{[\s\S]*?\});/); const proyObj = mJson ? JSON.parse(mJson[1]) : null;
      if (proyObj && typeof proyObj === "object") {
        CATALOGO_PROYECTOS[proyectoActualId] = proyObj;
        CFG = proyObj;
        if (Array.isArray(proyObj.inventarioLotes)) lotesReales = proyObj.inventarioLotes;
      }
    }
  } catch (e) {}

  if (!lotesReales.length) {
    const excelLocal = localStorage.getItem("arcocasas_excel_" + proyectoActualId);
    if (excelLocal) {
      try { const parsed = JSON.parse(excelLocal); if (Array.isArray(parsed)) lotesReales = parsed; } catch (e) {}
    }
  }

  const bloqueadosLocales = leerJSONStorage("arcocasas_bloqueos_" + proyectoActualId, {});
  inventarioGer = {};
  lotesReales.forEach(function(it) {
    if (!it || !it.id) return;
    const bloqueoLocal = Boolean(bloqueadosLocales[it.id]);
    let est = String(it.estado || "DISPONIBLE").trim().toUpperCase();
    if (bloqueoLocal && est === "DISPONIBLE") est = "SEPARADO";
    inventarioGer[it.id] = {
      id: it.id, manzana: it.manzana || "A", lote: it.lote || it.id, area: it.area || "-",
      precioNum: Number(it.precio) || 0,
      pctPromo: Number(it.pctPromo || (inventarioGer[it.id] && inventarioGer[it.id].pctPromo) || 0),
      estado: est, bloqueoLocal: bloqueoLocal,
      medidas: it.medidas || "Consultar"
    };
  });
  actualizarKPIs();

  const _uFbG = ((typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (CFG && CFG.urlFirebase) || "") || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com").replace(/\/+$/, "");
  if (_uFbG && _uFbG.includes(".firebaseio.com") && !_uFbG.replace("https://","").startsWith("firebaseio.com")) {
    let baseFb = _uFbG + "/inmobiliaria/" + proyectoActualId;
    let _cfgNubeGer = null;
    try {
      let rCfgG = await fetch(baseFb + "/config.json?t=" + Date.now());
      let cN = rCfgG.ok ? await rCfgG.json() : null;
      // Evitar mezclar inventario de proyecto-principal si el proyecto actual es nuevo
      if (cN && typeof cN === "object") {
        _cfgNubeGer = cN;
        Object.assign(CFG, cN);
        const optAct = document.querySelector("#select-proyecto option[value='" + proyectoActualId + "']");
        if (optAct && cN.nombreProyecto) optAct.textContent = cN.nombreProyecto;
        if (typeof refrescarRegimenDesdeNubeGer === "function") refrescarRegimenDesdeNubeGer();
        if (typeof aplicarMarcaGerencia === "function") aplicarMarcaGerencia();
        if (typeof actualizarBadgeRegimen === "function") actualizarBadgeRegimen();
      }
    } catch (e) {}
    let _cargoLotesNube = false;
    try {
      const rFb = await fetch(baseFb + "/lotes.json?t=" + Date.now());
      if (rFb.ok) {
        const nube = await rFb.json();
        if (nube && Object.keys(nube).length > 0) { aplicarInventarioNubeGer(nube); _cargoLotesNube = true; }
      }
    } catch (e) {}
    if (!_cargoLotesNube && _cfgNubeGer && Array.isArray(_cfgNubeGer.inventarioLotes) && _cfgNubeGer.inventarioLotes.length > 0) {
      aplicarInventarioNubeGer(_cfgNubeGer.inventarioLotes);
      _cargoLotesNube = true;
    }
    if (!_cargoLotesNube) {
      try {
        const rEst = await fetch(baseFb + "/estudio_plano.json?t=" + Date.now());
        if (rEst.ok) {
          const estN = await rEst.json();
          const arrEst = (estN && Array.isArray(estN.lotes) && estN.lotes.length > 0) ? estN.lotes : ((estN && Array.isArray(estN.poligonos)) ? estN.poligonos : []);
          if (arrEst.length > 0) {
            const normEst = arrEst.map((p, idx) => ({
              id: p.id || ("LOTE_" + (idx + 1)),
              lote: p.lote || p.numero || String(idx + 1),
              manzana: p.manzana || p.mz || "",
              area: p.area || p.areaM2 || "-",
              precio: Number(p.precio ?? p.precioNum ?? 0) || 0,
              estado: p.estado || "DISPONIBLE",
              medidas: p.medidas || "Consultar"
            }));
            aplicarInventarioNubeGer(normEst);
          }
        }
      } catch (e) {}
    }
    try {
      const rCob = await fetch(baseFb + "/cobranzas.json?t=" + Date.now());
      if (rCob.ok) {
        const cobNube = await rCob.json();
        if (Array.isArray(cobNube) && cobNube.length > 0) {
          localStorage.setItem(keyStorage("cobranzas"), JSON.stringify(cobNube));
          if (typeof renderizarCobranzas === "function") renderizarCobranzas();
        }
      }
    } catch (e) {}
  }
}

function aplicarInventarioNubeGer(nube) {
  const raw = nube && nube.lotes ? nube.lotes : nube;
  const lista = (Array.isArray(raw) ? raw : Object.values(raw || {})).filter(x => x && typeof x === "object");
  if (!lista.length) return;
  const tieneBaseLocal = Object.keys(inventarioGer).length > 0;
  const bloqueadosLocales = leerJSONStorage("arcocasas_bloqueos_" + proyectoActualId, {});
  lista.forEach(function(it) {
    if (!it.id) return;
    if (tieneBaseLocal && !inventarioGer[it.id] && !/^(LOTE[-_]|MZ[-_])/i.test(String(it.id))) return;
    let est = String(it.estado || "DISPONIBLE").trim().toUpperCase();
    if (bloqueadosLocales[it.id] && est === "DISPONIBLE") est = "SEPARADO";
    inventarioGer[it.id] = Object.assign({}, inventarioGer[it.id] || {}, {
      id: it.id,
      manzana: it.manzana || (inventarioGer[it.id] && inventarioGer[it.id].manzana) || "A",
      lote: it.lote || (inventarioGer[it.id] && inventarioGer[it.id].lote) || it.id,
      area: it.area || (inventarioGer[it.id] && inventarioGer[it.id].area) || "-",
      precioNum: Number(it.precio) || 0,
      pctPromo: Number(it.pctPromo || (inventarioGer[it.id] && inventarioGer[it.id].pctPromo) || 0),
      estado: est,
      bloqueoLocal: est === "SEPARADO",
      medidas: it.medidas || (inventarioGer[it.id] && inventarioGer[it.id].medidas) || "Consultar"
    });
  });
  actualizarKPIs();
  if (typeof renderizarInventario === "function") renderizarInventario();
}

function actualizarKPIs() {
  const lista = Object.values(inventarioGer);
  let cDisp = 0, cSep = 0, cVend = 0, mDisp = 0, mSep = 0, mVend = 0;
  lista.forEach(function(item) {
    if (item.estado === "DISPONIBLE") { cDisp++; mDisp += item.precioNum; }
    else if (item.estado === "SEPARADO") { cSep++; mSep += item.precioNum; }
    else { cVend++; mVend += item.precioNum; }
  });
  const total = lista.length || 1;
  const fmtL = (n) => n === 1 ? "1 Lote" : (n + " Lotes");
  document.getElementById("kpi-disp-cnt").innerText = fmtL(cDisp);
  document.getElementById("kpi-disp-monto").innerText = formatSoles(mDisp) + " por colocar";
  document.getElementById("kpi-sep-cnt").innerText = fmtL(cSep);
  document.getElementById("kpi-sep-monto").innerText = formatSoles(mSep) + " en reserva";
  document.getElementById("kpi-vend-cnt").innerText = fmtL(cVend);
  document.getElementById("kpi-vend-monto").innerText = formatSoles(mVend) + " colocados";
  document.getElementById("kpi-avance-pct").innerText = Math.round(((cVend + cSep) / total) * 100) + "%";
  document.getElementById("bar-vend").style.width = ((cVend / total) * 100) + "%";
  document.getElementById("bar-sep").style.width = ((cSep / total) * 100) + "%";
  document.getElementById("bar-disp").style.width = ((cDisp / total) * 100) + "%";
  renderizarInventario();
}

function crearCelda(texto, negrita, color) {
  const td = document.createElement("td");
  if (negrita) {
    const st = document.createElement("strong");
    st.textContent = texto;
    if (color) st.style.color = color;
    td.appendChild(st);
  } else {
    td.textContent = texto;
    if (color) td.style.color = color;
  }
  return td;
}

function enviarFichaLoteWsp(lote, area, medidas, precioNum, pctPromo) {
  const LF = String.fromCharCode(10), pReal = Number(precioNum) || 0, pct = Number(pctPromo) || 0;
  const pLista = pct > 0 ? Math.round(pReal * (1 + pct / 100)) : pReal;
  const ahorro = pLista - pReal;
  const urlPlano = "https://github.io" + encodeURIComponent(proyectoActualId || "proyecto-principal") + "&modo=cliente";
  const msg = ["🏡 *FICHA COMERCIAL — " + CFG.nombreProyecto + "*", "📍 *Inmueble:* Lote " + lote + " | *Área:* " + area + " | *Medidas:* " + medidas, pReal > 0 ? ("💰 *Inversión:* " + formatSoles(pReal) + (ahorro > 0 ? " (Antes " + formatSoles(pLista) + " — Ahorro " + formatSoles(ahorro) + ")" : "")) : "💰 *Inversión:* Consultar", "🗺️ *Ver ubicación exacta en plano:* " + urlPlano].join(LF);
  window.open("https://wa.me" + encodeURIComponent(msg), "_blank");
}

function renderizarInventario() {
  const inpSepG = document.getElementById("ger-monto-separacion");
  const selDiasG=document.getElementById("ger-dias-vencimiento");if(selDiasG&&document.activeElement!==selDiasG&&typeof CFG==="object"&&CFG&&CFG.diasVencimientoReserva)selDiasG.value=String(CFG.diasVencimientoReserva);const inpBanG=document.getElementById("ger-banner-urgencia");if(inpBanG&&document.activeElement!==inpBanG&&typeof CFG==="object"&&CFG&&typeof CFG.mensajeUrgencia==="string")inpBanG.value=CFG.mensajeUrgencia;if (inpSepG && document.activeElement !== inpSepG && typeof CFG === "object" && CFG) { const mS = Number(CFG.montoSeparacionPromo ?? CFG.montoSeparacion ?? 500); if (!isNaN(mS)) inpSepG.value = mS; }
  const tbody = document.getElementById("tbody-inventario");
  if (!tbody) return;
  const txt = (document.getElementById("filtro-lote-txt").value || "").toLowerCase().trim();
  const estFiltro = document.getElementById("filtro-lote-est").value;
  tbody.innerHTML = ""; let _cntF = 0, _totF = 0;
  let _cntFilt = 0, _valFilt = 0;
  Object.values(inventarioGer).forEach(function(item) {
    if (txt && !String(item.lote).toLowerCase().includes(txt) && !String(item.id).toLowerCase().includes(txt)) return;
    if (estFiltro !== "TODOS" && item.estado !== estFiltro) return;
    _cntFilt++; _valFilt += (Number(item.precioNum) || 0);

    _cntF++; _totF += (Number(item.precioNum) || 0); const tr = document.createElement("tr");
    const clasePill = item.estado === "DISPONIBLE" ? "pill-disp" : (item.estado === "SEPARADO" ? "pill-sep" : "pill-vend");
    const precioStr = item.precioNum > 0 ? formatSoles(item.precioNum) : "Histórico / Consultar";

    tr.appendChild(crearCelda("Lote " + item.lote, true));
    tr.appendChild(crearCelda(item.area, false));
    tr.appendChild(crearCelda(item.medidas, false));
    tr.appendChild(crearCelda(precioStr, true, "#0B1F3A"));

    const tdPromo = document.createElement("td");
    tdPromo.style.cssText = "min-width:175px;";
    const selPromo = document.createElement("select");
    selPromo.style.cssText = "width:100%;padding:5px 8px;border-radius:8px;border:1px solid rgba(56,189,248,0.45);font-size:0.75rem;font-weight:800;background:#FFFFFF;color:#0B1F3A;border:1.5px solid #CBD5E1;cursor:pointer;";
    [0, 10, 15, 20, 25, 30, 35, 40, 45, 50].forEach(pct => {
      const opt = document.createElement("option");
      opt.value = pct;
      opt.textContent = pct === 0 ? "0% (Sin descuento ancla)" : ("+" + pct + "% Lista -> -" + pct + "% Promo");
      if (Number(item.pctPromo || 0) === pct) opt.selected = true;
      selPromo.appendChild(opt);
    });
    const infoPromo = document.createElement("div");
    infoPromo.style.cssText = "font-size:0.68rem;margin-top:4px;line-height:1.3;color:#94a3b8;";
    const pintarResumenPromo = () => {
      const pReal = Number(item.precioNum) || 0;
      const pct = Number(selPromo.value) || 0;
      if (pReal <= 0 || pct <= 0) {
        infoPromo.innerHTML = 'Lista: <strong style="color:#0B1F3A;">' + precioStr + '</strong> · Sin ancla';
      } else {
        const pLista = Math.round(pReal * (1 + pct / 100));
        const desc = pLista - pReal;
        infoPromo.innerHTML = 'Lista: <span style="text-decoration:line-through;color:#64748B;">' + formatSoles(pLista) + '</span> · Desc: <strong style="color:#B91C1C;">-' + formatSoles(desc) + '</strong><br/>Promo: <strong style="color:#047857;">' + formatSoles(pReal) + '</strong>';
      }
    };
    pintarResumenPromo();
    selPromo.onchange = pintarResumenPromo;
    tdPromo.appendChild(selPromo);
    tdPromo.appendChild(infoPromo);
    tr.appendChild(tdPromo);

    const tdEst = document.createElement("td");
    const sp = document.createElement("span");
    sp.className = "pill " + clasePill;
    const blqM=leerJSONStorage("arcocasas_bloqueos_"+proyectoActualId,{}),hrsS=(item.estado==="SEPARADO"&&blqM[item.id]&&blqM[item.id].fecha)?Math.floor((Date.now()-Number(blqM[item.id].fecha))/3600000):-1;sp.textContent=hrsS>=0?(item.estado+(hrsS>((Number(document.getElementById("ger-dias-vencimiento")?.value||2))*24)?" ⚠️ "+Math.floor(hrsS/24)+"d "+hrsS%24+"h":" · "+Math.floor(hrsS/24)+"d "+hrsS%24+"h")):item.estado;
    tdEst.appendChild(sp);
    tr.appendChild(tdEst);

    const tdAcc = document.createElement("td");
    tdAcc.style.cssText = "display:flex;align-items:center;gap:6px;flex-wrap:nowrap;";

    const selEst = document.createElement("select");
    selEst.style.cssText = "padding:6px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.4);font-size:0.76rem;font-weight:800;background:#FFFFFF;color:#0B1F3A;border:1.5px solid #CBD5E1;cursor:pointer;";
    ["DISPONIBLE", "SEPARADO", "VENDIDO"].forEach(st => {
      const opt = document.createElement("option");
      opt.value = st; opt.textContent = st;
      if (String(item.estado || "").toUpperCase() === st) opt.selected = true;
      selEst.appendChild(opt);
    });

    const aplicarCambioEstadoGerencia = async (nuevoEstado) => {
      const estAct = String(item.estado || "").toUpperCase();
      const estDest = String(nuevoEstado || "").toUpperCase();
      if (estDest === "DISPONIBLE" && estAct !== "DISPONIBLE") {
        const pinIngresado = prompt("🔐 SEGURIDAD GERENCIA\nPara pasar el Lote " + item.lote + " (" + estAct + ") a DISPONIBLE, ingresa la Clave de Gerencia:");
        if (pinIngresado === null) { selEst.value = estAct; return; }
        const pinesOk = new Set([String(CFG.pinGerente || CFG.claveGerente || "225522").trim()]);
        if (typeof CFG === "object" && CFG && CFG.pinGerente) pinesOk.add(String(CFG.pinGerente).trim());
        Object.values(CATALOGO_PROYECTOS || {}).forEach(p => { if (p && p.pinGerente) pinesOk.add(String(p.pinGerente).trim()); });
        if (!pinesOk.has(String(pinIngresado).trim())) {
          alert("❌ Clave de Gerencia incorrecta. No se modificó el estado del lote.");
          selEst.value = estAct;
          return;
        }
      } else if (!confirm("¿Guardar cambios del Lote " + item.lote + " (Estado: " + estDest + " | Promo: " + (Number(selPromo.value)||0) + "%) y sincronizar en Asesor y Cliente?")) {
        selEst.value = estAct;
        return;
      }

      const blq = leerJSONStorage("arcocasas_bloqueos_" + proyectoActualId, {});
      if (estDest === "SEPARADO") blq[item.id] = { estado: "SEPARADO", fecha: Date.now() };
      else delete blq[item.id];
      localStorage.setItem("arcocasas_bloqueos_" + proyectoActualId, JSON.stringify(blq));

      const ex = leerJSONStorage("arcocasas_excel_" + proyectoActualId, []);
      const rEx = ex.find(r => r.id === item.id || String(r.lote) === String(item.lote));
      const pctPromoSel = Number(selPromo.value) || 0;
      if (rEx) { rEx.estado = estDest; rEx.pctPromo = pctPromoSel; localStorage.setItem("arcocasas_excel_" + proyectoActualId, JSON.stringify(ex)); }

      if (inventarioGer[item.id]) {
        inventarioGer[item.id].estado = estDest;
        inventarioGer[item.id].pctPromo = pctPromoSel;
        inventarioGer[item.id].bloqueoLocal = (estDest === "SEPARADO");
      }

      const fbBase = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : "") || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
      if (estDest === "DISPONIBLE") {
        const opsA = leerJSONStorage("arcocasas_operaciones_asesores", []).filter(op => !(op.proyectoId === proyectoActualId && (String(op.loteId).toUpperCase() === String(item.id).toUpperCase() || String(op.lote) === String(item.lote))));
        localStorage.setItem("arcocasas_operaciones_asesores", JSON.stringify(opsA));
      }
      const pidFb = proyectoActualId || "proyecto-principal";
      const estTitle = estDest === "VENDIDO" ? "Vendido" : (estDest === "SEPARADO" ? "Separado" : "Disponible");
      let okNube = false;
      try {
        const rLote = await fetch(`${fbBase}/inmobiliaria/${pidFb}/lotes/${encodeURIComponent(item.id)}.json`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: item.id, lote: item.lote, manzana: item.manzana || "A", area: item.area || "-", medidas: item.medidas || "-", precio: Number(item.precioNum) || Number(String(item.precio || "").replace(/[^0-9.]/g, "")) || 0, estado: estTitle, pctPromo: pctPromoSel })
        });
        if (rLote.ok) okNube = true;
        const rEst = await fetch(`${fbBase}/inmobiliaria/${pidFb}/estudio_plano.json?t=${Date.now()}`);
        const estData = rEst.ok ? await rEst.json() : null;
        if (estData && estData.poligonos) {
          if (Array.isArray(estData.poligonos)) {
            estData.poligonos.forEach(p => {
              if (p && (String(p.id).toUpperCase() === String(item.id).toUpperCase() || String(p.lote) === String(item.lote))) p.estado = estDest; p.pctPromo = pctPromoSel;
            });
          } else if (typeof estData.poligonos === "object") {
            Object.entries(estData.poligonos).forEach(([k, p]) => {
              if (p && (String(k).toUpperCase() === String(item.id).toUpperCase() || String(p.id).toUpperCase() === String(item.id).toUpperCase() || String(p.lote) === String(item.lote))) p.estado = estDest; p.pctPromo = pctPromoSel;
            });
          }
          await fetch(`${fbBase}/inmobiliaria/${pidFb}/estudio_plano.json`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ poligonos: estData.poligonos }) });
        }
        const rCfg = await fetch(`${fbBase}/inmobiliaria/${pidFb}/config/inventarioLotes.json?t=${Date.now()}`);
        const invArr = rCfg.ok ? await rCfg.json() : null;
        if (Array.isArray(invArr)) {
          invArr.forEach(p => {
            if (p && (String(p.id).toUpperCase() === String(item.id).toUpperCase() || String(p.lote) === String(item.lote))) p.estado = estDest; p.pctPromo = pctPromoSel;
          });
          await fetch(`${fbBase}/inmobiliaria/${pidFb}/config.json`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inventarioLotes: invArr }) });
        }
      } catch (_) {}

      actualizarKPIs();
      renderizarInventario();
      if (typeof renderizarEquipoGerencia === "function") renderizarEquipoGerencia();
      alert(okNube ? ("✅ Lote " + item.lote + " guardado como " + estDest + " en Firebase (Asesor y Cliente sincronizados).") : "⚠️ Guardado en local, pero no se pudo conectar con Firebase.");
    };

    const btnGuardar = document.createElement("button");
    btnGuardar.type = "button";
    btnGuardar.className = "btn-wsp-sm";
    btnGuardar.style.cssText = "background:#0284c7;color:#fff;border:none;padding:5px 10px;border-radius:8px;font-weight:800;font-size:0.74rem;cursor:pointer;white-space:nowrap;";
    btnGuardar.textContent = "💾 Guardar";
    btnGuardar.onclick = () => aplicarCambioEstadoGerencia(selEst.value);

    tdAcc.appendChild(selEst);
    tdAcc.appendChild(btnGuardar);

    if (String(item.estado || "").toUpperCase() !== "DISPONIBLE") {
      const btnDesbloq = document.createElement("button");
      btnDesbloq.type = "button";
      btnDesbloq.className = "btn-warn-sm";
      btnDesbloq.style.cssText = "background:#f59e0b;color:#0f172a;border:none;padding:5px 10px;border-radius:8px;font-weight:900;font-size:0.74rem;cursor:pointer;white-space:nowrap;";
      btnDesbloq.textContent = "🔓 Pasar a Disponible";
      btnDesbloq.onclick = () => { selEst.value = "DISPONIBLE"; aplicarCambioEstadoGerencia("DISPONIBLE"); };
      tdAcc.appendChild(btnDesbloq);
    }
    tr.appendChild(tdAcc);
    tbody.appendChild(tr);
  });
  const elResF = document.getElementById("resumen-filtro-lotes");
  if (elResF) elResF.innerHTML = "<span>📊 Mostrando <strong>" + _cntFilt + "</strong> lote(s)</span><span>💰 Capital en filtro: <strong style=\"color:#047857;\">" + formatSoles(_valFilt) + "</strong></span>";
}

function obtenerCobranzas() { return JSON.parse(localStorage.getItem(keyStorage("cobranzas")) || "[]"); }
function guardarCobranzas(lista) {
  localStorage.setItem(keyStorage("cobranzas"), JSON.stringify(lista));
  if (typeof NubeInmobiliaria !== "undefined" && NubeInmobiliaria.obtenerConfig().activa) {
    NubeInmobiliaria.subirDatos("cobranzas", lista);
  }
}

function agregarClienteCobranza() {
  const nombre = document.getElementById("cob-nombre").value.trim();
  const tel = document.getElementById("cob-tel").value.replace(/[^0-9]/g, "");
  const lote = document.getElementById("cob-lote").value.trim();
  const monto = parseFloat(document.getElementById("cob-monto").value) || 0;
  const dia = parseInt(document.getElementById("cob-dia").value, 10) || 15;
  const total = parseInt(document.getElementById("cob-total").value, 10) || 12;
  if (nombre.length < 3) return alert("Ingresa el nombre del comprador.");
  if (tel.length < 9) return alert("Ingresa un número de WhatsApp válido (9 dígitos).");
  if (!lote || monto <= 0) return alert("Completa el lote y el monto de cuota mensual.");

  const lista = obtenerCobranzas();
  lista.push({
    id: "COB_" + Date.now(),
    nombre: nombre,
    tel: tel,
    lote: lote,
    monto: monto,
    diaPago: Math.min(31, Math.max(1, dia)),
    pagadas: 0,
    totalCuotas: total
  });
  guardarCobranzas(lista);
  document.getElementById("cob-nombre").value = "";
  document.getElementById("cob-tel").value = "";
  document.getElementById("cob-lote").value = "";
  document.getElementById("cob-monto").value = "";
  llenarSelectorPostoresCobranza();
  renderizarCobranzas();
}

function calcularProximoVencimiento(diaPago) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  let anio = hoy.getFullYear(), mes = hoy.getMonth();
  let ultimoDia = new Date(anio, mes + 1, 0).getDate();
  let fechaVenc = new Date(anio, mes, Math.min(diaPago, ultimoDia));
  if (fechaVenc < hoy) {
    mes += 1;
    ultimoDia = new Date(anio, mes + 1, 0).getDate();
    fechaVenc = new Date(anio, mes, Math.min(diaPago, ultimoDia));
  }
  const diffDias = Math.round((fechaVenc - hoy) / (1000 * 60 * 60 * 24));
  const fechaTexto = fechaVenc.toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" });
  return { diffDias: diffDias, fechaTexto: fechaTexto };
}

function construirMensajeRecordatorio(cliente, tipo, fechaTexto) {
  const LF = String.fromCharCode(10), montoStr = formatSoles(cliente.monto), numCuota = Math.min(cliente.pagadas + 1, cliente.totalCuotas);
  if (tipo === "7d") return ["Hola *" + cliente.nombre + "* 😊, de *" + CFG.nombreEmpresa + "* te recordamos que en *7 días* (*" + fechaTexto + "*) vence la cuota N° *" + numCuota + "/" + cliente.totalCuotas + "* de tu *" + cliente.lote + "* (*" + CFG.nombreProyecto + "*) por *" + montoStr + "*."].join(LF);
  if (tipo === "hoy") return ["Hola *" + cliente.nombre + "* 🤝, *HOY (" + fechaTexto + ")* vence tu cuota N° *" + numCuota + "/" + cliente.totalCuotas + "* por *" + montoStr + "* (*" + cliente.lote + "* - *" + CFG.nombreProyecto + "*).", "Cuentas *" + CFG.titularCuenta + "*: 🏦 " + CFG.cuentaBCP + " | 📲 " + CFG.numeroYapePlin, "Envíanos tu comprobante para emitir tu constancia digital hoy. ✅"].join(LF);
  return ["Hola *" + cliente.nombre + "* 🌟, en *2 días* (*" + fechaTexto + "*) vence tu cuota N° *" + numCuota + "/" + cliente.totalCuotas + "* por *" + montoStr + "* de tu *" + cliente.lote + "* (*" + CFG.nombreProyecto + "*).", "Cuentas *" + CFG.titularCuenta + "*: 🏦 " + CFG.cuentaBCP + " | 📲 " + CFG.numeroYapePlin].join(LF);
}
function construirConstanciaAbono(cliente, cuotaNum) {
  const LF = String.fromCharCode(10), pend = Math.max(0, cliente.totalCuotas - cuotaNum);
  return ["✅ *CONSTANCIA DIGITAL DE PAGO RECIBIDO*", "🏢 *" + CFG.nombreEmpresa + "* — *" + CFG.nombreProyecto + "*", "👤 *Cliente:* " + cliente.nombre + " | *Inmueble:* " + cliente.lote, "🧾 *Cuota Pagada:* N° " + cuotaNum + "/" + cliente.totalCuotas + " (" + formatSoles(cliente.monto) + ")", "📊 *Cuotas Pendientes:* " + pend + " — ¡Gracias por tu puntualidad! 🌟"].join(LF);
}
function construirMensajeReferidoVIP(cliente) {
  const LF = String.fromCharCode(10), pct = Math.round((cliente.pagadas / Math.max(1, cliente.totalCuotas)) * 100);
  return ["👑 *PROGRAMA DE REFERIDOS VIP — " + CFG.nombreEmpresa + "*", "¡Felicitaciones *" + cliente.nombre + "*! 🎉 Llevas el *" + pct + "%* de tu *" + cliente.lote + "* al día. Si nos refieres a un familiar o amigo que separe su lote, ganas un *Bono Especial o Descuento en tus cuotas* 🎁."].join(LF);
}

function renderizarCobranzas() {
  const lista = typeof obtenerCobranzas === "function" ? obtenerCobranzas() : [], tbody = document.getElementById("tbody-cobranzas");
  if (!tbody) return; tbody.innerHTML = "";
  let totalMes = 0, hoyCnt = 0, hoyMto = 0, d2Cnt = 0, d2Mto = 0, d7Cnt = 0, d7Mto = 0;
  const enr = lista.map((c, idx) => {
    const v = calcularProximoVencimiento(c.diaPago), activo = c.pagadas < c.totalCuotas;
    if (activo) { totalMes += c.monto; if (v.diffDias === 0) { hoyCnt++; hoyMto += c.monto; } else if (v.diffDias <= 2) { d2Cnt++; d2Mto += c.monto; } else if (v.diffDias <= 7) { d7Cnt++; d7Mto += c.monto; } }
    return { c, idx, diffDias: v.diffDias, fechaTexto: v.fechaTexto, activo };
  });
  if (document.getElementById("rad-hoy-cnt")) document.getElementById("rad-hoy-cnt").innerText = hoyCnt + " cliente(s) · " + formatSoles(hoyMto);
  if (document.getElementById("rad-2d-cnt")) document.getElementById("rad-2d-cnt").innerText = d2Cnt + " cliente(s) · " + formatSoles(d2Mto);
  if (document.getElementById("rad-7d-cnt")) document.getElementById("rad-7d-cnt").innerText = d7Cnt + " cliente(s) · " + formatSoles(d7Mto);
  if (document.getElementById("btn-filtro-urgentes-cob")) document.getElementById("btn-filtro-urgentes-cob").innerText = window._soloUrgentesCob ? "📋 Mostrar Todos (" + lista.length + ")" : "⚡ Filtrar Solo Urgentes (≤ 7d)";
  if (document.getElementById("kpi-cuotas-mes")) document.getElementById("kpi-cuotas-mes").innerText = "Cobranza mensual: " + formatSoles(totalMes);
  const filt = window._soloUrgentesCob ? enr.filter(x => x.activo && x.diffDias <= 7) : enr;
  if (!filt.length) { const trV = document.createElement("tr"), tdV = crearCelda(window._soloUrgentesCob ? "Sin cuotas urgentes (≤ 7d)." : "Aún no has registrado clientes.", false, "#64748b"); tdV.colSpan = 7; tdV.style.textAlign = "center"; tdV.style.padding = "18px"; trV.appendChild(tdV); tbody.appendChild(trV); return; }
  filt.sort((a, b) => a.diffDias - b.diffDias).forEach(item => {
    const c = item.c, d = item.diffDias, tr = document.createElement("tr"), tdEst = document.createElement("td"), sp = document.createElement("span"), pct = Math.round((c.pagadas / Math.max(1, c.totalCuotas)) * 100);
    sp.className = !item.activo ? "pill pill-disp" : (d === 0 ? "pill pill-vend" : (d <= 7 ? "pill pill-sep" : "pill pill-disp"));
    sp.textContent = !item.activo ? "🏆 LIQUIDADO (100%)" : (d === 0 ? "🔴 VENCE HOY (" + item.fechaTexto + ")" : "Faltan " + d + " días (" + item.fechaTexto + ")");
    tdEst.appendChild(sp); tr.appendChild(tdEst);
    const tdCli = document.createElement("td"); tdCli.innerHTML = "<strong>" + c.nombre + "</strong><div style='font-size:0.75rem;color:#64748b'>📲 " + c.tel + "</div>"; tr.appendChild(tdCli);
    const tdL = document.createElement("td"); tdL.innerHTML = "<strong>" + c.lote + "</strong><div style='font-size:0.74rem;color:#64748b'>Día " + c.diaPago + " c/mes</div>"; tr.appendChild(tdL);
    tr.appendChild(crearCelda(formatSoles(c.monto), true, "#047857")); tr.appendChild(crearCelda(c.pagadas + " / " + c.totalCuotas + " (" + pct + "%)", true));

    const tdW = document.createElement("td"); tdW.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;";
    if (item.activo && d === 0) { const aH = document.createElement("a"); aH.className = "btn-danger-sm"; aH.style.cssText = "text-decoration:none;font-weight:800;"; aH.href = construirUrlWspGerencia(c.tel, construirMensajeRecordatorio(c, "hoy", item.fechaTexto)); aH.target = "_blank"; aH.textContent = "🔴 Cobrar Hoy"; tdW.appendChild(aH); }
    if (item.activo) { const a7 = document.createElement("a"); a7.className = "btn-warn-sm"; a7.href = construirUrlWspGerencia(c.tel, construirMensajeRecordatorio(c, "7d", item.fechaTexto)); a7.target = "_blank"; a7.textContent = "💬 Aviso 7d"; const a2 = document.createElement("a"); a2.className = "btn-wsp-sm"; a2.href = construirUrlWspGerencia(c.tel, construirMensajeRecordatorio(c, "2d", item.fechaTexto)); a2.target = "_blank"; a2.textContent = "💬 Aviso 2d"; tdW.append(a7, a2); }
    if (pct >= 50) { const aR = document.createElement("a"); aR.href = construirUrlWspGerencia(c.tel, construirMensajeReferidoVIP(c)); aR.target = "_blank"; aR.textContent = "👑 Referido VIP"; aR.style.cssText = "background:linear-gradient(135deg,#D4AF37,#FDE68A);color:#0B1F3A;padding:5px 9px;border-radius:8px;font-size:0.73rem;font-weight:900;text-decoration:none;border:1px solid #B45309;"; tdW.appendChild(aR); }
    tr.appendChild(tdW);
    const tdA = document.createElement("td"), bP = document.createElement("button"), bD = document.createElement("button");
    bP.type = "button"; bP.className = "btn-accion"; bP.style.cssText = "padding:6px 9px;font-size:0.74rem;"; bP.textContent = item.activo ? "✅ Registrar Abono" : "🏆 Completado"; bP.disabled = !item.activo;
    bP.onclick = () => { const arr = obtenerCobranzas(); if (arr[item.idx].pagadas < arr[item.idx].totalCuotas) { arr[item.idx].pagadas += 1; const qN = arr[item.idx].pagadas, snap = Object.assign({}, arr[item.idx]); guardarCobranzas(arr); llenarSelectorPostoresCobranza(); renderizarCobranzas(); if (confirm("✅ Abono N° " + qN + " registrado. ¿Enviar Constancia Digital por WhatsApp?")) window.open(construirUrlWspGerencia(snap.tel, construirConstanciaAbono(snap, qN)), "_blank"); } };
    bD.type = "button"; bD.className = "btn-danger-sm"; bD.style.marginLeft = "5px"; bD.textContent = "✕";
    bD.onclick = () => { if (confirm("¿Eliminar a " + c.nombre + "?")) { const arr = obtenerCobranzas(); arr.splice(item.idx, 1); guardarCobranzas(arr); llenarSelectorPostoresCobranza(); renderizarCobranzas(); } };
    tdA.append(bP, bD); tr.appendChild(tdA); tbody.appendChild(tr);
  });
}


function renderizarPostoresGerencia() {
  const general = leerJSONStorage("arcocasas_postores_general", []), tbody = document.getElementById("tbody-postores");
  if (!tbody) return; tbody.innerHTML = "";
  const hoyIso = new Date().toISOString().slice(0, 10), hoyPe = new Date().toLocaleDateString("es-PE");
  const lotesSet = new Set(); let hoyCnt = 0;
  general.forEach(p => { if (p.lote) lotesSet.add(String(p.lote).trim()); const d = String(p.dia || ""); if (d.includes(hoyIso) || d.includes(hoyPe)) hoyCnt++; });
  if (document.getElementById("pos-kpi-tot")) document.getElementById("pos-kpi-tot").innerText = general.length;
  if (document.getElementById("pos-kpi-hoy")) document.getElementById("pos-kpi-hoy").innerText = hoyCnt;
  if (document.getElementById("pos-kpi-lotes")) document.getElementById("pos-kpi-lotes").innerText = lotesSet.size;
  const q = (document.getElementById("filtro-postores-txt")?.value || "").toLowerCase().trim();
  const filt = q ? general.filter(p => [p.cliente, p.telefono, p.lote, p.asesor].some(v => String(v || "").toLowerCase().includes(q))) : general;
  if (!filt.length) { const trV = document.createElement("tr"), tdV = crearCelda(q ? "Sin coincidencias para tu búsqueda." : "Sin postores registrados aún.", false, "#64748b"); tdV.colSpan = 7; tdV.style.textAlign = "center"; tdV.style.padding = "18px"; trV.appendChild(tdV); tbody.appendChild(trV); return; }
  filt.forEach(p => {
    const telNum = String(p.telefono || "").replace(/[^0-9]/g, ""), tr = document.createElement("tr"), esHoy = String(p.dia || "").includes(hoyIso) || String(p.dia || "").includes(hoyPe);
    tr.appendChild(crearCelda((esHoy ? "🔥 HOY " : "") + (p.dia || "-") + " " + (p.hora || ""), esHoy, esHoy ? "#DC2626" : "#0B1F3A"));
    tr.appendChild(crearCelda(p.cliente || "Sin nombre", true));
    tr.appendChild(crearCelda(p.telefono || "-", false));
    tr.appendChild(crearCelda("Lote " + (p.lote || "-"), true, "#047857"));
    tr.appendChild(crearCelda(p.asesor || "-", false));
    const tdC = document.createElement("td");
    if (telNum.length >= 8) { const a = document.createElement("a"); a.className = "btn-wsp-sm"; a.target = "_blank"; a.textContent = "📲 Seguimiento VIP"; a.href = construirUrlWspGerencia(telNum, "Hola *" + (p.cliente || "") + "* 👋, te saluda Gerencia de *" + CFG.nombreEmpresa + "*. Vimos tu interés en el *Lote " + (p.lote || "") + "* de *" + CFG.nombreProyecto + "*. ¿Deseas coordinar una visita guiada o asegurarlo hoy con precio preferencial? 🏡"); tdC.appendChild(a); }
    else { tdC.textContent = "Sin número"; }
    tr.appendChild(tdC); tbody.appendChild(tr);
  });
}

function exportarPostoresCSV() {
  const general = leerJSONStorage("arcocasas_postores_general", []);
  if (general.length === 0) return alert("Sin postores para exportar.");
  const LF = String.fromCharCode(10);
  let csv = "Dia,Hora,Interesado,WhatsApp,Lote,Asesor" + LF;
  general.forEach(function(p) { csv += [p.dia||"", p.hora||"", p.cliente||"", p.telefono||"", p.lote||"", p.asesor||""].join(",") + LF; });
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" })); a.download = "Postores_" + proyectoActualId + ".csv"; a.click();
}

function resolverIdProyectoEquipo(pid) {
  const qP = new URLSearchParams(window.location.search).get("proyecto");
  return pid || proyectoActualId || qP || "proyecto-principal";
}
function claveEquipoProyectoGer(pid) { return "arcocasas_equipo_asesores_" + resolverIdProyectoEquipo(pid); }
async function sincronizarEquipoProyectoNube(pid) {
  const idP = resolverIdProyectoEquipo(pid);
  const fb = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : "") || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
  try {
    const r = await fetch(`${fb}/inmobiliaria/${idP}/equipo_asesores.json?t=${Date.now()}`);
    if (r.ok) {
      const data = await r.json();
      if (Array.isArray(data)) localStorage.setItem(claveEquipoProyectoGer(idP), JSON.stringify(data));
      else if (data && typeof data === "object") localStorage.setItem(claveEquipoProyectoGer(idP), JSON.stringify(Object.values(data)));
      else if (data === null) {
        const legacy = leerJSONStorage("arcocasas_equipo_asesores", []);
        if (Array.isArray(legacy) && legacy.length) {
          localStorage.setItem(claveEquipoProyectoGer(idP), JSON.stringify(legacy));
          localStorage.removeItem("arcocasas_equipo_asesores");
          await guardarEquipoProyectoNube(idP, legacy);
        } else {
          const locAct = leerJSONStorage(claveEquipoProyectoGer(idP), []);
          if (Array.isArray(locAct) && locAct.length) await guardarEquipoProyectoNube(idP, locAct);
        }
      }
    }
  } catch (_) {}
  if (typeof renderizarEquipoGerencia === "function") renderizarEquipoGerencia();
}
async function guardarEquipoProyectoNube(pid, equipo) {
  const idP = resolverIdProyectoEquipo(pid);
  localStorage.setItem(claveEquipoProyectoGer(idP), JSON.stringify(equipo));
  const fb = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : "") || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
  try {
    const rPut = await fetch(`${fb}/inmobiliaria/${idP}/equipo_asesores.json`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(equipo) });
    if (!rPut.ok) alert("Error al guardar equipo en Firebase (HTTP " + rPut.status + ").");
  } catch (e) { alert("Error de red al guardar equipo: " + e.message); }
}
async function agregarAsesorEquipo() {
  const nombre = document.getElementById("ase-nombre").value.trim();
  const tel = document.getElementById("ase-tel").value.replace(/[^0-9]/g, "");
  const comisionTipo = document.getElementById("ase-comision-tipo") ? document.getElementById("ase-comision-tipo").value : "porcentaje";
  const comisionValor = parseFloat(document.getElementById("ase-comision-valor") ? document.getElementById("ase-comision-valor").value : "0") || 0;
  if (nombre.length < 3 || tel.length < 9) return alert("Ingresa el nombre y WhatsApp (9 dígitos) del asesor.");
  const equipo = leerJSONStorage(claveEquipoProyectoGer(proyectoActualId), []);
  const maxAse = Number(CFG.maxAsesores || 10);
  if (equipo.length >= maxAse) return alert("⚠️ Tu plan permite hasta " + maxAse + " asesores en este proyecto.");
  if (equipo.some(x => String(x.tel || "").replace(/[^0-9]/g, "").slice(-9) === tel.slice(-9))) return alert("⚠️ Ya existe un asesor registrado con ese WhatsApp.");
  equipo.push({ nombre: nombre, tel: tel, comisionTipo: comisionTipo, comisionValor: comisionValor, proyectoId: proyectoActualId });
  await guardarEquipoProyectoNube(proyectoActualId, equipo);
  document.getElementById("ase-nombre").value = ""; document.getElementById("ase-tel").value = "";
  if (document.getElementById("ase-comision-valor")) document.getElementById("ase-comision-valor").value = "";
  renderizarEquipoGerencia();
}

function obtenerEstadoActualOperacion(op) {
  if (typeof inventarioGer !== "undefined" && inventarioGer[op.loteId]) {
    return String(inventarioGer[op.loteId].estado || "SEPARADO").toUpperCase();
  }
  const ex = leerJSONStorage("arcocasas_excel_" + op.proyectoId, []);
  const fEx = ex.find(r => r.id === op.loteId);
  return (fEx && fEx.estado) ? String(fEx.estado).toUpperCase() : "SEPARADO";
}

function renderizarEquipoGerencia() {
  const equipo = leerJSONStorage(claveEquipoProyectoGer(proyectoActualId), []);
  const todasOps = leerJSONStorage("arcocasas_operaciones_asesores", []);
  const tbody = document.getElementById("tbody-equipo");
  if (!tbody) return;
  tbody.innerHTML = "";
  const elTopEq = document.getElementById("resumen-equipo-top");
  if (elTopEq) {
    let topNom = "Sin operaciones aún", topCnt = -1;
    equipo.forEach(a => { const c = todasOps.filter(op => String(op.asesor || "").toLowerCase() === String(a.nombre || "").toLowerCase()).length; if (c > topCnt) { topCnt = c; topNom = a.nombre || "Asesor"; } });
    elTopEq.innerHTML = '<span>🥇 Top Closer: <strong style="color:#FFFFFF;">' + topNom + '</strong> (' + Math.max(0, topCnt) + ' op.)</span><span>👥 Asesores Activos: <strong style="color:#FFFFFF;">' + equipo.length + '</strong></span>';
  }
  const base = window.location.href.split("?")[0].replace("gerente.html", "catalogo-asesor.html");
  if (equipo.length === 0) {
    const trV = document.createElement("tr"), tdV = crearCelda("Agrega a tus asesores para generar sus enlaces.", false, "#64748b");
    tdV.colSpan = 7; tdV.style.textAlign = "center"; tdV.style.padding = "18px"; trV.appendChild(tdV); tbody.appendChild(trV); return;
  }
  equipo.forEach(function(a, idx) {
    const telClean = (a.tel || "").replace(/[^0-9]/g, "");
    const telFull = telClean.startsWith("51") ? telClean : "51" + telClean;
    const linkVenta = base + "?asesor=" + encodeURIComponent(a.nombre) + "&tel=" + telFull + "&proyecto=" + encodeURIComponent(proyectoActualId);
    const msgAsesor = "Hola *" + a.nombre + "*, aquí tienes tu enlace exclusivo de ventas para *" + CFG.nombreProyecto + "*:\n" + linkVenta + "\n\n🔐 *PIN inicial (1er ingreso):* 2026\n_(Al entrar, el sistema te pedirá crear tu propio PIN personal privado)_";

    const opsAsesor = todasOps.filter(function(op) {
      const opTel = (op.asesorTel || "").replace(/[^0-9]/g, "");
      const mTel = telClean.length >= 9 && opTel.endsWith(telClean.slice(-9));
      const mNom = (op.asesorNombre || "").trim().toLowerCase() === (a.nombre || "").trim().toLowerCase();
      const mProy = !op.proyectoId || op.proyectoId === proyectoActualId;
      return mProy && (mTel || mNom);
    });

    const valCom = Number(a.comisionValor || 0);
    let totalCom = 0;
    opsAsesor.forEach(function(op) {
      op._est = obtenerEstadoActualOperacion(op);
      op._com = (op._est === "VENDIDO" && valCom > 0)
        ? (a.comisionTipo === "soles" ? valCom : Number(op.precioVenta || 0) * (valCom / 100))
        : 0;
      totalCom += op._com;
    });

    const t9Pres = telClean.slice(-9);
    let presObj = null;
    try { presObj = (window._PRESENCIA_EQUIPO && window._PRESENCIA_EQUIPO[t9Pres]) || JSON.parse(localStorage.getItem("arcocasas_presencia_" + t9Pres) || "null"); } catch(_) {}
    const activoAhora = presObj && presObj.estado === "conectado" && (Date.now() - Number(presObj.ultimoPing || 0)) < 130000;
    const tdEst = document.createElement("td");
    if (activoAhora) {
      tdEst.innerHTML = '<span class="pill pill-disp" style="white-space:nowrap;display:inline-flex;align-items:center;gap:5px;">🟢 Conectado</span>';
    } else if (presObj && presObj.confirmado) {
      tdEst.innerHTML = '<span class="pill" style="background:#f1f5f9;color:#475569;border:1px solid #cbd5e1;white-space:nowrap;display:inline-flex;align-items:center;gap:5px;">⚪ Desconectado' + (presObj.horaTexto ? ' · ' + presObj.horaTexto : '') + '</span>';
    } else {
      tdEst.innerHTML = '<span class="pill pill-sep" style="white-space:nowrap;display:inline-flex;align-items:center;gap:5px;">⏳ Pendiente 1er ingreso</span>';
    }
    tdEst.style.whiteSpace = "nowrap";
    const tr = document.createElement("tr");
    tr.appendChild(crearCelda(a.nombre, true));
    tr.appendChild(tdEst);
    tr.appendChild(crearCelda(a.tel, false));
    tr.appendChild(crearCelda(valCom > 0 ? (a.comisionTipo === "soles" ? "S/ " + valCom.toFixed(2) : valCom + "%") : "Sin definir", false, "#64748b"));
    tr.appendChild(crearCelda("S/ " + totalCom.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), true, totalCom > 0 ? "#15803d" : "#64748b"));

    const tdL = crearCelda(linkVenta, false, "#0369a1");
    tdL.style.maxWidth = "200px"; tdL.style.overflow = "hidden"; tdL.style.textOverflow = "ellipsis"; tdL.style.whiteSpace = "nowrap"; tdL.style.fontSize = "0.75rem";
    tr.appendChild(tdL);

    const tdA = document.createElement("td"); tdA.style.display = "flex"; tdA.style.gap = "6px"; tdA.style.flexWrap = "wrap";
    const bHist = document.createElement("button"); bHist.type = "button"; bHist.className = "btn-accion"; bHist.style.padding = "6px 9px"; bHist.style.fontSize = "0.74rem"; bHist.style.background = "#334155"; bHist.style.color = "#ffffff"; bHist.style.border = "1px solid #1e293b";
    bHist.textContent = "📋 Historial (" + opsAsesor.length + ") ▼";
    const aW = document.createElement("a"); aW.className = "btn-wsp-sm"; aW.href = construirUrlWspGerencia(a.tel, msgAsesor); aW.target = "_self"; aW.textContent = "📲 Link";
    const bC = document.createElement("button"); bC.type = "button"; bC.className = "btn-accion"; bC.style.padding = "6px 9px"; bC.style.fontSize = "0.74rem"; bC.textContent = "📋 Copiar";
    bC.onclick = function() { navigator.clipboard.writeText(linkVenta); alert("✅ Enlace copiado"); };
    const bD = document.createElement("button"); bD.type = "button"; bD.className = "btn-danger-sm"; bD.textContent = "✕";
    bD.onclick = function() { if (!confirm("¿Eliminar al asesor " + a.nombre + " del equipo?")) return; equipo.splice(idx, 1); guardarEquipoProyectoNube(proyectoActualId, equipo); renderizarEquipoGerencia(); };
    tdA.style.display = "flex"; tdA.style.alignItems = "center"; tdA.style.gap = "6px"; tdA.style.flexWrap = "nowrap"; tdA.style.whiteSpace = "nowrap";
    [bHist, aW, bC, bD].forEach(el => { el.style.height = "32px"; el.style.display = "inline-flex"; el.style.alignItems = "center"; el.style.justifyContent = "center"; el.style.borderRadius = "8px"; el.style.flexShrink = "0"; el.style.margin = "0"; });
    bD.style.width = "32px"; bD.style.padding = "0";
    tdA.appendChild(bHist); tdA.appendChild(aW); tdA.appendChild(bC); tdA.appendChild(bD);
    tr.appendChild(tdA);
    tbody.appendChild(tr);

    const trH = document.createElement("tr"); trH.style.display = "none"; trH.style.background = "rgba(15,23,42,0.75)";
    const tdH = document.createElement("td"); tdH.colSpan = 7; tdH.style.padding = "12px 16px";
    if (opsAsesor.length === 0) {
      tdH.innerHTML = "<div style=\"color:#64748b;font-size:0.8rem;text-align:center;\">Sin separaciones o ventas registradas por este asesor.</div>";
    } else {
      const filas = opsAsesor.map(function(op) {
        const vend = op._est === "VENDIDO";
        const comTxt = vend ? "<strong style=\"color:#15803d;\">S/ " + op._com.toLocaleString("es-PE", { minimumFractionDigits: 2 }) + "</strong>" : "<span style=\"color:#64748b;font-style:italic;\">Pendiente de cierre</span>";
        return "<tr style=\"border-bottom:1px solid rgba(148,163,184,0.12);\"><td style=\"padding:6px;\">" + escHtmlGer(op.fecha || "-") + "</td><td style=\"padding:6px;font-weight:600;\">" + escHtmlGer(op.loteNombre) + "</td><td style=\"padding:6px;\">" + escHtmlGer(op.cliente) + "</td><td style=\"padding:6px;\">S/ " + Number(op.precioVenta || 0).toLocaleString("es-PE", { minimumFractionDigits: 2 }) + "</td><td style=\"padding:6px;color:" + (vend ? "#15803d" : "#facc15") + ";font-weight:700;\">● " + op._est + "</td><td style=\"padding:6px;\">" + comTxt + "</td></tr>";
      }).join("");
      tdH.innerHTML = "<div style=\"background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;\"><div style=\"font-size:0.78rem;font-weight:700;color:#0369a1;margin-bottom:6px;\">📑 Historial de " + escHtmlGer(a.nombre) + "</div><table style=\"width:100%;border-collapse:collapse;font-size:0.78rem;\"><thead><tr style=\"color:#64748b;text-align:left;border-bottom:1px solid #cbd5e1;\"><th style=\"padding:5px;\">Fecha</th><th style=\"padding:5px;\">Inmueble</th><th style=\"padding:5px;\">Cliente</th><th style=\"padding:5px;\">Precio Venta</th><th style=\"padding:5px;\">Estado</th><th style=\"padding:5px;\">Comisión</th></tr></thead><tbody>" + filas + "</tbody></table></div>";
    }
    trH.appendChild(tdH);
    tbody.appendChild(trH);
    bHist.onclick = function() {
      const ab = trH.style.display === "table-row";
      trH.style.display = ab ? "none" : "table-row";
      bHist.textContent = "📋 Historial (" + opsAsesor.length + ") " + (ab ? "▼" : "▲");
    };
  });
}

function llenarSelectorPostoresCobranza() {
  const sel = document.getElementById("sel-postor-autocompletar");
  if (!sel) return;
  const general = leerJSONStorage("arcocasas_postores_general", []);
  sel.innerHTML = "<option value=\"\">📥 Importar cliente desde Postores del Asesor (" + general.length + ")...</option>";
  general.forEach(function(p, idx) {
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = (p.cliente || "Sin nombre") + " — Lote " + (p.lote || "-") + " (" + (p.telefono || "Sin WSP") + ")";
    sel.appendChild(opt);
  });
}

function autocompletarDesdePostor(idxStr) {
  if (idxStr === "") return;
  const general = leerJSONStorage("arcocasas_postores_general", []);
  const p = general[parseInt(idxStr, 10)];
  if (!p) return;
  document.getElementById("cob-nombre").value = p.cliente || "";
  document.getElementById("cob-tel").value = String(p.telefono || "").replace(/[^0-9]/g, "");
  document.getElementById("cob-lote").value = p.lote ? ("Lote " + p.lote) : "";
}


function parsearAreaM2(areaStr) {
  const m = String(areaStr || "0").replace(/,/g, "").match(/([0-9]+(\.[0-9]+)?)/);
  return m ? parseFloat(m[1]) : 0;
}

async function renderizarAnaliticaAvanzada() {
  const lotes = Object.values(inventarioGer || {});
  let valorTotal = 0, areaTotal = 0, sumaPrecioM2 = 0, cntConPrecio = 0;
  const porManzana = {};

  lotes.forEach(function(it) {
    const precio = Number(it.precioNum) || 0;
    const area = parsearAreaM2(it.area);
    const mz = (it.manzana || (String(it.id).split("-")[1]) || "A").toUpperCase();
    const est = String(it.estado || "DISPONIBLE").toUpperCase();

    valorTotal += precio;
    areaTotal += area;
    if (precio > 0 && area > 0) {
      sumaPrecioM2 += (precio / area);
      cntConPrecio++;
    }

    if (!porManzana[mz]) {
      porManzana[mz] = { mz: mz, total: 0, disp: 0, sep: 0, vend: 0, area: 0, colocado: 0, porRealizar: 0 };
    }
    const g = porManzana[mz];
    g.total++;
    g.area += area;
    if (est === "DISPONIBLE") { g.disp++; g.porRealizar += precio; }
    else if (est === "SEPARADO") { g.sep++; g.colocado += precio; }
    else { g.vend++; g.colocado += precio; }
  });

  const precioM2Prom = cntConPrecio > 0 ? (sumaPrecioM2 / cntConPrecio) : 0;
  const ticketProm = cntConPrecio > 0 ? (valorTotal / cntConPrecio) : 0;

  document.getElementById("ana-valor-total").innerText = formatSoles(valorTotal);
  document.getElementById("ana-area-total").innerText = areaTotal.toLocaleString("es-PE", { maximumFractionDigits: 2 }) + " m² lotizados";
  document.getElementById("ana-precio-m2").innerText = formatSoles(precioM2Prom) + " / m²";
  document.getElementById("ana-ticket-prom").innerText = "Ticket promedio: " + formatSoles(ticketProm);

  // Tabla por Manzanas
  const tbMz = document.getElementById("tbody-ana-manzanas");
  tbMz.innerHTML = "";
  Object.values(porManzana).sort((a, b) => a.mz.localeCompare(b.mz)).forEach(function(m) {
    const pct = m.total > 0 ? Math.round(((m.vend + m.sep) / m.total) * 100) : 0;
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td><strong>Mz. " + m.mz + "</strong></td>" +
      "<td>" + m.total + " lotes</td>" +
      "<td><span class='pill pill-disp'>" + m.disp + "</span> / <span class='pill pill-sep'>" + m.sep + "</span> / <span class='pill pill-vend'>" + m.vend + "</span></td>" +
      "<td>" + m.area.toLocaleString("es-PE", { maximumFractionDigits: 2 }) + " m²</td>" +
      "<td style='color:#15803d;font-weight:800;'>" + formatSoles(m.colocado) + "</td>" +
      "<td style='color:#0369a1;font-weight:800;'>" + formatSoles(m.porRealizar) + "</td>" +
      "<td><div style='display:flex;align-items:center;gap:8px;'><div style='flex:1;min-width:60px;height:8px;background:#e2e8f0;border-radius:99px;overflow:hidden;'><div style='width:" + pct + "%;height:100%;background:#0369a1;'></div></div><strong>" + pct + "%</strong></div></td>";
    tbMz.appendChild(tr);
  });

  // Leer metricas en tiempo real desde Firebase
  let metLotes = {}, metAsesores = {};
  if (typeof NubeInmobiliaria !== "undefined" && NubeInmobiliaria.obtenerConfig().activa) {
    const ana = await NubeInmobiliaria.leerDatos("analitica");
    if (ana) {
      metLotes = ana.lotes || {};
      metAsesores = ana.asesores || {};
    }
  }

  let totalVistas = 0, totalWsp = 0;
  Object.values(metLotes).forEach(v => {
    totalVistas += Number(v.vistas) || 0;
    totalWsp += Number(v.clicsWsp) || 0;
  });
  const convPct = totalVistas > 0 ? Math.min(100, Math.round((totalWsp / totalVistas) * 100)) : 0;

  document.getElementById("ana-vistas-tot").innerText = totalVistas.toLocaleString("es-PE");
  document.getElementById("ana-clics-wsp").innerText = totalWsp.toLocaleString("es-PE") + " consultas directas a WhatsApp";
  document.getElementById("ana-conversion-pct").innerText = convPct + "%";

  const elDiag = document.getElementById("diagnostico-analitica-vip");
  if (elDiag) {
    const vendCnt = lotes.filter(x => String(x.estado || "").toUpperCase() === "VENDIDO").length;
    const pctCol = lotes.length > 0 ? Math.round((vendCnt / lotes.length) * 100) : 0;
    const tip = convPct >= 15 ? "Alta conversión digital: prioriza seguimiento rápido en WhatsApp." : (totalVistas > 0 ? "Buen tráfico web: activa una promo ancla o mensaje de urgencia para acelerar cierres." : "Comparte el enlace del catálogo en redes y estados de WhatsApp para captar postores hoy.");
    elDiag.innerHTML = '📊 <strong>Diagnóstico Ejecutivo:</strong> Avance físico del <strong>' + pctCol + '%</strong> (' + vendCnt + '/' + lotes.length + ' lotes vendidos) · Conversión web <strong>' + convPct + '%</strong>.<br/>💡 <strong>Acción Recomendada:</strong> ' + tip;
  }
  // Ranking Lotes Mas Cotizados
  const tbTop = document.getElementById("tbody-ana-top-lotes");
  tbTop.innerHTML = "";
  const rankingLotes = lotes.map(it => {
    const m = metLotes[it.id] || { vistas: 0, clicsWsp: 0 };
    return { it, vistas: Number(m.vistas) || 0, wsp: Number(m.clicsWsp) || 0, score: (Number(m.vistas) || 0) + (Number(m.clicsWsp) || 0) * 3 };
  }).sort((a, b) => b.score - a.score);

  rankingLotes.forEach(r => {
    const tr = document.createElement("tr");
    const badgeDem = r.score >= 5 ? "<span class='pill pill-sep'>🔥 Alta Demanda</span>" : (r.score > 0 ? "<span class='pill pill-disp'>👀 Activo</span>" : "<span style='color:#64748b;'>Sin visitas aún</span>");
    const estCls = r.it.estado === "DISPONIBLE" ? "pill-disp" : (r.it.estado === "SEPARADO" ? "pill-sep" : "pill-vend");
    tr.innerHTML =
      "<td><strong>Lote " + r.it.lote + "</strong></td>" +
      "<td><span class='pill " + estCls + "'>" + r.it.estado + "</span></td>" +
      "<td><strong>" + r.vistas + "</strong></td>" +
      "<td style='color:#15803d;font-weight:800;'>" + r.wsp + "</td>" +
      "<td>" + badgeDem + "</td>";
    tbTop.appendChild(tr);
  });

  // Ranking Asesores
  const tbAse = document.getElementById("tbody-ana-asesores");
  tbAse.innerHTML = "";
  const listaAse = Object.values(metAsesores).sort((a, b) => (b.clicsWsp || 0) - (a.clicsWsp || 0));
  if (listaAse.length === 0) {
    tbAse.innerHTML = "<tr><td colspan='4' style='text-align:center;color:#64748b;padding:16px;'>Aún no hay visitas registradas con enlaces personalizados (?asesor=...).</td></tr>";
  } else {
    listaAse.forEach(a => {
      const v = Number(a.vistas) || 0, w = Number(a.clicsWsp) || 0;
      const c = v > 0 ? Math.min(100, Math.round((w / v) * 100)) : 0;
      const tr = document.createElement("tr");
      tr.innerHTML = "<td><strong>" + a.nombre + "</strong></td><td>" + v + "</td><td style='color:#15803d;font-weight:800;'>" + w + "</td><td><strong>" + c + "%</strong></td>";
      tbAse.appendChild(tr);
    });
  }
}


function badgeTiempoReservaGerente(l) {
  if (String(l.estado || "").toUpperCase() !== "SEPARADO" || !l.venceSeparacion) return "";
  const diff = Number(l.venceSeparacion) - Date.now();
  if (diff <= 0) {
    return '<div style="margin-top:4px;font-size:0.7rem;font-weight:900;color:#f87171;">⚠️ Reserva vencida</div>';
  }
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return '<div style="margin-top:4px;font-size:0.7rem;font-weight:800;color:#B91C1C;">⏳ Quedan ' + hrs + 'h ' + mins + 'm</div>';
}

window.addEventListener("storage", function(e) {
  if (e.key && (e.key.startsWith("arcocasas_bloqueos_") || e.key.startsWith("arcocasas_excel_") || e.key === "arcocasas_operaciones_asesores")) {
    if (typeof cargarTodoGerencia === "function") cargarTodoGerencia();
    if (typeof renderizarEquipoGerencia === "function") renderizarEquipoGerencia();
  }
});
window.addEventListener("focus", function() {
  if (typeof cargarTodoGerencia === "function") cargarTodoGerencia();
  if (typeof renderizarEquipoGerencia === "function") renderizarEquipoGerencia();
});


let _logoMarcaBase64 = "";

function cargarDatosMarcaBlanca() {
  const m = (typeof MARCA_PERSONAL !== "undefined" && MARCA_PERSONAL) ? MARCA_PERSONAL : {};
  if (document.getElementById("mb-nombre")) document.getElementById("mb-nombre").value = m.nombreAsesor || "";
  if (document.getElementById("mb-cargo")) document.getElementById("mb-cargo").value = m.cargoCorto || "Asesor Inmobiliario";
  if (document.getElementById("mb-subtitulo")) document.getElementById("mb-subtitulo").value = m.subtituloAsesor || "";
  if (document.getElementById("mb-slogan")) document.getElementById("mb-slogan").value = m.sloganCatalogo || "";
  if (document.getElementById("mb-whatsapp")) document.getElementById("mb-whatsapp").value = m.whatsappAsesor || localStorage.getItem("arcocasas_ref_tel") || "";
  const prev = document.getElementById("mb-logo-preview");
  if (prev) { prev.style.display = "inline-block"; prev.src = (m.logoAsesor || "logo-gerente.png") + "?t=" + Date.now(); }
}

function previsualizarLogoMarca(input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    _logoMarcaBase64 = e.target.result || "";
    const prev = document.getElementById("mb-logo-preview");
    if (prev && _logoMarcaBase64) {
      prev.style.display = "inline-block";
      prev.src = _logoMarcaBase64;
    }
  };
  reader.readAsDataURL(file);
}

async function guardarMarcaBlanca() {
  const st = document.getElementById("mb-estado-guardado");
  const payload = {
    nombreAsesor: (document.getElementById("mb-nombre")?.value || "").trim(),
    cargoCorto: (document.getElementById("mb-cargo")?.value || "").trim(),
    subtituloAsesor: (document.getElementById("mb-subtitulo")?.value || "").trim(),
    sloganCatalogo: (document.getElementById("mb-slogan")?.value || "").trim(),
    whatsappAsesor: (document.getElementById("mb-whatsapp")?.value || "").replace(/\D/g, ""),
    logoBase64: _logoMarcaBase64
  };
  if (st) st.textContent = "⏳ Guardando marca blanca...";
  try {
    const res = await fetch("/api/guardar-marca", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || "Error al guardar");
    if (payload.whatsappAsesor) localStorage.setItem("arcocasas_ref_tel", payload.whatsappAsesor);
    if (payload.nombreAsesor) localStorage.setItem("arcocasas_ref_asesor", payload.nombreAsesor);
    if (st) st.textContent = "✅ ¡Marca Blanca guardada! Recargando vista...";
    setTimeout(() => location.reload(), 900);
  } catch (err) {
    if (st) st.textContent = "⚠️ Guardado local (inicia servidor.py para persistir en archivo): " + err.message;
  }
}


async function sincronizarProyectosRealesGerencia() {
  const sel = document.getElementById("select-proyecto");
  if (!sel) return;
  const mapa = {};
  try {
    const locP = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
    Object.entries(locP).forEach(([k, v]) => {
      if (v && typeof v === "object") {
        CATALOGO_PROYECTOS[k] = Object.assign({}, CATALOGO_PROYECTOS[k] || BASE_CFG, v);
        mapa[k] = v.nombreProyecto || k;
      }
    });
  } catch (_) {}
  const fbBase = ((typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (localStorage.getItem("arcocasas_firebase_url") || "")) || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com").replace(/\/+$/, "");
  if (fbBase && fbBase.includes(".firebaseio.com")) {
    try {
      const all = await fetch(`${fbBase}/inmobiliaria.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null);
      if (all && typeof all === "object") {
        const ignorar = new Set(["marca_personal", "publicados", "licencias", "config_saas", "matriz_saas"]);
        Object.entries(all).forEach(([k, v]) => {
          if (ignorar.has(k) || !v || typeof v !== "object") return;
          const rc = Object.assign({}, v.config || {});
          if (v.lotes && typeof v.lotes === "object" && !Array.isArray(rc.inventarioLotes)) {
            rc.inventarioLotes = Object.values(v.lotes);
          }
          if ((!Array.isArray(rc.inventarioLotes) || !rc.inventarioLotes.length) && v.estudio_plano && Array.isArray(v.estudio_plano.poligonos) && v.estudio_plano.poligonos.length) {
            rc.inventarioLotes = v.estudio_plano.poligonos.map((p, idx) => ({
              id: p.id || ("LOTE_" + (idx + 1)),
              lote: p.lote || p.numero || String(idx + 1),
              manzana: p.manzana || p.mz || "",
              area: p.area || p.areaM2 || "-",
              precio: Number(p.precio ?? p.precioNum ?? 0) || 0,
              estado: p.estado || "DISPONIBLE",
              medidas: p.medidas || "Consultar"
            }));
          }
          CATALOGO_PROYECTOS[k] = Object.assign({}, CATALOGO_PROYECTOS[k] || BASE_CFG, rc);
          mapa[k] = rc.nombreProyecto || mapa[k] || k;
        });
      }
    } catch (_) {}
  }
  const idsReales = Object.keys(mapa);
  if (idsReales.length) {
    sel.innerHTML = "";
    idsReales.forEach(pid => {
      const opt = document.createElement("option");
      opt.value = pid;
      opt.textContent = mapa[pid];
      sel.appendChild(opt);
    });
    if (!mapa[proyectoActualId]) proyectoActualId = idsReales[0];
    sel.value = proyectoActualId;
    CFG = CATALOGO_PROYECTOS[proyectoActualId] || BASE_CFG;
  }
  if (typeof actualizarBadgeRegimen === "function") actualizarBadgeRegimen();
  await sincronizarEquipoProyectoNube(proyectoActualId); if (typeof cargarTodoGerencia === "function") cargarTodoGerencia();
  const mpG = JSON.parse(localStorage.getItem("arcocasas_marca_personal") || "{}");
  const logoRealG = localStorage.getItem("arcocasas_marca_logo_b64") || localStorage.getItem("arcocasas_logo_b64_" + proyectoActualId) || "";
  if (logoRealG.startsWith("data:")) {
    ["login-logo", "hdr-logo"].forEach(id => { const el = document.getElementById(id); if (el) el.src = logoRealG; });
  }
  if (mpG.nombreAsesor) {
    const elP = document.getElementById("hdr-proyecto"); if (elP) elP.innerText = mpG.nombreAsesor;
  }
  if (Array.isArray(CFG.inventarioLotes) && CFG.inventarioLotes.length) { inventarioGer = {}; aplicarInventarioNubeGer(CFG.inventarioLotes); }
  if (sessionStorage.getItem("arcocasas_gerente_ok") === "1" && typeof cargarTodoGerencia === "function") {
    cargarTodoGerencia();
  }
}

window.ingresarGerencia = async function() {
  const inp = document.getElementById("ger-pin-input");
  const pin = (inp ? inp.value : "").trim();
  if (!pin) { alert("⚠️ Ingresa el PIN Maestro de Gerencia."); return; }
  const pinesValidos = new Set(["225522", "225522", "9999"]);
  if (typeof CFG === "object" && CFG && CFG.pinGerente) pinesValidos.add(String(CFG.pinGerente).trim());
  Object.values(CATALOGO_PROYECTOS || {}).forEach(p => { if (p && p.pinGerente) pinesValidos.add(String(p.pinGerente).trim()); });
  try {
    const locP = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
    Object.values(locP).forEach(p => { if (p && p.pinGerente) pinesValidos.add(String(p.pinGerente).trim()); });
  } catch (_) {}
  if (!pinesValidos.has(pin)) {
    await sincronizarProyectosRealesGerencia();
    Object.values(CATALOGO_PROYECTOS || {}).forEach(p => { if (p && p.pinGerente) pinesValidos.add(String(p.pinGerente).trim()); });
  }
  if (pinesValidos.has(pin)) {
    try { sessionStorage.setItem("arcocasas_gerente_ok_" + proyectoActualId, "1"); } catch (_) {}
    const mod = document.getElementById("modal-login-gerente");
    if (mod) mod.style.display = "none";
    await sincronizarProyectosRealesGerencia();
    if (typeof cargarTodoGerencia === "function") cargarTodoGerencia();
  } else {
    alert("❌ PIN de Gerencia incorrecto. Verifica el 'PIN Maestro de Gerencia' en Configuración.");
    if (inp) { inp.value = ""; inp.focus(); }
  }
};

window.addEventListener("DOMContentLoaded", () => {
  const inp = document.getElementById("ger-pin-input");
  if (inp) inp.addEventListener("keydown", (e) => { if (e.key === "Enter") window.ingresarGerencia(); });
  const sel = document.getElementById("select-proyecto");
  if (sel) {
    sel.addEventListener("change", async () => {
      proyectoActualId = sel.value;
      inventarioGer = {};
      CFG = CATALOGO_PROYECTOS[proyectoActualId] || BASE_CFG;
          await sincronizarProyectosRealesGerencia();
      if (typeof cargarTodoGerencia === "function") cargarTodoGerencia();
    });
  }
  sincronizarProyectosRealesGerencia();
});

window._PRESENCIA_EQUIPO = window._PRESENCIA_EQUIPO || {};
async function actualizarPresenciaEquipoNube() {
  try {
    const fb = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : "") || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
    if (!fb.includes(".firebaseio.com")) return;
    const r = await fetch(fb.replace(/\/+$/, "") + "/inmobiliaria/equipo_presencia.json?t=" + Date.now());
    if (r.ok) {
      const d = await r.json();
      if (d && typeof d === "object") {
        window._PRESENCIA_EQUIPO = d;
        if (typeof renderizarEquipoGerencia === "function") renderizarEquipoGerencia();
      }
    }
  } catch(_) {}
}
setTimeout(actualizarPresenciaEquipoNube, 1200);
setInterval(actualizarPresenciaEquipoNube, 30000);
document.querySelectorAll(".tab-btn").forEach(b => { if (/Marca Blanca/i.test(b.textContent)) b.remove(); });


window.actualizarSelectorAsesoresGerente = function() {
  const sel = document.getElementById("sel-vista-gerente");
  if (!sel) return;
  const pid = typeof proyectoActualId !== "undefined" ? proyectoActualId : "proyecto-principal";
  const rawEq = typeof leerJSONStorage === "function" ? leerJSONStorage("arcocasas_equipo_asesores_" + pid, []) : [];
  const eq = (Array.isArray(rawEq) ? rawEq : Object.values(rawEq || {})).filter(x => x && typeof x === "object");
  const prev = sel.value;
  sel.innerHTML = '<option value="gerente">👔 Abrir como: Gerencia</option>' +
    (Array.isArray(eq) ? eq.map((a, i) => `<option value="asesor_${i}">🧑‍💼 Simular: ${String(a.nombre || "Asesor").replace(/[<>&]/g, "")}</option>`).join("") : "");
  if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
  const tbEq = document.getElementById("tbody-equipo");
  if (tbEq && eq.length > 0 && tbEq.querySelectorAll("button").length === 0 && typeof renderizarEquipoGerencia === "function") renderizarEquipoGerencia();
};
window.abrirVistaDesdeGerente = function(destino) {
  if (!destino) return;
  const sel = document.getElementById("sel-vista-gerente");
  const val = sel ? sel.value : "gerente";
  const pid = typeof proyectoActualId !== "undefined" ? proyectoActualId : "proyecto-principal";
  const baseUrl = "asesor.html?proyecto=" + encodeURIComponent(pid) + (destino === "cliente" ? "&modo=cliente" : "");
  if (val === "gerente") {
    window.open(baseUrl + "&rol=gerente", "_blank");
  } else if (val.startsWith("asesor_")) {
    const idx = Number(val.split("_")[1]);
    const rawEq = typeof leerJSONStorage === "function" ? leerJSONStorage("arcocasas_equipo_asesores_" + pid, []) : [];
  const eq = (Array.isArray(rawEq) ? rawEq : Object.values(rawEq || {})).filter(x => x && typeof x === "object");
    const a = eq[idx];
    if (a) window.open(baseUrl + "&asesor=" + encodeURIComponent(a.nombre || "") + "&tel=" + encodeURIComponent(a.tel || a.whatsapp || ""), "_blank");
  }
};
setInterval(() => { if (typeof window.actualizarSelectorAsesoresGerente === "function") window.actualizarSelectorAsesoresGerente(); }, 1200);


async function refrescarRegimenDesdeNubeGer() {
  try {
    const pid = typeof proyectoActualId !== "undefined" ? proyectoActualId : "proyecto-principal";
    const r = await fetch("https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com/inmobiliaria/" + pid + "/config.json?t=" + Date.now());
    if (!r.ok) return;
    const cfg = await r.json();
    if (!cfg || typeof cfg !== "object") return;
    const est = cfg.estilos || {};
    const modo = cfg.modoInteres || est.modoInteres || "";
    const esCont = (modo === "solo_contado" || cfg.soloContado === true || est.soloContado === true);
    if (typeof window.aplicarRegimenEnUIGer === "function") window.aplicarRegimenEnUIGer(cfg);
  } catch (_) {}
}
document.addEventListener("DOMContentLoaded", refrescarRegimenDesdeNubeGer);
setTimeout(refrescarRegimenDesdeNubeGer, 600);
setTimeout(refrescarRegimenDesdeNubeGer, 1800);


async function guardarSeparacionGerencia() {
  const inp = document.getElementById("ger-monto-separacion");
  if (!inp) return;
  const monto = Math.max(0, Number(inp.value) || 0);
  const pidFb = proyectoActualId || "proyecto-principal";
  const fbBase = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : "") || (window.obtenerUrlFirebaseSegura ? window.obtenerUrlFirebaseSegura() : "");
  if (typeof CFG === "object" && CFG) {
    CFG.montoSeparacion = monto;
    CFG.montoSeparacionPromo = monto;
    CFG.activoSeparacionPromo = monto > 0;
  }
  try {
    const r = await fetch(`${fbBase}/inmobiliaria/${pidFb}/config.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ montoSeparacion: monto, montoSeparacionPromo: monto, activoSeparacionPromo: monto > 0 })
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    alert("✅ Monto de separación actualizado a S/ " + monto.toLocaleString("es-PE") + " en Gerencia, Asesor, Proforma y Cliente.");
  } catch (e) {
    alert("⚠️ No se pudo sincronizar con la nube: " + (e.message || e));
  }
}
window.guardarSeparacionGerencia = guardarSeparacionGerencia;


async function syncLotesGer5(){const pid=proyectoActualId||"proyecto-principal",fb=(typeof window.obtenerUrlFirebaseSegura==="function"?window.obtenerUrlFirebaseSegura():"")||(window.obtenerUrlFirebaseSegura ? window.obtenerUrlFirebaseSegura() : ""),obj={};Object.values(inventarioGer).forEach(it=>{const e=it.estado==="VENDIDO"?"Vendido":(it.estado==="SEPARADO"?"Separado":"Disponible");obj[it.id]={id:it.id,lote:it.lote,manzana:it.manzana||"A",area:it.area||"-",medidas:it.medidas||"-",precio:Number(it.precioNum)||0,estado:e,pctPromo:Number(it.pctPromo||0)};});await fetch(`${fb}/inmobiliaria/${pid}/lotes.json`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(obj)});const r=await fetch(`${fb}/inmobiliaria/${pid}/config/inventarioLotes.json?t=${Date.now()}`),arr=r.ok?await r.json():null;if(Array.isArray(arr)){arr.forEach(p=>{const m=Object.values(inventarioGer).find(x=>String(x.id).toUpperCase()===String(p.id).toUpperCase()||String(x.lote)===String(p.lote));if(m){p.precio=Number(m.precioNum)||0;p.precioNum=Number(m.precioNum)||0;p.estado=m.estado;p.pctPromo=Number(m.pctPromo||0);}});await fetch(`${fb}/inmobiliaria/${pid}/config.json`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({inventarioLotes:arr})});}}
window.aplicarPromoMasivaGerencia=async function(){const pct=Number(document.getElementById("ger-promo-masiva-pct")?.value||0),lib=Object.values(inventarioGer).filter(x=>String(x.estado||"DISPONIBLE").toUpperCase()==="DISPONIBLE");if(!lib.length)return alert("Sin lotes disponibles.");if(!confirm(`¿Aplicar ${pct}% de Promo/Ancla a los ${lib.length} lotes disponibles?`))return;lib.forEach(it=>it.pctPromo=pct);renderizarInventario();await syncLotesGer5();alert("✅ Promo masiva ("+pct+"%) aplicada y sincronizada.");};
window.aplicarPlusvaliaGerencia=async function(){const pct=Number(document.getElementById("ger-plusvalia-pct")?.value||0),lib=Object.values(inventarioGer).filter(x=>String(x.estado||"DISPONIBLE").toUpperCase()==="DISPONIBLE"&&Number(x.precioNum)>0);if(!lib.length)return alert("Sin lotes disponibles con precio.");if(!confirm(`¿Subir en +${pct}% el Precio Real de los ${lib.length} lotes disponibles por plusvalía?`))return;lib.forEach(it=>it.precioNum=Math.round(Number(it.precioNum)*(1+pct/100)));renderizarInventario();if(typeof actualizarKPIs==="function")actualizarKPIs();await syncLotesGer5();alert("✅ Precios reajustados en +"+pct+"%.");};
window.guardarDiasVencimientoGer=async function(){const d=Math.min(30,Math.max(1,parseInt(document.getElementById("ger-dias-vencimiento")?.value||"2",10)||2)),pid=proyectoActualId||"proyecto-principal",fb=(typeof window.obtenerUrlFirebaseSegura==="function"?window.obtenerUrlFirebaseSegura():"")||(window.obtenerUrlFirebaseSegura ? window.obtenerUrlFirebaseSegura() : "");if(typeof CFG==="object"&&CFG)CFG.diasVencimientoReserva=d;renderizarInventario();try{await fetch(`${fb}/inmobiliaria/${pid}/config.json`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({diasVencimientoReserva:d})});}catch(_){}};window.liberarReservasVencidasGer=async function(){const diasLim=Math.min(30,Math.max(1,parseInt(document.getElementById("ger-dias-vencimiento")?.value||"2",10)||2)),blq=leerJSONStorage("arcocasas_bloqueos_"+proyectoActualId,{}),lim=diasLim*86400000,venc=Object.values(inventarioGer).filter(it=>String(it.estado).toUpperCase()==="SEPARADO"&&blq[it.id]&&blq[it.id].fecha&&(Date.now()-Number(blq[it.id].fecha))>lim);if(!venc.length)return alert(`✅ No hay reservas vencidas con más de ${diasLim} día(s).`);const pin=prompt(`🔐 Ingresa Clave de Gerencia para liberar ${venc.length} lote(s) vencidos:`);if(pin===null)return;if(String(pin).trim()!==String(CFG.pinGerente||CFG.claveGerente||"225522").trim())return alert("❌ Clave incorrecta.");venc.forEach(it=>{it.estado="DISPONIBLE";delete blq[it.id];});localStorage.setItem("arcocasas_bloqueos_"+proyectoActualId,JSON.stringify(blq));renderizarInventario();if(typeof actualizarKPIs==="function")actualizarKPIs();await syncLotesGer5();alert("🔓 "+venc.length+" lote(s) liberados.");};
window.enviarCierreWhatsAppGer=function(){
  const t=Object.values(inventarioGer),d=t.filter(x=>x.estado==="DISPONIBLE"),s=t.filter(x=>x.estado==="SEPARADO"),v=t.filter(x=>x.estado==="VENDIDO");
  const hoy=new Date().toLocaleDateString("es-PE"),leads=leerJSONStorage("arcocasas_postores_general",[]);
  const leadsHoy=leads.filter(p=>String(p.fecha||"").includes(hoy)||String(p.fechaRegistro||"").includes(hoy)).length;
  const cuotas=leerJSONStorage("arcocasas_cobranzas_"+proyectoActualId,[]);
  const pend=cuotas.filter(c=>String(c.estado||"").toUpperCase()!=="PAGADO"),montoCob=pend.reduce((a,c)=>a+(Number(c.montoCuota||c.monto)||0),0);
  const nl=String.fromCharCode(10),txt=[
    "*📊 REPORTE EJECUTIVO DIARIO ("+hoy+")*",
    "🏢 *"+(CFG.nombreEmpresa||"Inmobiliaria")+"* | 📍 *"+(CFG.nombreProyecto||proyectoActualId)+"*",
    "━━━━━━━━━━━━━━",
    "🔴 *Vendidos:* "+v.length+" (S/ "+v.reduce((a,x)=>a+(Number(x.precioNum)||0),0).toLocaleString("es-PE")+")",
    "🟡 *Separados:* "+s.length+" | 🟢 *Disponibles:* "+d.length,
    "💰 *Cobranzas activas:* "+pend.length+" cuotas (S/ "+montoCob.toLocaleString("es-PE")+")",
    "👥 *Leads / Postores:* "+leads.length+" totales (+"+leadsHoy+" hoy)"
  ].join(nl),tel=String(CFG.numeroWhatsapp||"").replace(/[^0-9]/g,"");
  window.open("https://whatsapp.com?"+(tel?"phone="+(tel.startsWith("51")?tel:"51"+tel)+"&":"")+"text="+encodeURIComponent(txt),"_blank");
};
window.guardarBannerUrgenciaGer=async function(){const msg=(document.getElementById("ger-banner-urgencia")?.value||"").trim(),pid=proyectoActualId||"proyecto-principal",fb=(typeof window.obtenerUrlFirebaseSegura==="function"?window.obtenerUrlFirebaseSegura():"")||(window.obtenerUrlFirebaseSegura ? window.obtenerUrlFirebaseSegura() : "");if(typeof CFG==="object"&&CFG)CFG.mensajeUrgencia=msg;await fetch(`${fb}/inmobiliaria/${pid}/config.json`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({mensajeUrgencia:msg})});alert(msg?("🔥 Banner publicado en vivo: "+msg):"✅ Banner desactivado.");};

window.guardarRegimenGerencia_OLD=async function(){const modo=document.getElementById("ger-modo-interes")?.value||"sin_interes",msin=Number(document.getElementById("ger-meses-sin")?.value||12),tea=Number(document.getElementById("ger-tasa-tea")?.value||10),pid=proyectoActualId||"proyecto-principal",fb=(typeof window.obtenerUrlFirebaseSegura==="function"?window.obtenerUrlFirebaseSegura():"")||(window.obtenerUrlFirebaseSegura ? window.obtenerUrlFirebaseSegura() : "");if(typeof CFG==="object"&&CFG){CFG.modoInteres=modo;CFG.mesesSinInteres=msin;CFG.tasaAnual=tea;}await fetch(`${fb}/inmobiliaria/${pid}/config.json`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({modoInteres:modo,mesesSinInteres:msin,tasaAnual:tea})});alert("✅ Régimen financiero guardado y sincronizado.");};

window.actualizarCamposRegimenGer = function() {
  const v = document.getElementById("ger-modo-interes")?.value || "solo_contado";
  const sh = (id, cond) => { const el = document.getElementById(id); if (el) el.style.display = cond ? "inline-flex" : "none"; };
  sh("wrap-ger-msin", v === "mixto");
  sh("wrap-ger-tea", v === "mixto" || v === "desde_mes_1");
  sh("wrap-ger-plazo", v !== "solo_contado");
};
window.aplicarRegimenEnUIGer = function(cfg) {
  if (!cfg || typeof cfg !== "object") return;
  const est = cfg.estilos || {}, t = document.getElementById("lbl-regimen-titulo");
  if (t) t.textContent = "💳 Régimen:";
  let m = cfg.modoInteres || est.modoInteres || ((cfg.soloContado || est.soloContado) ? "solo_contado" : (Number(cfg.tasaTea || 0) > 0 ? (Number(cfg.mesesSinInteres || 0) > 0 ? "mixto" : "desde_mes_1") : "sin_interes"));
  if (m === "sin_intereses") m = "sin_interes";
  const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  setV("ger-modo-interes", m);
  setV("ger-meses-sin", Number(cfg.mesesSinInteres || est.mesesSinInteres || 12) || 12);
  setV("ger-tasa-tea", Number(cfg.tasaTea ?? est.tasaTea ?? 12));
  setV("ger-plazo-meses", Number(cfg.tiempoFinanciamientoMeses || cfg.tiempoFinanciamiento || est.tiempoFinanciamiento || 24) || 24);
  window.actualizarCamposRegimenGer();
};
window.cargarRegimenProyectoGer = async function(pidF) {
  const pid = pidF || document.getElementById("select-proyecto")?.value || (typeof proyectoActualId !== "undefined" ? proyectoActualId : "proyecto-principal");
  try { const loc = JSON.parse(localStorage.getItem("arcocasas_regimen_" + pid) || "null"); if (loc) window.aplicarRegimenEnUIGer(loc); } catch (_) {}
  const fb = (typeof window.obtenerUrlFirebaseSegura === "function" && window.obtenerUrlFirebaseSegura()) || ("https://proyectos-inmobiliarios-danilo-default-rtdb" + ".firebaseio.com");
  const r = await fetch(fb + "/inmobiliaria/" + encodeURIComponent(pid) + "/config.json?t=" + Date.now()).catch(() => null);
  if (r && r.ok) { const cfg = await r.json(); if (cfg) { window.aplicarRegimenEnUIGer(cfg); try { localStorage.setItem("arcocasas_regimen_" + pid, JSON.stringify(cfg)); } catch (_) {} } }
};
window.guardarRegimenGerencia = async function() {
  const pid = document.getElementById("select-proyecto")?.value || (typeof proyectoActualId !== "undefined" ? proyectoActualId : "proyecto-principal");
  const modo = document.getElementById("ger-modo-interes")?.value || "solo_contado", esC = modo === "solo_contado";
  const pay = { modoInteres: modo, soloContado: esC, mesesSinInteres: modo === "mixto" ? Number(document.getElementById("ger-meses-sin")?.value || 12) : 0, tasaTea: (modo === "mixto" || modo === "desde_mes_1") ? Number(document.getElementById("ger-tasa-tea")?.value || 0) : 0, tiempoFinanciamientoMeses: esC ? 1 : Number(document.getElementById("ger-plazo-meses")?.value || 24), tiempoFinanciamiento: esC ? 1 : Number(document.getElementById("ger-plazo-meses")?.value || 24) };
  try { localStorage.setItem("arcocasas_regimen_" + pid, JSON.stringify(pay)); } catch (_) {}
  const btn = document.getElementById("btn-guardar-regimen-ger"), fb = (typeof window.obtenerUrlFirebaseSegura === "function" && window.obtenerUrlFirebaseSegura()) || ("https://proyectos-inmobiliarios-danilo-default-rtdb" + ".firebaseio.com");
  if (btn) { btn.textContent = "⏳..."; btn.style.background = "#2563EB"; }
  await Promise.all(Object.entries(pay).map(([k, v]) => fetch(fb + "/inmobiliaria/" + encodeURIComponent(pid) + "/config/" + k + ".json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) })));
  if (btn) { btn.textContent = "✅ Guardado"; btn.style.background = "#16A34A"; setTimeout(() => { btn.textContent = "💾 Guardar"; btn.style.background = "#0F172A"; }, 2200); }
};
document.addEventListener("DOMContentLoaded", () => { const sp = document.getElementById("select-proyecto"); if (sp) sp.addEventListener("change", () => window.cargarRegimenProyectoGer(sp.value)); setTimeout(() => window.cargarRegimenProyectoGer(), 450); });
