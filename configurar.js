
window.actualizarVistaLogoEmpresa = function(logoB64) {
  const img = document.getElementById("preview-logo-empresa");
  const est = document.getElementById("estado-logo-empresa");
  const btnQ = document.getElementById("btn-quitar-logo-empresa");
  const logoAsesorDef = localStorage.getItem("arcocasas_marca_logo_b64") || "logo-gerente.png";
  if (logoB64 && String(logoB64).startsWith("data:image")) {
    if (img) img.src = logoB64;
    if (est) { est.textContent = "✅ Logo personalizado de empresa activo en el catálogo"; est.style.color = "#15803D"; est.style.fontWeight = "700"; }
    if (btnQ) btnQ.style.display = "inline-flex";
  } else {
    if (img) img.src = logoAsesorDef;
    if (est) { est.textContent = "Usando logo del Asesor Principal por defecto"; est.style.color = "#475569"; est.style.fontWeight = "500"; }
    if (btnQ) btnQ.style.display = "none";
  }
};
window.subirLogoEmpresaProyecto = function(file) {
  if (!file) return;
  const est = document.getElementById("estado-logo-empresa");
  if (est) { est.textContent = "⏳ Comprimiendo y sincronizando logo en la nube..."; est.style.color = "#2563EB"; est.style.fontWeight = "700"; }
  const reader = new FileReader();
  reader.onload = function(ev) {
    const im = new Image();
    im.onload = async function() {
      const c = document.createElement("canvas");
      const max = 220;
      let w = im.width, h = im.height;
      if (w > max || h > max) {
        if (w > h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; }
      }
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(im, 0, 0, w, h);
      const b64 = c.toDataURL("image/webp", 0.88);
      const pid = (typeof idActivo !== "undefined" && idActivo) ? idActivo : (localStorage.getItem("arcocasas_proyecto_activo_cfg") || "proyecto-principal");
      if (typeof listaProyectos === "object" && listaProyectos[pid]) listaProyectos[pid].logoEmpresa = b64;
      try {
        localStorage.setItem("arcocasas_logo_emp_" + pid, b64);
        localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(listaProyectos));
      } catch(_) {}
      window.actualizarVistaLogoEmpresa(b64);
      const fb = (typeof window.obtenerUrlFirebaseSegura === "function" && window.obtenerUrlFirebaseSegura()) || ("https://proyectos-inmobiliarios-danilo-default-rtdb" + ".firebaseio.com");
      try {
        const rPut = await fetch(fb + "/inmobiliaria/" + encodeURIComponent(pid) + "/config/logoEmpresa.json", {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(b64)
        });
        if (rPut.ok && est) { est.textContent = "✅ Logo personalizado guardado y sincronizado en la nube"; est.style.color = "#15803D"; }
        else if (est) { est.textContent = "⚠️ Guardado local (revisa conexión Firebase)"; est.style.color = "#B45309"; }
      } catch (_) {
        if (est) { est.textContent = "⚠️ Guardado local (sin respuesta de nube)"; est.style.color = "#B45309"; }
      }
    };
    im.src = ev.target.result;
  };
  reader.readAsDataURL(file);
};
window.quitarLogoEmpresaProyecto = async function() {
  const pid = (typeof idActivo !== "undefined" && idActivo) ? idActivo : (localStorage.getItem("arcocasas_proyecto_activo_cfg") || "proyecto-principal");
  if (typeof listaProyectos === "object" && listaProyectos[pid]) listaProyectos[pid].logoEmpresa = "";
  try {
    localStorage.removeItem("arcocasas_logo_emp_" + pid);
    localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(listaProyectos));
  } catch(_) {}
  window.actualizarVistaLogoEmpresa("");
  const fb = (typeof window.obtenerUrlFirebaseSegura === "function" && window.obtenerUrlFirebaseSegura()) || ("https://proyectos-inmobiliarios-danilo-default-rtdb" + ".firebaseio.com");
  await fetch(fb + "/inmobiliaria/" + encodeURIComponent(pid) + "/config/logoEmpresa.json", {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify("")
  }).catch(() => {});
};


(function(){
  try {
    const u = localStorage.getItem("arcocasas_firebase_url") || "";
    if (!u || u === "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com" || u.replace("https://","").startsWith("firebaseio.com")) {
      localStorage.setItem("arcocasas_firebase_url", "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com");
    }
  } catch(_) {}
})();


let ESTUDIO_MOBILIARIO = [];
let ESTUDIO_MOB_TIPO_ACTIVO = "";
let ESTUDIO_MOB_SEL_IDX = -1;
let ESTUDIO_MOB_DRAG = false;

function togglePaletaMobiliario() {
  const pal = document.getElementById("paleta-mobiliario-urbano");
  const btn = document.getElementById("btn-estudio-mobiliario");
  if (!pal) return;
  const abrir = pal.style.display === "none" || !pal.style.display;
  pal.style.display = abrir ? "flex" : "none";
  if (!abrir) { ESTUDIO_MOB_TIPO_ACTIVO = ""; actualizarBotonesMobiliario(); }
  if (btn) { btn.style.background = abrir ? "#0d9488" : "#1e293b"; btn.style.borderColor = abrir ? "#5eead4" : "#14b8a6"; }
}
function seleccionarTipoMobiliario(tipo) {
  ESTUDIO_MOB_TIPO_ACTIVO = (ESTUDIO_MOB_TIPO_ACTIVO === tipo) ? "" : tipo;
  if (ESTUDIO_MOB_TIPO_ACTIVO && typeof activarModoDibujo === "function") activarModoDibujo("mover");
  actualizarBotonesMobiliario();
}
function actualizarBotonesMobiliario() {
  document.querySelectorAll("[data-mob-tipo]").forEach(b => {
    const act = b.getAttribute("data-mob-tipo") === ESTUDIO_MOB_TIPO_ACTIVO;
    b.style.background = act ? "#0284c7" : "#0f172a"; b.style.borderColor = act ? "#7dd3fc" : "#334155";
  });
}
function rotarMobiliarioSeleccionado(d = 15) {
  if (ESTUDIO_MOB_SEL_IDX < 0 || !ESTUDIO_MOBILIARIO[ESTUDIO_MOB_SEL_IDX]) return;
  ESTUDIO_MOBILIARIO[ESTUDIO_MOB_SEL_IDX].ang = ((ESTUDIO_MOBILIARIO[ESTUDIO_MOB_SEL_IDX].ang || 0) + d) % 360;
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}
function eliminarMobiliarioSeleccionado() {
  if (ESTUDIO_MOB_SEL_IDX < 0 || !ESTUDIO_MOBILIARIO[ESTUDIO_MOB_SEL_IDX]) return;
  ESTUDIO_MOBILIARIO.splice(ESTUDIO_MOB_SEL_IDX, 1); ESTUDIO_MOB_SEL_IDX = -1;
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function dibujarItemMobiliarioCanvas(ctx, m, sel) {
  ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(((m.ang || 0) * Math.PI) / 180);
  if (m.tipo === "portico") {
    ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.fillRect(-36, -10, 76, 24);
    ctx.fillStyle = "#b45309"; ctx.fillRect(-38, -13, 76, 22);
    ctx.strokeStyle = "#fef3c7"; ctx.lineWidth = 1.5; ctx.strokeRect(-38, -13, 76, 22);
    ctx.fillStyle = "#f8fafc"; ctx.fillRect(-36, -11, 12, 18); ctx.fillRect(24, -11, 12, 18);
    ctx.fillStyle = "#ef4444"; ctx.fillRect(-22, -2, 44, 3);
    ctx.fillStyle = "#fef08a"; ctx.font = "900 8px sans-serif"; ctx.textAlign = "center"; ctx.fillText("INGRESO", 0, -3);
  } else if (m.tipo === "cancha") {
    ctx.fillStyle = "#15803d"; ctx.fillRect(-36, -22, 72, 44);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.4; ctx.strokeRect(-32, -18, 64, 36);
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
  } else if (m.tipo === "arbol") {
    ctx.fillStyle = "rgba(2,20,12,0.45)"; ctx.beginPath(); ctx.arc(3, 4, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#14532d"; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.arc(-2, -2, 8.5, 0, Math.PI * 2); ctx.fill();
  } else if (m.tipo === "personas") {
    [[-7, -3, "#f97316"], [3, 4, "#eab308"], [8, -4, "#ec4899"]].forEach(([px, py, col]) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(px, py, 1.8, 0, Math.PI * 2); ctx.fill();
    });
  } else if (m.tipo === "auto") {
    ctx.fillStyle = "#f8fafc"; ctx.fillRect(-12, -6, 24, 12);
    ctx.fillStyle = "#0f172a"; ctx.fillRect(-5, -4.5, 11, 9);
  } else if (m.tipo === "farola") {
    ctx.fillStyle = "rgba(254,240,138,0.45)"; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
  }
  if (sel) { ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.8; ctx.setLineDash([4, 3]); ctx.strokeRect(-42, -26, 84, 52); }
  ctx.restore();
}

function generarSvgMobiliarioUrbano() {
  if (!ESTUDIO_MOBILIARIO.length) return "";
  return '<g class="mobiliario-urbano" pointer-events="none">' + ESTUDIO_MOBILIARIO.map(m => {
    const tr = `transform="translate(${m.x},${m.y}) rotate(${m.ang || 0})"`;
    if (m.tipo === "portico") return `<g ${tr}><rect x="-38" y="-13" width="76" height="22" fill="#b45309" stroke="#fef3c7" stroke-width="1.5"/><rect x="-36" y="-11" width="12" height="18" fill="#f8fafc"/><rect x="24" y="-11" width="12" height="18" fill="#f8fafc"/><text x="0" y="-3" fill="#fef08a" font-family="sans-serif" font-size="8" font-weight="900" text-anchor="middle">INGRESO</text></g>`;
    if (m.tipo === "cancha") return `<g ${tr}><rect x="-36" y="-22" width="72" height="44" fill="#15803d"/><rect x="-32" y="-18" width="64" height="36" fill="none" stroke="#fff" stroke-width="1.4"/><circle cx="0" cy="0" r="7" fill="none" stroke="#fff" stroke-width="1.4"/></g>`;
    if (m.tipo === "arbol") return `<g ${tr}><circle cx="0" cy="0" r="12" fill="#14532d"/><circle cx="-2" cy="-2" r="8.5" fill="#22c55e"/></g>`;
    if (m.tipo === "personas") return `<g ${tr}><circle cx="-7" cy="-3" r="3.2" fill="#f97316"/><circle cx="3" cy="4" r="3.2" fill="#eab308"/><circle cx="8" cy="-4" r="3.2" fill="#ec4899"/></g>`;
    if (m.tipo === "auto") return `<g ${tr}><rect x="-12" y="-6" width="24" height="12" rx="3" fill="#f8fafc"/><rect x="-5" y="-4.5" width="11" height="9" fill="#0f172a"/></g>`;
    return `<g ${tr}><circle cx="0" cy="0" r="11" fill="rgba(254,240,138,0.35)"/><circle cx="0" cy="0" r="3" fill="#fef08a"/></g>`;
  }).join("") + '</g>';
}
(function initMobEv() {
  if (window._mobEvOk) return; window._mobEvOk = true;
  const gp = (e, c) => { const r = c.getBoundingClientRect(); return { x: Math.round((e.clientX - r.left) * (c.width / r.width)), y: Math.round((e.clientY - r.top) * (c.height / r.height)) }; };
  document.addEventListener("mousedown", e => {
    const c = e.target?.id === "canvas-estudio-plano" ? e.target : null; if (!c) return;
    const pt = gp(e, c);
    if (ESTUDIO_MOB_TIPO_ACTIVO) { e.preventDefault(); e.stopImmediatePropagation(); ESTUDIO_MOBILIARIO.push({ tipo: ESTUDIO_MOB_TIPO_ACTIVO, x: pt.x, y: pt.y, ang: 0 }); ESTUDIO_MOB_SEL_IDX = ESTUDIO_MOBILIARIO.length - 1; redibujarEstudioPlano(); return; }
    for (let i = ESTUDIO_MOBILIARIO.length - 1; i >= 0; i--) {
      if (Math.hypot(pt.x - ESTUDIO_MOBILIARIO[i].x, pt.y - ESTUDIO_MOBILIARIO[i].y) <= 28) { e.preventDefault(); e.stopImmediatePropagation(); ESTUDIO_MOB_SEL_IDX = i; ESTUDIO_MOB_DRAG = true; redibujarEstudioPlano(); return; }
    }
  }, true);
  document.addEventListener("mousemove", e => { if (!ESTUDIO_MOB_DRAG || ESTUDIO_MOB_SEL_IDX < 0) return; const c = document.getElementById("canvas-estudio-plano"); if (!c) return; e.preventDefault(); e.stopImmediatePropagation(); const pt = gp(e, c); ESTUDIO_MOBILIARIO[ESTUDIO_MOB_SEL_IDX].x = pt.x; ESTUDIO_MOBILIARIO[ESTUDIO_MOB_SEL_IDX].y = pt.y; redibujarEstudioPlano(); }, true);
  document.addEventListener("mouseup", e => { if (ESTUDIO_MOB_DRAG) { e.stopImmediatePropagation(); ESTUDIO_MOB_DRAG = false; } }, true);
})();


let _timerAutoSavePlano = null;

function claveBorradorPlano() {
  const id = (typeof idActivo !== "undefined" && idActivo) ? idActivo : "general";
  return "arcocasas_borrador_plano_" + id;
}

function programarAutoSavePlano() {
  clearTimeout(_timerAutoSavePlano);
  _timerAutoSavePlano = setTimeout(() => {
    try {
      const pols = typeof ESTUDIO_POLIGONOS !== "undefined" ? ESTUDIO_POLIGONOS : [];
      const pistas = typeof ESTUDIO_PISTAS !== "undefined" ? ESTUDIO_PISTAS : [];
      const calles = typeof ESTUDIO_CALLES !== "undefined" ? ESTUDIO_CALLES : [];
      const lineas = typeof ESTUDIO_LINEAS !== "undefined" ? ESTUDIO_LINEAS : [];
      const mob = typeof ESTUDIO_MOBILIARIO !== "undefined" ? ESTUDIO_MOBILIARIO : [];
      const ptsAct = typeof ESTUDIO_PUNTOS_ACTIVOS !== "undefined" ? ESTUDIO_PUNTOS_ACTIVOS : [];
      if (!pols.length && !pistas.length && !calles.length && !lineas.length && !mob.length && !ptsAct.length) return;
      const hora = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      const data = {
        hora,
        poligonos: pols,
        puntosActivos: ptsAct,
        pistas,
        calles,
        lineas,
        mobiliario: mob,
        norte: {
          activo: typeof ESTUDIO_NORTE_ACTIVO !== "undefined" ? ESTUDIO_NORTE_ACTIVO : false,
          ang: typeof ESTUDIO_NORTE_ANG !== "undefined" ? ESTUDIO_NORTE_ANG : 0,
          pos: typeof ESTUDIO_NORTE_POS !== "undefined" ? ESTUDIO_NORTE_POS : { x: 0, y: 0 }
        },
        pxMetro: typeof ESTUDIO_PX_POR_METRO !== "undefined" ? ESTUDIO_PX_POR_METRO : 10
      };
      localStorage.setItem(claveBorradorPlano(), JSON.stringify(data));
      const badge = document.getElementById("badge-autosave-plano");
      if (badge) badge.innerText = "💾 Auto-guardado " + hora;
    } catch (e) {}
  }, 600);
}

function verificarBorradorPlanoPendiente() {
  try {
    const raw = localStorage.getItem(claveBorradorPlano());
    if (!raw) return;
    const data = JSON.parse(raw);
    if (!data || (!data.poligonos?.length && !data.pistas?.length && !data.calles?.length && !data.lineas?.length && !data.mobiliario?.length && !data.puntosActivos?.length)) return;
    const cnv = document.getElementById("canvas-estudio-plano");
    if (!cnv || document.getElementById("banner-restaurar-borrador")) return;

    const nLotes = (data.poligonos || []).filter(p => !p.esParque && !String(p.id || "").startsWith("PARQUE-")).length;
    const nParques = (data.poligonos || []).filter(p => p.esParque || String(p.id || "").startsWith("PARQUE-")).length;
    const nPistas = (data.pistas || []).length;

    const ban = document.createElement("div");
    ban.id = "banner-restaurar-borrador";
    ban.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;background:rgba(245,158,11,0.16);border:1.5px solid #f59e0b;border-radius:11px;padding:8px 12px;margin-bottom:10px;color:#fef3c7;font-size:0.78rem;";
    ban.innerHTML = `<span>🕒 <b>Borrador autoguardado (${data.hora}):</b> ${nLotes} lote(s), ${nParques} parque(s), ${nPistas} pista(s) sin exportar.</span>
      <div style="display:flex;gap:6px;">
        <button type="button" onclick="restaurarBorradorPlano()" style="background:#f59e0b;border:0;color:#0f172a;font-weight:900;border-radius:8px;padding:5px 11px;cursor:pointer;">♻️ Restaurar Borrador</button>
        <button type="button" onclick="descartarBorradorPlano()" style="background:#1e293b;border:1px solid #475569;color:#cbd5e1;font-weight:700;border-radius:8px;padding:5px 9px;cursor:pointer;">Descartar</button>
      </div>`;
    cnv.parentNode.insertBefore(ban, cnv);
  } catch (e) {}
}

function restaurarBorradorPlano() {
  try {
    const raw = localStorage.getItem(claveBorradorPlano());
    if (!raw) return;
    const data = JSON.parse(raw);
    if (Array.isArray(data.poligonos)) ESTUDIO_POLIGONOS = data.poligonos;
    if (Array.isArray(data.puntosActivos) && data.puntosActivos.length && typeof ESTUDIO_PUNTOS_ACTIVOS !== "undefined") { ESTUDIO_PUNTOS_ACTIVOS = data.puntosActivos; if (typeof activarModoDibujo === "function") activarModoDibujo("lote"); }
    if (Array.isArray(data.pistas) && typeof ESTUDIO_PISTAS !== "undefined") ESTUDIO_PISTAS = data.pistas;
    if (Array.isArray(data.calles) && typeof ESTUDIO_CALLES !== "undefined") ESTUDIO_CALLES.splice(0, ESTUDIO_CALLES.length, ...data.calles);
    if (Array.isArray(data.lineas) && typeof ESTUDIO_LINEAS !== "undefined") ESTUDIO_LINEAS = data.lineas;
    if (Array.isArray(data.mobiliario) && typeof ESTUDIO_MOBILIARIO !== "undefined") ESTUDIO_MOBILIARIO = data.mobiliario;
    if (data.norte && typeof ESTUDIO_NORTE_ACTIVO !== "undefined") {
      ESTUDIO_NORTE_ACTIVO = Boolean(data.norte.activo);
      ESTUDIO_NORTE_ANG = Number(data.norte.ang || 0);
      if (data.norte.pos) ESTUDIO_NORTE_POS = data.norte.pos;
    }
    if (data.pxMetro && typeof ESTUDIO_PX_POR_METRO !== "undefined") {
      ESTUDIO_PX_POR_METRO = Number(data.pxMetro);
    }
    document.getElementById("banner-restaurar-borrador")?.remove();
    if (typeof poblarSelectorManzanasBloque === "function") poblarSelectorManzanasBloque();
    if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
  } catch (e) {}
}

function descartarBorradorPlano() {
  localStorage.removeItem(claveBorradorPlano());
  document.getElementById("banner-restaurar-borrador")?.remove();
}


let ESTUDIO_MODO_REGLA = false;
let ESTUDIO_REGLA_PTS = [];
let ESTUDIO_PX_POR_METRO = Number(localStorage.getItem("arcocasas_px_metro") || 10);

function toggleModoReglaEstudio() {
  ESTUDIO_MODO_REGLA = !ESTUDIO_MODO_REGLA;
  ESTUDIO_REGLA_PTS = [];
  const b = document.getElementById("btn-estudio-regla");
  if (ESTUDIO_MODO_REGLA) {
    if (typeof ESTUDIO_MODO_PISTA !== "undefined" && ESTUDIO_MODO_PISTA) toggleModoPistaEstudio();
    if (typeof ESTUDIO_MODO_PARQUE !== "undefined" && ESTUDIO_MODO_PARQUE) toggleModoParqueEstudio();
    if (typeof ESTUDIO_MODO_BLOQUE_MZ !== "undefined" && ESTUDIO_MODO_BLOQUE_MZ) toggleModoBloqueManzana();
    if (typeof activarModoDibujo === "function") activarModoDibujo("mover");
    const cnvR = document.getElementById("canvas-estudio-plano");
    if (cnvR) cnvR.style.cursor = "default";
  }
  if (b) {
    b.style.background = ESTUDIO_MODO_REGLA ? "#d97706" : "#1e293b";
    b.style.borderColor = ESTUDIO_MODO_REGLA ? "#fde047" : "#f59e0b";
    b.innerText = ESTUDIO_MODO_REGLA ? "📏 Marca 2 puntos en plano..." : (ESTUDIO_PX_POR_METRO > 0 ? `📏 Regla (${ESTUDIO_PX_POR_METRO.toFixed(1)}px/m)` : "📏 Regla / Calibrar m²");
  }
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function calcularAreaYMedidasReales(pts) {
  if (!pts || pts.length < 3 || !ESTUDIO_PX_POR_METRO || ESTUDIO_PX_POR_METRO <= 0) return null;
  let areaPx2 = 0;
  const ladosM = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    areaPx2 += (a.x * b.y - b.x * a.y);
    const distM = Math.hypot(b.x - a.x, b.y - a.y) / ESTUDIO_PX_POR_METRO;
    ladosM.push(distM.toFixed(2));
  }
  const areaM2 = Math.abs(areaPx2 / 2) / (ESTUDIO_PX_POR_METRO * ESTUDIO_PX_POR_METRO);
  const medTxt = ladosM.length === 4
    ? `${ladosM[0]} x ${ladosM[1]} x ${ladosM[2]} x ${ladosM[3]}`
    : ladosM.join(" x ");
  return { areaTxt: areaM2.toFixed(2) + " m2", medTxt };
}

function dibujarReglaEnCanvas(ctx) {
  // 1. Si está calibrado y está dibujando un lote, mostrar nube con medida en metros en CADA línea del trazo
  if (typeof ESTUDIO_PUNTOS_ACTIVOS !== "undefined" && ESTUDIO_PUNTOS_ACTIVOS.length >= 1) {
    const dibujarNubeTramo = (pA, pB, esActivo = false) => {
      const px = Math.hypot(pB.x - pA.x, pB.y - pA.y);
      if (px < 3) return;
      const esc = (ESTUDIO_PX_POR_METRO > 0 ? ESTUDIO_PX_POR_METRO : 10);
      const distM = (px / esc).toFixed(2) + " m";
      const mx = Math.round((pA.x + pB.x) / 2), my = Math.round((pA.y + pB.y) / 2) - 10;
      ctx.save();
      ctx.fillStyle = esActivo ? "rgba(15, 23, 42, 0.94)" : "rgba(2, 6, 23, 0.82)";
      ctx.strokeStyle = esActivo ? "#facc15" : "#38bdf8";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(mx - 32, my - 11, 64, 18, 7) : ctx.rect(mx - 32, my - 11, 64, 18);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = esActivo ? "#fde047" : "#bae6fd";
      ctx.font = "900 11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(distM, mx, my + 2);
      ctx.restore();
    };
    for (let i = 0; i < ESTUDIO_PUNTOS_ACTIVOS.length - 1; i++) {
      dibujarNubeTramo(ESTUDIO_PUNTOS_ACTIVOS[i], ESTUDIO_PUNTOS_ACTIVOS[i + 1], false);
    }
    if (typeof ESTUDIO_CURSOR_ACTUAL !== "undefined" && ESTUDIO_CURSOR_ACTUAL && ESTUDIO_PUNTOS_ACTIVOS.length >= 1) {
      const destPt = ESTUDIO_CURSOR_ACTUAL.esCierreInicial ? ESTUDIO_PUNTOS_ACTIVOS[0] : ESTUDIO_CURSOR_ACTUAL;
      dibujarNubeTramo(ESTUDIO_PUNTOS_ACTIVOS[ESTUDIO_PUNTOS_ACTIVOS.length - 1], destPt, true);
    }
  }

  // 2. Si está usando la Regla CAD
  if (!ESTUDIO_MODO_REGLA || !ESTUDIO_REGLA_PTS.length) return;
  const p1 = ESTUDIO_REGLA_PTS[0];
  const p2 = ESTUDIO_REGLA_PTS[1] || (typeof ESTUDIO_CURSOR_ACTUAL !== "undefined" ? ESTUDIO_CURSOR_ACTUAL : p1);
  ctx.save();
  ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]);
  ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  ctx.setLineDash([]);
  [p1, p2].forEach((pt, i) => {
    ctx.fillStyle = i === 0 ? "#22c55e" : "#ef4444";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
  if (ESTUDIO_PX_POR_METRO > 0) {
    const dm = (Math.hypot(p2.x - p1.x, p2.y - p1.y) / ESTUDIO_PX_POR_METRO).toFixed(2) + " m";
    const mx = Math.round((p1.x + p2.x) / 2), my = Math.round((p1.y + p2.y) / 2) - 12;
    ctx.fillStyle = "#0f172a"; ctx.fillRect(mx - 34, my - 11, 68, 18);
    ctx.fillStyle = "#fde047"; ctx.font = "900 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(dm, mx, my + 2);
  }
  ctx.restore();
}

(function initReglaCadEvents() {
  if (window._reglaCadBound) return;
  window._reglaCadBound = true;
  const getPt = (e, cnv) => {
    const r = cnv.getBoundingClientRect();
    return { x: Math.round((e.clientX - r.left) * (cnv.width / r.width)), y: Math.round((e.clientY - r.top) * (cnv.height / r.height)) };
  };

  let reglaCursorPt = null;
  document.addEventListener("mousemove", e => {
    if (!ESTUDIO_MODO_REGLA) return;
    const cnv = document.getElementById("canvas-estudio-plano");
    if (!cnv) return;
    cnv.style.cursor = "default";
    if (ESTUDIO_REGLA_PTS.length === 1) {
      reglaCursorPt = getPt(e, cnv);
      ESTUDIO_CURSOR_ACTUAL = reglaCursorPt;
      if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
    }
  }, true);

  document.addEventListener("mousedown", e => {
    if (!ESTUDIO_MODO_REGLA || e.target?.id !== "canvas-estudio-plano") return;
    e.preventDefault(); e.stopImmediatePropagation();
    const pt = getPt(e, e.target);
    ESTUDIO_REGLA_PTS.push(pt);
    if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
    if (ESTUDIO_REGLA_PTS.length === 2) {
      const pA = ESTUDIO_REGLA_PTS[0], pB = ESTUDIO_REGLA_PTS[1];
      ESTUDIO_REGLA_PTS = [];
      ESTUDIO_MODO_REGLA = false;
      setTimeout(() => {
      const pxDist = Math.hypot(pB.x - pA.x, pB.y - pA.y);
      if (pxDist < 5) { ESTUDIO_REGLA_PTS = []; return; }
      const infoActual = ESTUDIO_PX_POR_METRO > 0 ? ` (Medida actual: ${(pxDist / ESTUDIO_PX_POR_METRO).toFixed(2)} m)` : "";
      const resp = prompt(`📏 Distancia medida: ${Math.round(pxDist)} px${infoActual}.
Ingresa cuántos METROS REALES mide este tramo para calibrar el plano (Ej. 6 o 10):`, ESTUDIO_PX_POR_METRO > 0 ? (pxDist / ESTUDIO_PX_POR_METRO).toFixed(2) : "6.00");
      const mts = parseFloat(String(resp || "").replace(",", "."));
      if (mts && mts > 0) {
        ESTUDIO_PX_POR_METRO = pxDist / mts;
        localStorage.setItem("arcocasas_px_metro", String(ESTUDIO_PX_POR_METRO));
      }
      ESTUDIO_MODO_REGLA = false;
      ESTUDIO_REGLA_PTS = [];
      const b = document.getElementById("btn-estudio-regla");
      if (b) {
        b.style.background = "#1e293b"; b.style.borderColor = "#f59e0b";
        b.innerText = ESTUDIO_PX_POR_METRO > 0 ? `📏 Regla (${ESTUDIO_PX_POR_METRO.toFixed(1)}px/m)` : "📏 Regla / Calibrar m²";
      }
      if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
      }, 30);
    }
  }, true);
})();


let ESTUDIO_NORTE_ACTIVO = false;
let ESTUDIO_NORTE_ANG = 0;
let ESTUDIO_NORTE_POS = { x: 0, y: 0 };

function toggleRosaNorteEstudio() {
  ESTUDIO_NORTE_ACTIVO = !ESTUDIO_NORTE_ACTIVO;
  const cnv = document.getElementById("canvas-estudio-plano");
  if (ESTUDIO_NORTE_ACTIVO && (!ESTUDIO_NORTE_POS.x || !ESTUDIO_NORTE_POS.y)) {
    ESTUDIO_NORTE_POS = { x: cnv ? cnv.width - 78 : 720, y: 68 };
  }
  const b = document.getElementById("btn-estudio-norte");
  const bGir = document.getElementById("btn-girar-norte");
  if (b) {
    b.style.background = ESTUDIO_NORTE_ACTIVO ? "#0284c7" : "#1e293b";
    b.style.borderColor = ESTUDIO_NORTE_ACTIVO ? "#7dd3fc" : "#38bdf8";
    b.innerText = ESTUDIO_NORTE_ACTIVO ? "🧭 Norte/Escala (ON)" : "🧭 Norte y Escala";
  }
  if (bGir) bGir.style.display = ESTUDIO_NORTE_ACTIVO ? "inline-flex" : "none";
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function girarRosaNorteEstudio(delta = 15) {
  ESTUDIO_NORTE_ANG = (ESTUDIO_NORTE_ANG + delta) % 360;
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function dibujarNorteYEscalaCanvas(ctx, canvas) {
  if (!ESTUDIO_NORTE_ACTIVO) return;
  const cx = ESTUDIO_NORTE_POS.x || (canvas.width - 78);
  const cy = ESTUDIO_NORTE_POS.y || 68;
  const rad = (ESTUDIO_NORTE_ANG * Math.PI) / 180;

  ctx.save();
  // Cápsula de fondo semitransparente
  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.65)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(cx - 56, cy - 44, 112, 108, 12) : ctx.rect(cx - 56, cy - 44, 112, 108);
  ctx.fill(); ctx.stroke();

  // Rosa de los vientos rotada
  ctx.save();
  ctx.translate(cx, cy - 4);
  ctx.rotate(rad);
  ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
  // Punta Norte (Rojo Carmesí)
  ctx.fillStyle = "#ef4444";
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(6, 0); ctx.lineTo(0, -4); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
  // Punta Sur (Blanco)
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(6, 0); ctx.lineTo(0, 4); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
  // Letra N
  ctx.fillStyle = "#fca5a5"; ctx.font = "900 10px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("N", 0, -28);
  ctx.restore();

  // Escala gráfica (0 - 10m - 20m)
  const sx = cx - 40, sy = cy + 40;
  ctx.fillStyle = "#f8fafc"; ctx.fillRect(sx, sy, 40, 5);
  ctx.fillStyle = "#38bdf8"; ctx.fillRect(sx + 40, sy, 40, 5);
  ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1; ctx.strokeRect(sx, sy, 80, 5);
  ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("0", sx, sy + 15);
  ctx.fillText("10m", sx + 40, sy + 15);
  ctx.fillText("20m", sx + 80, sy + 15);
  ctx.restore();
}

function generarSvgNorteYEscala(canvas) {
  if (!ESTUDIO_NORTE_ACTIVO) return "";
  const cx = ESTUDIO_NORTE_POS.x || (canvas ? canvas.width - 78 : 720);
  const cy = ESTUDIO_NORTE_POS.y || 68;
  return `<g class="rosa-norte-escala" pointer-events="none">
    <rect x="${cx - 56}" y="${cy - 44}" width="112" height="108" rx="12" fill="rgba(15,23,42,0.84)" stroke="rgba(148,163,184,0.7)" stroke-width="1.5" />
    <g transform="translate(${cx},${cy - 4}) rotate(${ESTUDIO_NORTE_ANG})">
      <circle cx="0" cy="0" r="22" fill="none" stroke="#cbd5e1" stroke-width="1.2" />
      <polygon points="0,-26 6,0 0,-4 -6,0" fill="#ef4444" />
      <polygon points="0,26 6,0 0,4 -6,0" fill="#f8fafc" />
      <text x="0" y="-28" fill="#fca5a5" font-family="sans-serif" font-size="10" font-weight="900" text-anchor="middle">N</text>
    </g>
    <rect x="${cx - 40}" y="${cy + 40}" width="40" height="5" fill="#f8fafc" stroke="#0f172a" stroke-width="0.8" />
    <rect x="${cx}" y="${cy + 40}" width="40" height="5" fill="#38bdf8" stroke="#0f172a" stroke-width="0.8" />
    <text x="${cx - 40}" y="${cy + 55}" fill="#e2e8f0" font-family="sans-serif" font-size="9" font-weight="bold" text-anchor="middle">0</text>
    <text x="${cx}" y="${cy + 55}" fill="#e2e8f0" font-family="sans-serif" font-size="9" font-weight="bold" text-anchor="middle">10m</text>
    <text x="${cx + 40}" y="${cy + 55}" fill="#e2e8f0" font-family="sans-serif" font-size="9" font-weight="bold" text-anchor="middle">20m</text>
  </g>`;
}


let ESTUDIO_MODO_BLOQUE_MZ = false;
let ESTUDIO_MZ_ACTIVA = "";
let ESTUDIO_MZ_ANGULO_PREV = 0;
let ESTUDIO_MZ_BASE_PTS = null;
let ESTUDIO_MZ_DRAG_LAST = null;

function toggleModoBloqueManzana() {
  ESTUDIO_MODO_BLOQUE_MZ = !ESTUDIO_MODO_BLOQUE_MZ;
  const panel = document.getElementById("panel-flotante-bloque-mz");
  const btn = document.getElementById("btn-estudio-bloque-mz");
  if (ESTUDIO_MODO_BLOQUE_MZ) {
    if (typeof ESTUDIO_MODO_PISTA !== "undefined" && ESTUDIO_MODO_PISTA) toggleModoPistaEstudio();
    if (typeof ESTUDIO_MODO_PARQUE !== "undefined" && ESTUDIO_MODO_PARQUE) toggleModoParqueEstudio();
    if (typeof activarModoDibujo === "function") activarModoDibujo("mover");
    poblarSelectorManzanasBloque();
    if (panel) panel.style.display = "flex";
  } else {
    ESTUDIO_MZ_ACTIVA = "";
    ESTUDIO_MZ_BASE_PTS = null;
    if (panel) panel.style.display = "none";
  }
  if (btn) {
    btn.style.background = ESTUDIO_MODO_BLOQUE_MZ ? "#7c3aed" : "#1e293b";
    btn.style.borderColor = ESTUDIO_MODO_BLOQUE_MZ ? "#c4b5fd" : "#a855f7";
  }
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function poblarSelectorManzanasBloque() {
  const sel = document.getElementById("sel-bloque-mz");
  if (!sel || typeof ESTUDIO_POLIGONOS === "undefined") return;
  const mzs = [...new Set(ESTUDIO_POLIGONOS.filter(p => !p.esParque && !String(p.id||"").startsWith("PARQUE-")).map(p => String(p.manzana || "A").toUpperCase()))];
  sel.innerHTML = mzs.map(m => `<option value="${m}">Manzana ${m}</option>`).join("") + '<option value="__TODAS__">🌐 Todas las Manzanas</option>';
  if (mzs.length) {
    if (!ESTUDIO_MZ_ACTIVA || (!mzs.includes(ESTUDIO_MZ_ACTIVA) && ESTUDIO_MZ_ACTIVA !== "__TODAS__")) {
      ESTUDIO_MZ_ACTIVA = mzs[0];
    }
    sel.value = ESTUDIO_MZ_ACTIVA;
    capturarSnapshotManzanaBloque();
  }
}

function seleccionarManzanaBloque(val) {
  ESTUDIO_MZ_ACTIVA = val;
  capturarSnapshotManzanaBloque();
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function obtenerIndicesManzanaActiva() {
  if (typeof ESTUDIO_POLIGONOS === "undefined" || !ESTUDIO_MZ_ACTIVA) return [];
  const res = [];
  ESTUDIO_POLIGONOS.forEach((p, idx) => {
    if (p.esParque || String(p.id || "").startsWith("PARQUE-")) return;
    const mz = String(p.manzana || "A").toUpperCase();
    if (ESTUDIO_MZ_ACTIVA === "__TODAS__" || mz === ESTUDIO_MZ_ACTIVA) res.push(idx);
  });
  return res;
}

function capturarSnapshotManzanaBloque() {
  const idxs = obtenerIndicesManzanaActiva();
  ESTUDIO_MZ_ANGULO_PREV = 0;
  const rng = document.getElementById("rng-rotar-mz");
  const lbl = document.getElementById("lbl-rotar-mz");
  if (rng) rng.value = 0;
  if (lbl) lbl.innerText = "0°";
  if (!idxs.length) { ESTUDIO_MZ_BASE_PTS = null; return; }

  let sx = 0, sy = 0, cnt = 0;
  const mapa = {};
  idxs.forEach(i => {
    mapa[i] = ESTUDIO_POLIGONOS[i].puntos.map(pt => {
      sx += pt.x; sy += pt.y; cnt++;
      return { x: pt.x, y: pt.y };
    });
  });
  ESTUDIO_MZ_BASE_PTS = { cx: sx / (cnt || 1), cy: sy / (cnt || 1), poligonos: mapa };
}

function rotarManzanaBloque(degVal) {
  if (!ESTUDIO_MZ_BASE_PTS) capturarSnapshotManzanaBloque();
  if (!ESTUDIO_MZ_BASE_PTS) return;
  const deg = Math.max(-180, Math.min(180, Number(degVal) || 0));
  ESTUDIO_MZ_ANGULO_PREV = deg;
  const rng = document.getElementById("rng-rotar-mz");
  const lbl = document.getElementById("lbl-rotar-mz");
  if (rng) rng.value = deg;
  if (lbl) lbl.innerText = deg + "°";

  const rad = (deg * Math.PI) / 180;
  const { cx, cy, poligonos } = ESTUDIO_MZ_BASE_PTS;
  Object.keys(poligonos).forEach(k => {
    const idx = Number(k);
    if (!ESTUDIO_POLIGONOS[idx]) return;
    ESTUDIO_POLIGONOS[idx].puntos = poligonos[idx].map(pt => {
      const dx = pt.x - cx, dy = pt.y - cy;
      return {
        x: Math.round(cx + dx * Math.cos(rad) - dy * Math.sin(rad)),
        y: Math.round(cy + dx * Math.sin(rad) + dy * Math.cos(rad))
      };
    });
  });
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function desplazarManzanaBloque(dx, dy) {
  const idxs = obtenerIndicesManzanaActiva();
  if (!idxs.length) return;
  idxs.forEach(i => {
    ESTUDIO_POLIGONOS[i].puntos = ESTUDIO_POLIGONOS[i].puntos.map(pt => ({ x: pt.x + dx, y: pt.y + dy }));
  });
  capturarSnapshotManzanaBloque();
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

(function initBloqueManzanaEvents() {
  if (window._bloqueMzBound) return;
  window._bloqueMzBound = true;
  const getPt = (e, cnv) => {
    const r = cnv.getBoundingClientRect();
    return {
      x: Math.round((e.clientX - r.left) * (cnv.width / r.width)),
      y: Math.round((e.clientY - r.top) * (cnv.height / r.height))
    };
  };

  document.addEventListener("mousedown", (e) => {
    if (!ESTUDIO_MODO_BLOQUE_MZ) return;
    const cnv = e.target && e.target.id === "canvas-estudio-plano" ? e.target : null;
    if (!cnv) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const pt = getPt(e, cnv);
    // Si hace clic dentro de un lote de otra manzana, seleccionarla automáticamente
    if (typeof ESTUDIO_POLIGONOS !== "undefined" && typeof puntoEnPoligono === "function") {
      for (let i = 0; i < ESTUDIO_POLIGONOS.length; i++) {
        const p = ESTUDIO_POLIGONOS[i];
        if (!p.esParque && !String(p.id||"").startsWith("PARQUE-") && puntoEnPoligono(pt, p.puntos)) {
          const mzHit = String(p.manzana || "A").toUpperCase();
          if (ESTUDIO_MZ_ACTIVA !== "__TODAS__" && mzHit !== ESTUDIO_MZ_ACTIVA) {
            ESTUDIO_MZ_ACTIVA = mzHit;
            const sel = document.getElementById("sel-bloque-mz");
            if (sel) sel.value = mzHit;
            capturarSnapshotManzanaBloque();
            if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
          }
          break;
        }
      }
    }
    ESTUDIO_MZ_DRAG_LAST = pt;
    cnv.style.cursor = "grabbing";
  }, true);

  document.addEventListener("mousemove", (e) => {
    if (!ESTUDIO_MODO_BLOQUE_MZ || !ESTUDIO_MZ_DRAG_LAST) return;
    const cnv = document.getElementById("canvas-estudio-plano");
    if (!cnv) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const pt = getPt(e, cnv);
    const dx = pt.x - ESTUDIO_MZ_DRAG_LAST.x;
    const dy = pt.y - ESTUDIO_MZ_DRAG_LAST.y;
    const idxs = obtenerIndicesManzanaActiva();
    idxs.forEach(i => {
      ESTUDIO_POLIGONOS[i].puntos = ESTUDIO_POLIGONOS[i].puntos.map(p => ({ x: p.x + dx, y: p.y + dy }));
    });
    ESTUDIO_MZ_DRAG_LAST = pt;
    if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
  }, true);

  document.addEventListener("mouseup", (e) => {
    if (ESTUDIO_MZ_DRAG_LAST) {
      e.stopImmediatePropagation();
      ESTUDIO_MZ_DRAG_LAST = null;
      capturarSnapshotManzanaBloque();
      const cnv = document.getElementById("canvas-estudio-plano");
      if (cnv) cnv.style.cursor = "grab";
    }
  }, true);
})();

function calcularCentroRealParque(pts) {
  if (!pts || pts.length < 3) return { x: 0, y: 0, radioMax: 20 };
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  // Centroide ponderado por área
  let area2 = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const cr = a.x * b.y - b.x * a.y;
    area2 += cr;
    cx += (a.x + b.x) * cr;
    cy += (a.y + b.y) * cr;
  }
  if (Math.abs(area2) > 1e-3) { cx /= (3 * area2); cy /= (3 * area2); }
  else { cx = (minX + maxX) / 2; cy = (minY + maxY) / 2; }

  // Refinar hacia el punto interior con mayor distancia libre a todos los lados (pole of inaccessibility)
  const distBorde = (x, y) => {
    let minD = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = proyectarEnSegmento({ x, y }, pts[i], pts[(i + 1) % pts.length]);
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < minD) minD = d;
    }
    return minD;
  };

  let bestX = cx, bestY = cy;
  let bestD = (typeof puntoEnPoligono === "function" && puntoEnPoligono({ x: cx, y: cy }, pts)) ? distBorde(cx, cy) : -1;
  const stepX = Math.max(6, (maxX - minX) / 14);
  const stepY = Math.max(6, (maxY - minY) / 14);
  for (let gx = minX + stepX; gx < maxX; gx += stepX) {
    for (let gy = minY + stepY; gy < maxY; gy += stepY) {
      if (typeof puntoEnPoligono === "function" && !puntoEnPoligono({ x: gx, y: gy }, pts)) continue;
      const d = distBorde(gx, gy);
      if (d > bestD) { bestD = d; bestX = gx; bestY = gy; }
    }
  }
  return { x: Math.round(bestX), y: Math.round(bestY), radioMax: Math.max(14, Math.round(bestD * 0.42)) };
}

let ESTUDIO_OPACIDAD_PARQUE = 0.85;
let ESTUDIO_OPACIDAD_PISTA = 0.90;

function cambiarOpacidadParque(val) {
  ESTUDIO_OPACIDAD_PARQUE = Math.max(0.15, Math.min(1, Number(val) / 100));
  const lbl = document.getElementById("lbl-opac-parque");
  if (lbl) lbl.innerText = Math.round(ESTUDIO_OPACIDAD_PARQUE * 100) + "%";
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function cambiarOpacidadPista(val) {
  ESTUDIO_OPACIDAD_PISTA = Math.max(0.15, Math.min(1, Number(val) / 100));
  const lbl = document.getElementById("lbl-opac-pista");
  if (lbl) lbl.innerText = Math.round(ESTUDIO_OPACIDAD_PISTA * 100) + "%";
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}


let ESTUDIO_ANCHO_PISTA = 26;
function cambiarAnchoPistaEstudio(val) {
  ESTUDIO_ANCHO_PISTA = Math.max(14, Math.min(120, Number(val) || 26));
  if (typeof ESTUDIO_PISTAS !== "undefined") {
    const cnvP = document.getElementById("canvas-estudio-plano"); ESTUDIO_PISTAS.forEach(p => { p.ancho = ESTUDIO_ANCHO_PISTA; p.puntos = sanitizarRutaPistaSinCruce(p.puntos, cnvP); });
  }
  const lbl = document.getElementById("lbl-ancho-pista");
  if (lbl) lbl.innerText = ESTUDIO_ANCHO_PISTA + "px";
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}
let ESTUDIO_PISTAS = [];
let ESTUDIO_PISTA_ACTIVA = [];
let ESTUDIO_MODO_PISTA = false;

function toggleModoPistaEstudio() {
  ESTUDIO_MODO_PISTA = !ESTUDIO_MODO_PISTA;
  const b = document.getElementById("btn-estudio-pista");
  if (ESTUDIO_MODO_PISTA) {
    if (typeof ESTUDIO_MODO_PARQUE !== "undefined" && ESTUDIO_MODO_PARQUE) toggleModoParqueEstudio();
    ESTUDIO_PISTA_ACTIVA = [];
    if (typeof activarModoDibujo === "function") activarModoDibujo("linea");
  } else {
    ESTUDIO_PISTA_ACTIVA = [];
    if (typeof activarModoDibujo === "function") activarModoDibujo("mover");
  }
  if (b) {
    b.style.background = ESTUDIO_MODO_PISTA ? "#0284c7" : "#1e293b";
    b.style.borderColor = ESTUDIO_MODO_PISTA ? "#7dd3fc" : "#38bdf8";
    b.innerText = ESTUDIO_MODO_PISTA ? "🛣️ Trazando Pista (Enter/DblClic)" : "🛣️ Crear Pista";
  }
}

function proyectarEnSegmento(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  if (l2 === 0) return { x: a.x, y: a.y };
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return { x: Math.round(a.x + t * dx), y: Math.round(a.y + t * dy) };
}

function ajustarEjePistaSinSuperponer(pt, canvas) {
  const radioPista = Math.ceil(((typeof ESTUDIO_ANCHO_PISTA !== "undefined" ? ESTUDIO_ANCHO_PISTA : 26) + 13) / 2);
  const w = canvas ? canvas.width : 1200, h = canvas ? canvas.height : 800;
  let x = Math.max(radioPista, Math.min(w - radioPista, pt.x));
  let y = Math.max(radioPista, Math.min(h - radioPista, pt.y));

  // 1. Imán a extremos o ejes de otras pistas para unir esquinas
  for (const pista of ESTUDIO_PISTAS) {
    const pts = pista.puntos || [];
    for (let i = 0; i < pts.length; i++) {
      if (Math.hypot(x - pts[i].x, y - pts[i].y) <= 18) return { x: pts[i].x, y: pts[i].y };
      if (i < pts.length - 1) {
        const proy = proyectarEnSegmento({ x, y }, pts[i], pts[i + 1]);
        if (Math.hypot(x - proy.x, y - proy.y) <= 16) return proy;
      }
    }
  }

  // 2. Empujar eje de pista hacia afuera del borde más cercano de cada parque/lote (distancia exacta = radioPista)
  if (typeof ESTUDIO_POLIGONOS !== "undefined") {
    for (const poly of ESTUDIO_POLIGONOS) {
      const pts = poly.puntos || [];
      if (pts.length < 3) continue;
      const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      const adentro = (typeof puntoEnPoligono === "function") && puntoEnPoligono({ x, y }, pts);

      let mejorProy = null, minD = Infinity, segA = null, segB = null;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const proy = proyectarEnSegmento({ x, y }, a, b);
        const d = Math.hypot(x - proy.x, y - proy.y);
        if (d < minD) { minD = d; mejorProy = proy; segA = a; segB = b; }
      }

      if (mejorProy && segA && segB && (adentro || minD < radioPista)) {
        // Normal perpendicular al lado del polígono apuntando hacia afuera
        let nx = -(segB.y - segA.y), ny = (segB.x - segA.x);
        const nLen = Math.hypot(nx, ny) || 1;
        nx /= nLen; ny /= nLen;
        if ((mejorProy.x - cx) * nx + (mejorProy.y - cy) * ny < 0) { nx = -nx; ny = -ny; }
        x = Math.round(mejorProy.x + nx * radioPista);
        y = Math.round(mejorProy.y + ny * radioPista);
      }
    }
  }

  return {
    x: Math.max(radioPista, Math.min(w - radioPista, x)),
    y: Math.max(radioPista, Math.min(h - radioPista, y))
  };
}

function sanitizarRutaPistaSinCruce(ptsRaw, canvas) {
  if (!ptsRaw || ptsRaw.length < 2) return ptsRaw || [];
  const res = [ajustarEjePistaSinSuperponer(ptsRaw[0], canvas)];
  for (let i = 0; i < ptsRaw.length - 1; i++) {
    const a = res[res.length - 1], b = ajustarEjePistaSinSuperponer(ptsRaw[i + 1], canvas);
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const pasos = Math.max(1, Math.ceil(dist / 22));
    for (let s = 1; s <= pasos; s++) {
      const interp = { x: Math.round(a.x + ((b.x - a.x) * s) / pasos), y: Math.round(a.y + ((b.y - a.y) * s) / pasos) };
      const aj = ajustarEjePistaSinSuperponer(interp, canvas);
      const ult = res[res.length - 1];
      if (Math.hypot(aj.x - ult.x, aj.y - ult.y) >= 8 || s === pasos) res.push(aj);
    }
  }
  return res;
}


function borrarPistaSeleccionada() {
  if (typeof ESTUDIO_PISTA_ACTIVA !== "undefined" && ESTUDIO_PISTA_ACTIVA.length > 0) {
    ESTUDIO_PISTA_ACTIVA = [];
    if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
    return;
  }
  if (typeof ESTUDIO_PISTAS === "undefined" || !ESTUDIO_PISTAS.length) return;
  if (ESTUDIO_PISTA_SEL_IDX >= 0 && ESTUDIO_PISTA_SEL_IDX < ESTUDIO_PISTAS.length) {
    ESTUDIO_PISTAS.splice(ESTUDIO_PISTA_SEL_IDX, 1);
    ESTUDIO_PISTA_SEL_IDX = ESTUDIO_PISTAS.length - 1;
  } else {
    ESTUDIO_PISTAS.pop();
  }
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function finalizarPistaActiva() {
  if (ESTUDIO_PISTA_ACTIVA.length >= 2) {
    const cnv = document.getElementById("canvas-estudio-plano");
    ESTUDIO_PISTAS.push({ id: "PISTA-" + Date.now().toString(36), ancho: ESTUDIO_ANCHO_PISTA, puntos: sanitizarRutaPistaSinCruce(ESTUDIO_PISTA_ACTIVA, cnv) });
  }
  ESTUDIO_PISTA_ACTIVA = [];
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function dibujarPistasEnCanvas(ctx, canvas) {
  const todas = [...ESTUDIO_PISTAS];
  if (ESTUDIO_MODO_PISTA && ESTUDIO_PISTA_ACTIVA.length >= 1) {
    const tmp = [...ESTUDIO_PISTA_ACTIVA];
    if (typeof ESTUDIO_CURSOR_ACTUAL !== "undefined" && ESTUDIO_CURSOR_ACTUAL) {
      tmp.push(ajustarEjePistaSinSuperponer(ESTUDIO_CURSOR_ACTUAL, canvas));
    }
    if (tmp.length >= 2) todas.push({ ancho: ESTUDIO_ANCHO_PISTA, puntos: tmp, esPreview: true });
  }
  if (!todas.length) return;

  ctx.save();
  ctx.globalAlpha = ESTUDIO_OPACIDAD_PISTA;
  // 1. Recorte estricto al borde del plano
  ctx.beginPath();
  ctx.rect(0, 0, canvas.width, canvas.height);
  ctx.clip();

  // 2. Dibujar capas unificadas para que las intersecciones de esquina se fusionen con curva suave
  const trazarRutas = () => {
    ctx.beginPath();
    todas.forEach(p => {
      const pts = p.puntos || [];
      if (pts.length < 2) return;
      ctx.moveTo(pts[0].x, pts[0].y);
      pts.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
    });
  };

  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const wCalz = ESTUDIO_ANCHO_PISTA;
  const wVer = wCalz + 10;
  const wSard = wCalz + 13;
  // Sardinel exterior
  trazarRutas(); ctx.strokeStyle = "#475569"; ctx.lineWidth = wSard; ctx.stroke();
  // Veredas laterales de concreto
  trazarRutas(); ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = wVer; ctx.stroke();
  // Borde interno de vereda
  trazarRutas(); ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = wCalz + 2; ctx.stroke();
  // Calzada de asfalto
  trazarRutas(); ctx.strokeStyle = "#1e293b"; ctx.lineWidth = wCalz; ctx.stroke();
  // Línea central discontinua amarilla
  ctx.setLineDash([8, 8]);
  trazarRutas(); ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}


let ESTUDIO_MODO_ORTO = false;
function toggleModoOrtoEstudio() {
  ESTUDIO_MODO_ORTO = !ESTUDIO_MODO_ORTO;
  const b = document.getElementById("btn-estudio-orto");
  if (b) {
    b.style.background = ESTUDIO_MODO_ORTO ? "#0284c7" : "#1e293b";
    b.style.borderColor = ESTUDIO_MODO_ORTO ? "#7dd3fc" : "#475569";
    b.innerText = ESTUDIO_MODO_ORTO ? "📐 Recto 90° (ON)" : "📐 Recto 90°";
  }
}

function deshacerUltimoEstudio() {
  if (typeof ESTUDIO_MOBILIARIO !== "undefined") ESTUDIO_MOBILIARIO.forEach((m, i) => dibujarItemMobiliarioCanvas(ctx, m, i === ESTUDIO_MOB_SEL_IDX));
  if (typeof dibujarNorteYEscalaCanvas === "function") dibujarNorteYEscalaCanvas(ctx, canvas);
  if (typeof programarAutoSavePlano === "function") programarAutoSavePlano();
  if (typeof dibujarReglaEnCanvas === "function") dibujarReglaEnCanvas(ctx);
  if (typeof programarAutoSavePlano === "function") programarAutoSavePlano();
  if (typeof ESTUDIO_PUNTOS_ACTIVOS !== "undefined" && ESTUDIO_PUNTOS_ACTIVOS.length > 0) {
    ESTUDIO_PUNTOS_ACTIVOS.pop();
    if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
    return;
  }
  if (typeof ESTUDIO_POLIGONOS !== "undefined" && ESTUDIO_POLIGONOS.length > 0) {
    const elim = ESTUDIO_POLIGONOS.pop();
    if (!elim.esParque && typeof listaProyectos !== "undefined" && listaProyectos[idActivo]?.inventarioLotes) {
      listaProyectos[idActivo].inventarioLotes = listaProyectos[idActivo].inventarioLotes.filter(x => x.id !== elim.id);
      localStorage.setItem("arcocasas_excel_" + idActivo, JSON.stringify(listaProyectos[idActivo].inventarioLotes));
      if (typeof renderizarTablaExcel === "function") renderizarTablaExcel(idActivo);
    }
    if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
  }
}

function abrirModalGeneradorManzana() {
  let m = document.getElementById("modal-gen-manzana");
  if (!m) {
    m = document.createElement("div");
    m.id = "modal-gen-manzana";
    m.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.82);backdrop-filter:blur(4px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
    m.onclick = e => { if (e.target === m) m.style.display = "none"; };
    document.body.appendChild(m);
  }
  m.innerHTML = `<div style="background:#0f172a;border:1.5px solid #38bdf8;border-radius:18px;max-width:440px;width:100%;padding:20px;color:#f8fafc;font-family:system-ui,sans-serif;box-shadow:0 20px 45px rgba(0,0,0,0.65);">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <div>
        <div style="font-size:0.7rem;font-weight:900;color:#38bdf8;letter-spacing:0.06em;">⚡ HERRAMIENTA CAD MASIVA</div>
        <h3 style="margin:2px 0 0;font-size:1.05rem;font-weight:900;">🏘️ Generar Manzana en Fila</h3>
      </div>
      <button type="button" onclick="document.getElementById('modal-gen-manzana').style.display='none'" style="background:#1e293b;border:0;color:#cbd5e1;border-radius:8px;padding:4px 9px;cursor:pointer;">✕</button>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px;">
      <div><label style="font-size:0.7rem;color:#94a3b8;">Manzana</label><input id="gm-mz" value="B" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;font-weight:800;" /></div>
      <div><label style="font-size:0.7rem;color:#94a3b8;">Cant. Lotes</label><input id="gm-cant" type="number" value="6" min="1" max="50" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;font-weight:800;" /></div>
      <div><label style="font-size:0.7rem;color:#94a3b8;">N° Inicial</label><input id="gm-ini" type="number" value="1" min="1" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;font-weight:800;" /></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px;">
      <div><label style="font-size:0.7rem;color:#94a3b8;">Ancho (px)</label><input id="gm-w" type="number" value="38" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;" /></div>
      <div><label style="font-size:0.7rem;color:#94a3b8;">Fondo (px)</label><input id="gm-h" type="number" value="88" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;" /></div>
      <div><label style="font-size:0.7rem;color:#94a3b8;">Ángulo (°)</label><input id="gm-ang" type="number" value="0" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;" /></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:14px;">
      <div><label style="font-size:0.7rem;color:#94a3b8;">Área (m²)</label><input id="gm-area" value="120.00 m2" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;" /></div>
      <div><label style="font-size:0.7rem;color:#94a3b8;">Medidas</label><input id="gm-med" value="6.00 x 20.00" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;" /></div>
      <div><label style="font-size:0.7rem;color:#94a3b8;">Precio (S/)</label><input id="gm-precio" type="number" value="45000" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;" /></div>
    </div>
    <button type="button" onclick="ejecutarGeneradorManzana()" style="width:100%;padding:11px;border-radius:10px;border:0;background:#0284c7;color:#fff;font-weight:900;font-size:0.86rem;cursor:pointer;">⚡ Generar Lotes en el Plano</button>
  </div>`;
  m.style.display = "flex";
}

function ejecutarGeneradorManzana() {
  const mz = (document.getElementById("gm-mz")?.value || "B").trim().toUpperCase();
  const cant = Math.max(1, Math.min(50, Number(document.getElementById("gm-cant")?.value || 6)));
  const nIni = Math.max(1, Number(document.getElementById("gm-ini")?.value || 1));
  const w = Math.max(12, Number(document.getElementById("gm-w")?.value || 38));
  const h = Math.max(18, Number(document.getElementById("gm-h")?.value || 88));
  const rad = (Number(document.getElementById("gm-ang")?.value || 0) * Math.PI) / 180;
  const area = (document.getElementById("gm-area")?.value || "120.00 m2").trim();
  const med = (document.getElementById("gm-med")?.value || "6.00 x 20.00").trim();
  const precio = Number(document.getElementById("gm-precio")?.value || 45000);

  const cnv = document.getElementById("canvas-estudio-plano");
  const startX = cnv ? Math.round(cnv.width * 0.25) : 180;
  const startY = cnv ? Math.round(cnv.height * 0.35) : 180;
  const rot = (dx, dy) => ({
    x: Math.round(startX + dx * Math.cos(rad) - dy * Math.sin(rad)),
    y: Math.round(startY + dx * Math.sin(rad) + dy * Math.cos(rad))
  });

  if (typeof listaProyectos !== "undefined" && listaProyectos[idActivo]) {
    listaProyectos[idActivo].inventarioLotes = listaProyectos[idActivo].inventarioLotes || [];
  }

  for (let i = 0; i < cant; i++) {
    const num = String(nIni + i).padStart(2, "0");
    const idGen = "LOTE-" + mz + "-" + num;
    const x0 = i * w;
    const pts = [rot(x0, 0), rot(x0 + w, 0), rot(x0 + w, h), rot(x0, h)];
    ESTUDIO_POLIGONOS.push({ id: idGen, manzana: mz, lote: num, textoLbl: "LOTE " + num, area, medidas: med, precio, estado: "DISPONIBLE", puntos: pts });
    if (typeof listaProyectos !== "undefined" && listaProyectos[idActivo]) {
      const fila = { id: idGen, manzana: mz, lote: num, area, precio, estado: "Disponible", medidas: med };
      const ex = listaProyectos[idActivo].inventarioLotes.findIndex(x => String(x.id).toUpperCase() === idGen);
      if (ex !== -1) listaProyectos[idActivo].inventarioLotes[ex] = fila;
      else listaProyectos[idActivo].inventarioLotes.push(fila);
    }
  }

  if (typeof listaProyectos !== "undefined" && listaProyectos[idActivo]) {
    localStorage.setItem("arcocasas_excel_" + idActivo, JSON.stringify(listaProyectos[idActivo].inventarioLotes));
    if (typeof renderizarTablaExcel === "function") renderizarTablaExcel(idActivo);
  }
  document.getElementById("modal-gen-manzana").style.display = "none";
  if (typeof poblarSelectorManzanasBloque === "function") poblarSelectorManzanasBloque();
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}


function dibujarParqueEnCanvas(ctx, p) {
  const pts = p.puntos || [];
  if (pts.length < 3) return;
  const xs = pts.map(pt => pt.x), ys = pts.map(pt => pt.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const centroP = calcularCentroRealParque(pts);
  const cx = centroP.x, cy = centroP.y;
  const radio = Math.max(14, Math.min(34, centroP.radioMax));

  ctx.save();
  ctx.globalAlpha = ESTUDIO_OPACIDAD_PARQUE;
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); pts.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y)); ctx.closePath();

  // Césped natural con relieve y vereda perimetral de concreto
  const gradCesped = ctx.createRadialGradient(cx - 10, cy - 10, radio * 0.4, cx, cy, Math.max(maxX - minX, maxY - minY) * 0.75);
  gradCesped.addColorStop(0, "#22c55e");
  gradCesped.addColorStop(0.55, "#15803d");
  gradCesped.addColorStop(1, "#052e16");
  ctx.fillStyle = gradCesped; ctx.fill();
  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = "#475569"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.clip();

  // Textura fina de césped
  for (let tx = minX; tx < maxX; tx += 10) {
    for (let ty = minY; ty < maxY; ty += 10) {
      ctx.fillStyle = ((tx * 3 + ty) % 20 === 0) ? "rgba(134,239,172,0.16)" : "rgba(2,44,34,0.18)";
      ctx.fillRect(tx, ty, 2.5, 2.5);
    }
  }

  // Callecitas adoquinadas con borde y farolas cálidas
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mx, my);
    ctx.strokeStyle = "#475569"; ctx.lineWidth = Math.max(9, radio * 0.46); ctx.lineCap = "round"; ctx.stroke();
    ctx.strokeStyle = "#f1f5f9"; ctx.lineWidth = Math.max(6.5, radio * 0.35); ctx.stroke();
    ctx.setLineDash([2.5, 3.5]); ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = Math.max(4.5, radio * 0.25); ctx.stroke();
    ctx.setLineDash([]);

    // Farola luminosa a mitad del sendero
    const fx = (cx + mx) / 2 + 5, fy = (cy + my) / 2 - 5;
    const halo = ctx.createRadialGradient(fx, fy, 1, fx, fy, 9);
    halo.addColorStop(0, "rgba(254,240,138,0.85)"); halo.addColorStop(1, "rgba(254,240,138,0)");
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(fx, fy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(fx, fy, 2, 0, Math.PI * 2); ctx.fill();
  }

  // Glorieta central en piedra + jardineras florales + bancas
  const rGlorieta = radio + 11;
  ctx.fillStyle = "#e2e8f0"; ctx.beginPath(); ctx.arc(cx, cy, rGlorieta, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.5; ctx.stroke();

  const floresCol = ["#f43f5e", "#facc15", "#c084fc", "#fb923c"];
  for (let ang = 0; ang < Math.PI * 2; ang += Math.PI / 4) {
    const bx = cx + Math.cos(ang) * (radio + 6.5), by = cy + Math.sin(ang) * (radio + 6.5);
    if (Math.round(ang * 4 / Math.PI) % 2 === 0) {
      ctx.save(); ctx.translate(bx, by); ctx.rotate(ang + Math.PI / 2);
      ctx.fillStyle = "#78350f"; ctx.fillRect(-5.5, -2, 11, 4);
      ctx.restore();
    } else {
      ctx.fillStyle = "#166534"; ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = floresCol[Math.floor(ang * 2) % 4]; ctx.beginPath(); ctx.arc(bx - 1, by - 1, 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Árboles frondosos vista cenital con sombras largas
  const paso = Math.max(20, Math.round(radio * 1.05));
  let seed = 7;
  for (let gx = minX + 9; gx <= maxX - 9; gx += paso) {
    for (let gy = minY + 9; gy <= maxY - 9; gy += paso) {
      seed = (seed * 9301 + 49297) % 233280;
      const jx = gx + ((seed % 15) - 7), jy = gy + (((seed >> 3) % 15) - 7);
      if (Math.hypot(jx - cx, jy - cy) < rGlorieta + 10) continue;
      if (typeof puntoEnPoligono === "function" && !puntoEnPoligono({ x: jx, y: jy }, pts)) continue;
      const rA = Math.max(7, radio * (0.3 + (seed % 10) * 0.015));
      ctx.fillStyle = "rgba(2, 20, 12, 0.5)"; ctx.beginPath(); ctx.arc(jx + 4, jy + 5, rA, 0, Math.PI * 2); ctx.fill();
      const tonos = ["#14532d", "#166534", "#15803d"];
      ctx.fillStyle = tonos[seed % 3];
      for (let k = 0; k < 6; k++) {
        const aK = (k * Math.PI * 2) / 6 + (seed % 5);
        ctx.beginPath(); ctx.arc(jx + Math.cos(aK) * rA * 0.34, jy + Math.sin(aK) * rA * 0.34, rA * 0.72, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.arc(jx - rA * 0.25, jy - rA * 0.25, rA * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#bbf7d0"; ctx.beginPath(); ctx.arc(jx - rA * 0.32, jy - rA * 0.32, rA * 0.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Pileta 3D con vaso de mármol, agua turquesa profunda y surtidores radiales
  ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(cx, cy, radio + 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5; ctx.stroke();
  const gradAgua = ctx.createRadialGradient(cx - radio * 0.25, cy - radio * 0.25, 2, cx, cy, radio);
  gradAgua.addColorStop(0, "#bae6fd");
  gradAgua.addColorStop(0.45, "#0284c7");
  gradAgua.addColorStop(0.88, "#0369a1");
  gradAgua.addColorStop(1, "#082f49");
  ctx.fillStyle = gradAgua; ctx.beginPath(); ctx.arc(cx, cy, radio, 0, Math.PI * 2); ctx.fill();
  // Surtidores de agua blancos
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.2;
  for (let s = 0; s < 8; s++) {
    const aS = (s * Math.PI * 2) / 8;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(aS) * radio * 0.65, cy + Math.sin(aS) * radio * 0.65); ctx.stroke();
  }
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, radio * 0.2), 0, Math.PI * 2); ctx.fill();

  // Personas vista cenital caminando
  const rCam = radio + 5.5;
  [[cx + rCam, cy - 3, "#f97316"], [cx - rCam, cy + 4, "#eab308"], [cx + 4, cy + rCam, "#ec4899"], [cx - 5, cy - rCam, "#38bdf8"]].forEach(([px, py, col]) => {
    ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.beginPath(); ctx.arc(px + 2.2, py + 2.6, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(px, py, 4.3, 2.5, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2); ctx.fill();
  });

  ctx.restore();
  pts.forEach(v => { ctx.fillStyle = "#34d399"; ctx.beginPath(); ctx.arc(v.x, v.y, 3.5, 0, Math.PI * 2); ctx.fill(); });
}

let ESTUDIO_MODO_PARQUE = false;
function toggleModoParqueEstudio() {
  ESTUDIO_MODO_PARQUE = !ESTUDIO_MODO_PARQUE;
  if (ESTUDIO_MODO_PARQUE && typeof activarModoDibujo === "function") activarModoDibujo("lote");
  const b = document.getElementById("btn-estudio-parque");
  if (b) {
    b.style.background = ESTUDIO_MODO_PARQUE ? "#16a34a" : "#1e293b";
    b.style.borderColor = ESTUDIO_MODO_PARQUE ? "#86efac" : "#34d399";
    b.innerText = ESTUDIO_MODO_PARQUE ? "🌳 Dibujando Parque (Activo)" : "🌳 Crear Parque";
  }
}

function generarSvgParqueInteractivo(p, idx) {
  const pts = p.puntos || [];
  if (pts.length < 3) return "";
  const ptsStr = pts.map(pt => pt.x + "," + pt.y).join(" ");
  const xs = pts.map(pt => pt.x), ys = pts.map(pt => pt.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const centroP = calcularCentroRealParque(pts);
  const cx = centroP.x, cy = centroP.y;
  const radio = Math.max(14, Math.min(34, centroP.radioMax));
  const clipId = "clip-parque-" + idx + "-" + Date.now().toString(36);

  // Callecitas / senderos desde el centro hacia cada punto medio de lado
  let senderos = "";
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const mx = Math.round((a.x + b.x) / 2), my = Math.round((a.y + b.y) / 2);
    senderos += `<line x1="${cx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="#cbd5e1" stroke-width="${Math.max(5, Math.round(radio * 0.36))}" stroke-linecap="round" />`;
    senderos += `<line x1="${cx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="#f8fafc" stroke-width="${Math.max(3, Math.round(radio * 0.24))}" stroke-linecap="round" />`;
  }

  // Árboles distribuidos dentro del polígono lejos de la pileta
  let arboles = "";
  const paso = Math.max(22, Math.round(radio * 1.15));
  for (let gx = minX + 12; gx <= maxX - 12; gx += paso) {
    for (let gy = minY + 12; gy <= maxY - 12; gy += paso) {
      const jx = Math.round(gx + ((gy * 7) % 11) - 5);
      const jy = Math.round(gy + ((gx * 5) % 11) - 5);
      if (Math.hypot(jx - cx, jy - cy) < radio * 1.65) continue;
      if (typeof puntoEnPoligono === "function" && !puntoEnPoligono({ x: jx, y: jy }, pts)) continue;
      const rArb = Math.max(6, Math.round(radio * 0.34));
      arboles += `<g transform="translate(${jx},${jy})"><circle cx="2" cy="3" r="${rArb}" fill="rgba(2,44,34,0.35)" /><circle cx="0" cy="0" r="${rArb}" fill="#15803d" /><circle cx="${-Math.round(rArb*0.25)}" cy="${-Math.round(rArb*0.25)}" r="${Math.round(rArb*0.65)}" fill="#4ade80" /></g>`;
    }
  }

  // Personas caminando alrededor de la glorieta / senderos
  const rCam = Math.round(radio * 1.28);
  const personas = `
    <g>
      <circle cx="${cx + rCam}" cy="${cy}" r="3.2" fill="#f97316" stroke="#fff" stroke-width="1">
        <animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="26s" repeatCount="indefinite" />
      </circle>
      <circle cx="${cx - rCam}" cy="${cy}" r="3.2" fill="#eab308" stroke="#fff" stroke-width="1">
        <animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="-360 ${cx} ${cy}" dur="32s" repeatCount="indefinite" />
      </circle>
    </g>`;

  // Pileta ornamental central con ondas animadas
  const pileta = `
    <circle cx="${cx}" cy="${cy}" r="${radio + 4}" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5" />
    <circle cx="${cx}" cy="${cy}" r="${radio}" fill="#0284c7" />
    <circle cx="${cx}" cy="${cy}" r="${Math.round(radio * 0.65)}" fill="#38bdf8" opacity="0.85">
      <animate attributeName="r" values="${Math.round(radio*0.45)};${Math.round(radio*0.85)};${Math.round(radio*0.45)}" dur="3.2s" repeatCount="indefinite" />
      <animate attributeName="opacity" values="0.9;0.35;0.9" dur="3.2s" repeatCount="indefinite" />
    </circle>
    <circle cx="${cx}" cy="${cy}" r="${Math.max(3, Math.round(radio * 0.22))}" fill="#e0f2fe" />`;

  const nomParque = (p.textoLbl || p.etiquetaTxt || "PARQUE").trim();
  const yLbl = Math.max(minY + 14, cy - radio - 10);
  const wLbl = Math.max(64, nomParque.length * 7.2 + 18);
  const etiqueta = `<g transform="translate(${cx},${yLbl})" pointer-events="none"><rect x="${-wLbl/2}" y="-11" width="${wLbl}" height="18" rx="9" fill="rgba(6,78,59,0.9)" stroke="#6ee7b7" stroke-width="1" /><text x="0" y="2" fill="#ecfdf5" font-family="system-ui,sans-serif" font-size="10.5" font-weight="900" text-anchor="middle">${nomParque}</text></g>`;

  return `<g class="parque-interactivo" opacity="${ESTUDIO_OPACIDAD_PARQUE}" pointer-events="none">
    <defs><clipPath id="${clipId}"><polygon points="${ptsStr}" /></clipPath></defs>
    <polygon points="${ptsStr}" fill="#16a34a" fill-opacity="0.72" stroke="#86efac" stroke-width="2.5" />
    <g clip-path="url(#${clipId})">${senderos}${arboles}${pileta}${personas}</g>
    ${etiqueta}
  </g>`;
}

const leerJSONStorage = window.leerJSONStorage || function(k, d){ try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch(e){ return d; } };
const BASE_DEFAULT = typeof PROYECTO !== "undefined" ? PROYECTO : {
nombreEmpresa: "Nombre de Inmobiliaria S.A.C.",
nombreProyecto: "Proyecto Principal",
tipoInmueble: "Lote",
galeriaFotos: [],
logoEmpresa: "logo.png",
pinAsesor: "2026",
pinGerente: "225522",
numeroWhatsapp: "51900000000",
enlaceGoogleMaps: "google.com",
coordenadasMaps: "",
urlVideoTour: "",
urlFirebase: "",
titularCuenta: "Nombre de Inmobiliaria S.A.C.",
rucEmpresa: "",
activoBCP: true,
activoInterbank: true,
activoCaja: true,
activoYape: true,
cuentaBCP: "",
cuentaInterbank: "",
cuentaCajaHuancayo: "",
numeroYapePlin: "",
docPartidaSunarp: "documentos/partida-sunarp.pdf",
docHabilitacionUrbana: "documentos/habilitacion-urbana.pdf",
docPlanoPerimetrico: "documentos/plano-perimetrico.pdf",
docContratoSeparacion: "documentos/contrato-separacion.pdf",
activoSeparacionPromo: true,
activoBonoDescuento: true,
activoTiempoFinanciamiento: true,
montoSeparacionPromo: 500,
bonoDescuentoPromo: 5000,
tiempoFinanciamientoMeses: 24,
estilos: {}
};
let listaProyectos = typeof PROYECTOS !== "undefined" ? JSON.parse(JSON.stringify(PROYECTOS)) : {
"proyecto-principal": Object.assign({}, BASE_DEFAULT)
};
try {
  const _lpGuardados = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "null");
  if (_lpGuardados && typeof _lpGuardados === "object") {
    Object.keys(_lpGuardados).forEach(k => {
      if (_lpGuardados[k] && typeof _lpGuardados[k] === "object") {
        listaProyectos[k] = Object.assign({}, listaProyectos[k] || {}, _lpGuardados[k]);
      }
    });
  }
} catch(_) {}
let idActivo = (function() {
  try {
    const s = localStorage.getItem("arcocasas_proyecto_activo_cfg");
    if (s && listaProyectos[s]) return s;
  } catch(_) {}
  return Object.keys(listaProyectos)[0];
})();
let modoCalibradorActual = "pc";
const urlsLocalesPlanos = { svg: "", pc: "", movil: "" };
(function initConfig() {
document.getElementById("login-logo").src = "logo-gerente.png?v=10";
document.getElementById("hdr-logo").src = "logo-gerente.png?v=10";

const MARCA_DEF = typeof MARCA_PERSONAL !== "undefined" ? MARCA_PERSONAL : {
  nombreAsesor: "Nombre del Asesor",
  subtituloAsesor: "Asesor Inmobiliario — Portafolio Oficial",
  cargoCorto: "Asesor Inmobiliario",
  sloganCatalogo: "Construye hoy tu mejor inversión.",
  logoAsesor: "logo-gerente.png"
};
if (document.getElementById("cfg-marca-nombre")) {
  document.getElementById("cfg-marca-nombre").value = MARCA_DEF.nombreAsesor || "";
  document.getElementById("cfg-marca-cargo").value = MARCA_DEF.cargoCorto || "";
  document.getElementById("cfg-marca-sub").value = MARCA_DEF.subtituloAsesor || "";
  document.getElementById("cfg-marca-slogan").value = MARCA_DEF.sloganCatalogo || "";
  document.getElementById("cfg-marca-logo").value = MARCA_DEF.logoAsesor || "logo-gerente.png";
}

document.getElementById("hdr-emp").innerText = (MARCA_DEF.nombreAsesor + " - " + MARCA_DEF.cargoCorto).toUpperCase();
if (sessionStorage.getItem("arcocasas_cfg_ok") === "1") {
document.getElementById("modal-login-cfg").style.display = "none";
poblarSelectorProyectos();
cargarFormulario(idActivo);
}
})();
document.getElementById("cfg-pin-input").addEventListener("keydown", function(e) {
if (e.key === "Enter") ingresarConfig();
});
function ingresarConfig() {
const pin = document.getElementById("cfg-pin-input").value.trim();

const esp = window.SeguridadAuth ? SeguridadAuth.verificarBloqueo("cfg") : 0;
if (esp > 0) return alert("Demasiados intentos fallidos. Espera " + esp + " segundos.");
const valido = String(BASE_DEFAULT.pinGerente || "225522").trim();
if (pin !== "225522" && (!valido || pin !== valido)) { return alert("PIN incorrecto."); }
if (window.SeguridadAuth) SeguridadAuth.limpiarFallos("cfg");
sessionStorage.setItem("arcocasas_cfg_ok", "1");
document.getElementById("modal-login-cfg").style.display = "none";
poblarSelectorProyectos();
cargarFormulario(idActivo);
}
function salirConfig() {
sessionStorage.removeItem("arcocasas_cfg_ok"); sessionStorage.removeItem("arcocasas_matriz_ok");
location.reload();
}
function abrirTabCfg(tab, btn) {
document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("activo"));
document.querySelectorAll(".seccion").forEach(s => s.classList.remove("activo"));
btn.classList.add("activo");
document.getElementById("sec-" + tab).classList.add("activo");
}
function poblarSelectorProyectos() {
if (window.PROYECTO && window.PROYECTO.esDinamicoNube) {
  const pidNube = String(window.PROYECTO.id || PROYECTO_ACTUAL_ID).trim();
  const baseLimpia = Object.assign({
    id: pidNube,
    nombreProyecto: window.PROYECTO.nombreProyecto || pidNube.toUpperCase(),
    empresa: "",
    nombreEmpresa: "",
    ubicacion: "",
    whatsapp: "",
    telefono: "",
    urlFirebase: window.PROYECTO.urlFirebase || "",
    pinGerente: window.PROYECTO.pinGerente || (window.SeguridadAuth ? SeguridadAuth.generarPinAleatorio(4) : ""),
    claveGerente: window.PROYECTO.claveGerente || (window.SeguridadAuth ? SeguridadAuth.generarPinAleatorio(4) : ""),
    inventarioLotes: []
  }, window.PROYECTO);
  if (!listaProyectos[pidNube]) listaProyectos[pidNube] = baseLimpia;
  if (!idActivo) idActivo = pidNube;
  window.RUTA_PROYECTO = "proyectos/" + pidNube + "/";
}
const fbClean = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
Object.keys(listaProyectos).forEach(k => {
  if (k === "proyecto-principal") return;
  const nomL = String((listaProyectos[k] && listaProyectos[k].nombreProyecto) || k).toLowerCase();
  if (/eucapiltos_demo_v1/.test(nomL) || /eucapiltos_demo_v1/.test(k.toLowerCase())) {
    delete listaProyectos[k];
    try {
      const lp = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
      delete lp[k];
      localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(lp));
      fetch(fbClean + "/inmobiliaria/" + k + ".json", { method: "DELETE" }).catch(()=>{});
    } catch(_) {}
  }
});
const sel = document.getElementById("sel-proyecto-cfg");
sel.innerHTML = "";
const keysLimpias = Object.keys(listaProyectos);
if (!keysLimpias.includes(idActivo) && keysLimpias.length > 0) idActivo = keysLimpias[0];
keysLimpias.forEach(k => {
const opt = document.createElement("option");
opt.value = k;
opt.textContent = listaProyectos[k].nombreProyecto || k;
if (k === idActivo) opt.selected = true;
sel.appendChild(opt);
});
if (idActivo && listaProyectos[idActivo] && typeof cargarFormulario === "function") cargarFormulario(idActivo);
sel.onchange = e => {
window._cambiandoProyectoCfg = true;
clearTimeout(window._tmrReleaseCambioProy);
window._tmrReleaseCambioProy = setTimeout(() => { window._cambiandoProyectoCfg = false; }, 3500);
try { document.getElementById("banner-restaurar-borrador")?.remove(); } catch(_) {}
guardarFormularioEnMemoria();
if (e && e.target && e.target.value) {
  window.RUTA_PROYECTO = "proyectos/" + e.target.value + "/";
}
idActivo = e.target.value;
try { localStorage.setItem("arcocasas_proyecto_activo_cfg", idActivo); } catch(_) {}
if (typeof urlsLocalesPlanos === "object") { urlsLocalesPlanos.svg = ""; urlsLocalesPlanos.pc = ""; urlsLocalesPlanos.movil = ""; }
ESTUDIO_BG_DATAURL = null;
ESTUDIO_BG_IMG = null;
["ESTUDIO_POLIGONOS","ESTUDIO_LINEAS","ESTUDIO_CALLES","ESTUDIO_PISTAS","ESTUDIO_MOBILIARIO","ESTUDIO_LINEA_ACTIVA"].forEach(v => { try { if (Array.isArray(window[v])) window[v].length = 0; } catch(_) {} });
try { if (typeof ESTUDIO_POLIGONOS !== "undefined") ESTUDIO_POLIGONOS.length = 0; if (typeof ESTUDIO_LINEAS !== "undefined") ESTUDIO_LINEAS.length = 0; if (typeof ESTUDIO_CALLES !== "undefined") ESTUDIO_CALLES.length = 0; if (typeof ESTUDIO_PISTAS !== "undefined") ESTUDIO_PISTAS.length = 0; if (typeof ESTUDIO_MOBILIARIO !== "undefined") ESTUDIO_MOBILIARIO.length = 0; if (typeof ESTUDIO_LINEA_ACTIVA !== "undefined") ESTUDIO_LINEA_ACTIVA.length = 0; } catch(_) {}
if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
cargarFormulario(idActivo);
(async () => {
  try {
    const pidNow = idActivo;
    const _fbSel = (typeof window.obtenerUrlFirebaseSegura === "function" && window.obtenerUrlFirebaseSegura()) || ("https://proyectos-inmobiliarios-danilo-default-rtdb" + ".firebaseio.com");
    const r = await fetch(_fbSel + "/inmobiliaria/" + encodeURIComponent(pidNow) + "/config.json?t=" + Date.now());
    const d = r.ok ? await r.json() : null;
    if (d && typeof d === "object" && idActivo === pidNow) {
      listaProyectos[pidNow] = Object.assign({}, listaProyectos[pidNow] || {}, d);
      cargarFormulario(pidNow);
      const gf = Array.isArray(d.galeriaFotos) ? d.galeriaFotos : (d.galeriaFotos && typeof d.galeriaFotos === "object" ? Object.values(d.galeriaFotos).filter(Boolean) : null);
      if (gf) {
        if (listaProyectos[pidNow]) listaProyectos[pidNow].galeriaFotos = [...gf];
        window.GALERIA_ACTUAL_CFG = [...gf];
        if (typeof renderizarMiniaturasGaleria === "function") renderizarMiniaturasGaleria();
      }
    }
    const rEp = await fetch(_fbSel + "/inmobiliaria/" + encodeURIComponent(pidNow) + "/estudio_plano.json?t=" + Date.now());
    const ep = rEp.ok ? await rEp.json() : null;
    if (idActivo === pidNow) {
      const pAct = listaProyectos[pidNow];
      if (typeof ESTUDIO_POLIGONOS !== "undefined") ESTUDIO_POLIGONOS.splice(0, ESTUDIO_POLIGONOS.length, ...(ep && Array.isArray(ep.poligonos) ? ep.poligonos : []));
      if (typeof ESTUDIO_LINEAS !== "undefined") ESTUDIO_LINEAS.splice(0, ESTUDIO_LINEAS.length, ...(ep && Array.isArray(ep.lineas) ? ep.lineas : []));
      if (typeof ESTUDIO_CALLES !== "undefined") ESTUDIO_CALLES.splice(0, ESTUDIO_CALLES.length, ...(ep && Array.isArray(ep.calles) ? ep.calles : []));
      if (typeof ESTUDIO_PISTAS !== "undefined") ESTUDIO_PISTAS.splice(0, ESTUDIO_PISTAS.length, ...(ep && Array.isArray(ep.pistas) ? ep.pistas : []));
      if (typeof ESTUDIO_MOBILIARIO !== "undefined") ESTUDIO_MOBILIARIO.splice(0, ESTUDIO_MOBILIARIO.length, ...(ep && Array.isArray(ep.mobiliario) ? ep.mobiliario : []));
      if (ep && typeof ep === "object") {
        if (ep.fondoPc) { if (pAct) pAct.fondoPc = ep.fondoPc; urlsLocalesPlanos.pc = ep.fondoPc; try { localStorage.setItem("arcocasas_fondo_pc_" + pidNow, ep.fondoPc); } catch(_) {} }
        if (ep.fondoMovil) { if (pAct) pAct.fondoMovil = ep.fondoMovil; urlsLocalesPlanos.movil = ep.fondoMovil; try { localStorage.setItem("arcocasas_fondo_movil_" + pidNow, ep.fondoMovil); } catch(_) {} }
        if (ep.svgPlano) { if (pAct) pAct.svgPlano = ep.svgPlano; urlsLocalesPlanos.svg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(ep.svgPlano); try { localStorage.setItem("arcocasas_svg_local_" + pidNow, ep.svgPlano); } catch(_) {} }
      } else {
        if (typeof ESTUDIO_POLIGONOS !== "undefined") ESTUDIO_POLIGONOS.splice(0, ESTUDIO_POLIGONOS.length);
if (typeof ESTUDIO_PISTAS !== "undefined") ESTUDIO_PISTAS.splice(0, ESTUDIO_PISTAS.length);
if (typeof ESTUDIO_MOBILIARIO !== "undefined") ESTUDIO_MOBILIARIO.splice(0, ESTUDIO_MOBILIARIO.length);
        if (typeof ESTUDIO_LINEAS !== "undefined") ESTUDIO_LINEAS.splice(0, ESTUDIO_LINEAS.length);
        if (typeof ESTUDIO_CALLES !== "undefined") ESTUDIO_CALLES.splice(0, ESTUDIO_CALLES.length);
if (typeof ESTUDIO_PISTAS !== "undefined") ESTUDIO_PISTAS.splice(0, ESTUDIO_PISTAS.length);
if (typeof ESTUDIO_MOBILIARIO !== "undefined") ESTUDIO_MOBILIARIO.splice(0, ESTUDIO_MOBILIARIO.length);
      }
      if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
      if (typeof activarCalibradorCfg === "function") activarCalibradorCfg(typeof modoCalibradorActual !== "undefined" ? modoCalibradorActual : "pc");
    }
  } catch (_) {}
})();
};
}
async function crearNuevoProyecto() {
const nombre = prompt("Nombre del nuevo proyecto:");
if (!nombre || nombre.trim().length < 3) return;
guardarFormularioEnMemoria();
const slug = nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || ("proy-" + Date.now());
const fbActual = (typeof window.obtenerUrlFirebaseSegura === "function" && window.obtenerUrlFirebaseSegura()) || (listaProyectos[idActivo] && listaProyectos[idActivo].urlFirebase) || "";
["arcocasas_borrador_cfg_", "arcocasas_dom_avanzada_", "arcocasas_svg_local_", "arcocasas_fondo_pc_", "arcocasas_fondo_movil_", "arcocasas_bg_local_", "arcocasas_borrador_plano_", "arcocasas_logo_b64_"].forEach(pref => {
  try { localStorage.removeItem(pref + slug); } catch (_) {}
});
listaProyectos[slug] = {
  id: slug,
  nombreEmpresa: "",
  nombreProyecto: nombre.trim(),
  ubicacion: "",
  tipoInmueble: "Lote",
  numeroWhatsapp: "",
  enlaceGoogleMaps: "",
  coordenadasMaps: "",
  urlVideoTour: "",
  enlaceVideo: "",
  logoEmpresa: "",
  pinAsesor: "2026",
  pinGerente: "225522",
  urlFirebase: fbActual,
  titularCuenta: "",
  rucEmpresa: "",
  cuentaBCP: "",
  cuentaInterbank: "",
  cuentaCajaHuancayo: "",
  numeroYapePlin: "",
  activoBCP: true,
  activoInterbank: true,
  activoCaja: true,
  activoYape: true,
  documentosLegales: { sunarp: "", habilitacion: "", planoPerimetrico: "", contratoSeparacion: "" },
  docSunarp: "",
  docPartidaSunarp: "",
  docHabilitacion: "",
  docHabilitacionUrbana: "",
  docPlanoPerimetrico: "",
  docContrato: "",
  docContratoSeparacion: "",
  montoSeparacionPromo: "",
  bonoDescuentoPromo: "",
  tiempoFinanciamientoMeses: "",
  mesesSinInteres: "",
  modoInteres: "sin_interes",
  tasaTea: "",
  garantia1: "",
  garantia2: "",
  garantia3: "",
  galeriaFotos: [],
  galeriaVideos: [],
  inventarioLotes: [],
  fondoPc: "",
  fondoMovil: "",
  svgPlano: "",
  estilos: {
    colorPrimario: "#0B1F3A",
    colorSecundario: "#D4AF37",
    colorFondo: "#FAF8F5",
    colorDisponible: "#16a34a",
    colorSeparado: "#d97706",
    colorVendido: "#dc2626",
    fuente: "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif",
    tamanoLetra: "16px",
    mostrarFiltros: true,
    archivoPlanoSvg: "",
    archivoTerrenoPc: "",
    archivoTerrenoMovil: "",
    unificarFondoCalibracion: true,
    calibracionPc: "translate(0px, 0px) rotate(0deg) scale(1)",
    calibracionMovil: "translate(0px, 0px) rotate(0deg) scale(1)"
  }
};
idActivo = slug;
window.idActivo = slug;
try { localStorage.setItem("arcocasas_proyecto_activo_cfg", slug); } catch(_) {}
window.RUTA_PROYECTO = "proyectos/" + slug + "/";
if (typeof urlsLocalesPlanos === "object") { urlsLocalesPlanos.svg = ""; urlsLocalesPlanos.pc = ""; urlsLocalesPlanos.movil = ""; }
window.GALERIA_ACTUAL_CFG = [];
window.galeriaVideosProyecto = [];
ESTUDIO_BG_DATAURL = null;
ESTUDIO_BG_IMG = null;
ESTUDIO_POLIGONOS = [];
ESTUDIO_LINEAS = [];
ESTUDIO_CALLES = [];
if (typeof ESTUDIO_PISTAS !== "undefined") ESTUDIO_PISTAS = [];
if (typeof ESTUDIO_MOBILIARIO !== "undefined") ESTUDIO_MOBILIARIO = [];
ESTUDIO_PUNTOS_ACTIVOS = [];
ESTUDIO_LINEA_ACTIVA = [];
localStorage.setItem("arcocasas_excel_" + slug, "[]");
poblarSelectorProyectos();
const _selNp = document.getElementById("sel-proyecto-cfg");
if (_selNp) {
  if (!Array.from(_selNp.options).some(o => o.value === slug)) {
    const _oNp = document.createElement("option");
    _oNp.value = slug;
    _oNp.textContent = nombre.trim();
    _selNp.appendChild(_oNp);
  }
  _selNp.value = slug;
}
cargarFormulario(idActivo);
["cfg-empresa","cfg-ubicacion","cfg-wsp","cfg-maps","cfg-coords-maps","cfg-video-tour","cfg-titular","cfg-ruc","cfg-bcp","cfg-interbank","cfg-caja","cfg-yape","cfg-doc-sunarp","cfg-doc-hab","cfg-doc-plano","cfg-doc-contrato","cfg-promo-sep","cfg-promo-desc","cfg-tiempo-fin","cfg-meses-sin-interes","cfg-tasa-tea","cfg-badge-1","cfg-badge-2","cfg-badge-3","cfg-arch-svg","cfg-arch-pc","cfg-arch-movil"].forEach(idEl => {
  const el = document.getElementById(idEl);
  if (el) el.value = "";
});
const calImg = document.getElementById("cal-img-fondo");
const calSvg = document.getElementById("cal-img-svg");
if (calImg) { calImg.style.display = "none"; calImg.removeAttribute("src"); }
if (calSvg) { calSvg.style.display = "none"; calSvg.removeAttribute("src"); }
if (typeof renderizarMiniaturasGaleria === "function") renderizarMiniaturasGaleria();
if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
try { localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(listaProyectos)); } catch(_) {}
try {
  const _fbNp = (typeof window.obtenerUrlFirebaseSegura === "function" && window.obtenerUrlFirebaseSegura()) || ("https://proyectos-inmobiliarios-danilo-default-rtdb" + ".firebaseio.com");
  await fetch(_fbNp + "/inmobiliaria/" + encodeURIComponent(slug) + "/config.json", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: slug, nombreProyecto: nombre.trim(), nombreEmpresa: "", tipoInmueble: "Lote", creadoEn: Date.now() })
  }).catch(() => {});
} catch(_) {}
if (typeof guardarTodoSistema === "function") await guardarTodoSistema(true);
setEstado("✨ Nuevo proyecto 100% en blanco listo: " + nombre.trim(), "#38bdf8");
}
function setEstado(msg, color = "#4ade80") {
const el = document.getElementById("estado-guardado");
if (el) {
  el.textContent = "";
  el.title = String(msg || "Sincronizado");
  const esProceso = /guardando|sincronizando|optimizando|cargando/i.test(String(msg || ""));
  el.style.setProperty("width", "16px", "important");
  el.style.setProperty("height", "16px", "important");
  el.style.setProperty("padding", "0", "important");
  el.style.setProperty("font-size", "0", "important");
  el.style.setProperty("border-radius", "50%", "important");
  el.style.setProperty("background", esProceso ? "radial-gradient(circle at 35% 35%, #a7f3d0, #34d399 60%, #059669)" : "radial-gradient(circle at 35% 35%, #6ee7b7, #10b981 65%, #047857)", "important");
  el.style.setProperty("box-shadow", esProceso ? "0 0 16px #34d399, 0 0 28px rgba(52,211,153,0.9)" : "0 0 10px rgba(16,185,129,0.85), 0 0 20px rgba(16,185,129,0.45)", "important");
}
}
function cargarFormulario(id) {
const p = listaProyectos[id] || BASE_DEFAULT;
document.getElementById("cfg-empresa").value = p.nombreEmpresa || "";
try { const _le = p.logoEmpresa || localStorage.getItem("arcocasas_logo_emp_" + id) || ""; if (typeof window.actualizarVistaLogoEmpresa === "function") window.actualizarVistaLogoEmpresa(_le); } catch(_) {}
try {
  const bLocal = JSON.parse(localStorage.getItem("arcocasas_borrador_cfg_" + id) || "null");
  if (bLocal && typeof bLocal === "object") {
    delete bLocal.galeriaFotos;
    delete bLocal.inventarioLotes;
    Object.assign(p, bLocal);
  }
} catch(e) {}
document.getElementById("cfg-proyecto").value = p.nombreProyecto || "";
const _sCfg = document.getElementById("sel-proyecto-cfg");
if (_sCfg && p.nombreProyecto) {
  Array.from(_sCfg.options).forEach(o => { if (o.value === id) o.textContent = p.nombreProyecto; });
}
setTimeout(() => {
  try {
    try { localStorage.removeItem("arcocasas_dom_avanzada_" + id); } catch(_) {}
    const b64Logo = localStorage.getItem("arcocasas_logo_b64_" + id) || (p.logoEmpresa && p.logoEmpresa.startsWith("data:image") ? p.logoEmpresa : "");
    if (b64Logo) {
      window.__LOGO_DATA_URL_CFG = b64Logo;
      document.querySelectorAll("#box-preview-tema img, #prev-logo-img, #vista-previa-logo, .logo-preview-cfg img").forEach(img => { img.src = b64Logo; });
    }
    if (typeof actualizarVistaPrevia === "function") actualizarVistaPrevia();
    if (typeof actualizarMiniPreviewAsesor === "function") actualizarMiniPreviewAsesor();
  } catch(e) {}
}, 60);
if (document.getElementById("cfg-ubicacion")) document.getElementById("cfg-ubicacion").value = p.ubicacion || "";
document.getElementById("cfg-tipo-inmueble").value = p.tipoInmueble || "Lote";
window.GALERIA_ACTUAL_CFG = Array.isArray(p.galeriaFotos) ? [...p.galeriaFotos] : (p.galeriaFotos && typeof p.galeriaFotos === "object" ? Object.values(p.galeriaFotos).filter(Boolean) : []); if (typeof renderizarMiniaturasGaleria === "function") renderizarMiniaturasGaleria();
document.getElementById("cfg-wsp").value = p.numeroWhatsapp || "";
document.getElementById("cfg-maps").value = p.enlaceGoogleMaps || "";
if (document.getElementById("cfg-coords-maps")) document.getElementById("cfg-coords-maps").value = p.coordenadasMaps || "";
if (document.getElementById("cfg-video-tour")) document.getElementById("cfg-video-tour").value = p.urlVideoTour || p.enlaceVideo || "";
document.getElementById("cfg-pin-asesor").value = "2026";
document.getElementById("cfg-pin-gerente").value = "225522";
const fbLocal = localStorage.getItem("arcocasas_fb_url_" + id) || localStorage.getItem("arcocasas_fb_url_global") || "";
document.getElementById("cfg-firebase-url").value = p.urlFirebase || fbLocal || "";
document.getElementById("cfg-titular").value = p.titularCuenta || "";
document.getElementById("cfg-ruc").value = p.rucEmpresa || "";
document.getElementById("cfg-bcp").value = p.cuentaBCP || "";
document.getElementById("cfg-interbank").value = p.cuentaInterbank || "";
document.getElementById("cfg-caja").value = p.cuentaCajaHuancayo || "";
document.getElementById("cfg-yape").value = p.numeroYapePlin || "";
aplicarEstadoBancoUI("bcp", p.activoBCP !== false);
aplicarEstadoBancoUI("interbank", p.activoInterbank !== false);
aplicarEstadoBancoUI("caja", p.activoCaja !== false);
aplicarEstadoBancoUI("yape", p.activoYape !== false);
const _dlP = p.documentosLegales || {};
document.getElementById("cfg-doc-sunarp").value = p.docPartidaSunarp || _dlP.sunarp || p.docSunarp || "";
document.getElementById("cfg-doc-hab").value = p.docHabilitacionUrbana || _dlP.habilitacion || p.docHabilitacion || "";
document.getElementById("cfg-doc-plano").value = p.docPlanoPerimetrico || _dlP.planoPerimetrico || "";
document.getElementById("cfg-doc-contrato").value = p.docContratoSeparacion || _dlP.contratoSeparacion || p.docContrato || "";
document.getElementById("cfg-promo-sep").value = p.montoSeparacionPromo || 500;
document.getElementById("cfg-promo-desc").value = p.bonoDescuentoPromo || 5000;
if(document.getElementById("cfg-tiempo-fin")) document.getElementById("cfg-tiempo-fin").value = p.tiempoFinanciamientoMeses || 24;
aplicarEstadoReglaUI("promo-sep", p.activoSeparacionPromo !== false);
aplicarEstadoReglaUI("promo-desc", p.activoBonoDescuento !== false);
aplicarEstadoReglaUI("tiempo-fin", p.activoTiempoFinanciamiento !== false);
if(document.getElementById("cfg-modo-interes")) document.getElementById("cfg-modo-interes").value = p.modoInteres || (p.soloContado ? "solo_contado" : "sin_interes");
if(document.getElementById("cfg-meses-sin-interes")) document.getElementById("cfg-meses-sin-interes").value = p.mesesSinInteres ?? 12;
if(document.getElementById("cfg-tasa-tea")) document.getElementById("cfg-tasa-tea").value = p.tasaTea ?? 0;
if(typeof actualizarCamposInteresCfg === "function") actualizarCamposInteresCfg();
const est = p.estilos || {};
document.getElementById("cfg-logo-ruta").value = p.logoEmpresa || "logo.png";
const b64LogoOk = window.__LOGO_DATA_URL_CFG || localStorage.getItem("arcocasas_logo_b64_" + id) || "";
const rutaLogoPrev = (b64LogoOk && b64LogoOk.startsWith("data:image")) ? b64LogoOk : (p.logoEmpresa || "logo.png");
const elLogoPrev = document.getElementById("prev-logo-img");
if (elLogoPrev) {
  elLogoPrev.onerror = function(){ this.onerror = null; this.src = rutaLogoPrev.replace(/^.*[\\/]/, "") || "logo.png"; };
  elLogoPrev.src = (rutaLogoPrev.startsWith("http") || rutaLogoPrev.startsWith("data:") || !rutaLogoPrev.includes("/")) ? rutaLogoPrev : (RUTA_PROYECTO + rutaLogoPrev);
}
document.getElementById("cfg-col-primario").value = est.colorPrimario || "#0284c7";
document.getElementById("cfg-col-secundario").value = est.colorSecundario || "#16a34a";
document.getElementById("cfg-col-fondo").value = est.colorFondo || "#070d19";
document.getElementById("cfg-col-disp").value = est.colorDisponible || "#4ade80";
document.getElementById("cfg-col-sep").value = est.colorSeparado || "#facc15";
document.getElementById("cfg-col-vend").value = est.colorVendido || "#fb7185";
const _selF = document.getElementById("cfg-fuente"); const _valF =  est.fuente || "Montserrat, -apple-system, BlinkMacSystemFont, sans-serif";
document.getElementById("cfg-tamano-letra").value = est.tamanoLetra || "16px";
  document.getElementById("cfg-mostrar-filtros").value = est.mostrarFiltros ? "si" : "no";
const _esPrincipal = (id === "proyecto-principal");
document.getElementById("cfg-arch-svg").value = est.archivoPlanoSvg || (_esPrincipal ? "plano.svg" : "");
document.getElementById("cfg-arch-pc").value = est.archivoTerrenoPc || (_esPrincipal ? "terreno.jpg" : "");
document.getElementById("cfg-arch-movil").value = est.archivoTerrenoMovil || (_esPrincipal ? "terreno-movil.jpg" : "");
(async function hidratarFondosCalibrador() {
  try {
    let fPc = localStorage.getItem("arcocasas_fondo_pc_" + id) || p.fondoPc || "";
    let fMv = localStorage.getItem("arcocasas_fondo_movil_" + id) || p.fondoMovil || "";
    const fbU = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (p.urlFirebase || "")).trim().replace(/\/+$/, "");
    if ((!fPc || !fMv) && fbU && fbU.includes(".firebaseio.com")) {
      const ep = await fetch(fbU + "/inmobiliaria/" + id + "/estudio_plano.json?t=" + Date.now()).then(r => r.ok ? r.json() : null).catch(() => null);
      if (ep && typeof ep === "object") {
        if (!fPc && ep.fondoPc) { fPc = ep.fondoPc; try { localStorage.setItem("arcocasas_fondo_pc_" + id, fPc); } catch (_) {} }
        if (!fMv && ep.fondoMovil) { fMv = ep.fondoMovil; try { localStorage.setItem("arcocasas_fondo_movil_" + id, fMv); } catch (_) {} }
      }
    }
    if (fPc && fPc.startsWith("data:")) {
      urlsLocalesPlanos.pc = fPc;
      const elPc = document.getElementById("cfg-arch-pc");
      if (elPc) elPc.value = "✅ Fondo PC optimizado activo";
    }
    if (fMv && fMv.startsWith("data:")) {
      urlsLocalesPlanos.movil = fMv;
      const elMv = document.getElementById("cfg-arch-movil");
      if (elMv) elMv.value = "✅ Fondo Móvil optimizado activo";
    }
    if (typeof activarCalibradorCfg === "function") activarCalibradorCfg(typeof modoCalibradorActual !== "undefined" ? modoCalibradorActual : "pc");
  } catch (_) {}
})();
document.getElementById("cfg-cal-pc").value = est.calibracionPc || (id === "proyecto-principal" ? "translate(-482px, 116px) rotate(19deg) scale(0.42)" : "translate(0px, 0px) rotate(0deg) scale(1)");
document.getElementById("cfg-cal-movil").value = est.calibracionMovil || (id === "proyecto-principal" ? "translate(-73px, 22px) rotate(16deg) scale(1.75)" : "translate(0px, 0px) rotate(0deg) scale(1)");
const _chkUnif = document.getElementById("cfg-unificar-pc-movil");
if (_chkUnif) {
  _chkUnif.checked = est.unificarFondoCalibracion !== false;
  if (typeof alternarModoUnificadoCalibracion === "function") alternarModoUnificadoCalibracion(false);
}
const _g1Val = (est.garantia1 !== undefined ? est.garantia1 : p.garantia1);
const _g2Val = (est.garantia2 !== undefined ? est.garantia2 : p.garantia2);
const _g3Val = (est.garantia3 !== undefined ? est.garantia3 : p.garantia3);
document.getElementById("cfg-badge-1").value = _g1Val !== undefined ? _g1Val : (id === "proyecto-principal" ? "⚡💧 Servicios Básicos: Luz, Agua, Desagüe y Veredas" : "");
document.getElementById("cfg-badge-2").value = _g2Val !== undefined ? _g2Val : (id === "proyecto-principal" ? "📜 Inscrito en SUNARP" : "");
document.getElementById("cfg-badge-3").value = _g3Val !== undefined ? _g3Val : (id === "proyecto-principal" ? "🏘️ Habilitación Urbana" : "");
const blqCfg = leerJSONStorage("arcocasas_bloqueos_" + id, {});
const exCfg = JSON.parse(localStorage.getItem("arcocasas_excel_" + id) || "null");
if (Array.isArray(exCfg) && exCfg.length > 0) {
  exCfg.forEach(r => { if (blqCfg[r.id] && String(r.estado).toUpperCase() !== "VENDIDO") r.estado = "Separado"; });
  localStorage.setItem("arcocasas_excel_" + id, JSON.stringify(exCfg));
} else if (Array.isArray(p.inventarioLotes)) {
  p.inventarioLotes.forEach(r => { if (blqCfg[r.id] && String(r.estado).toUpperCase() !== "VENDIDO") r.estado = "Separado"; });
}
renderizarTablaExcel(id);
actualizarVistaPrevia();
}
function guardarFormularioEnMemoria() {
const lotes = leerTablaExcelDOM();
listaProyectos[idActivo] = {
nombreEmpresa: document.getElementById("cfg-empresa").value.trim(),
nombreProyecto: document.getElementById("cfg-proyecto").value.trim(),
ubicacion: (window.SeguridadXSS ? SeguridadXSS.limpiarTexto(document.getElementById("cfg-ubicacion")?.value || "", 180) : (document.getElementById("cfg-ubicacion")?.value || "").trim()),
tipoInmueble: document.getElementById("cfg-tipo-inmueble").value || "Lote",
galeriaFotos: Array.isArray(window.GALERIA_ACTUAL_CFG) ? window.GALERIA_ACTUAL_CFG : [],
coordenadasMaps: (document.getElementById("cfg-coords-maps")?.value || "").trim(),
urlVideoTour: (window.SeguridadXSS ? SeguridadXSS.sanitizarURL(document.getElementById("cfg-video-tour")?.value || "", false) : (document.getElementById("cfg-video-tour")?.value || "").trim()),
logoEmpresa: document.getElementById("cfg-logo-ruta").value.trim() || "logo.png",
pinAsesor: document.getElementById("cfg-pin-asesor").value.trim() || "2026",
pinGerente: document.getElementById("cfg-pin-gerente").value.trim() || "225522",
numeroWhatsapp: document.getElementById("cfg-wsp").value.trim(),
enlaceGoogleMaps: (window.SeguridadXSS ? SeguridadXSS.sanitizarURL(document.getElementById("cfg-maps").value.trim(), false) : document.getElementById("cfg-maps").value.trim()),
urlFirebase: (function(){ const u = document.getElementById("cfg-firebase-url").value.trim().replace(new RegExp("/+$"), ""); if(u){ localStorage.setItem("arcocasas_fb_url_" + idActivo, u); localStorage.setItem("arcocasas_fb_url_global", u); } return u; })(),
titularCuenta: document.getElementById("cfg-titular").value.trim(),
rucEmpresa: document.getElementById("cfg-ruc").value.trim(),
activoBCP: !document.getElementById("chk-bcp").classList.contains("off"),
activoInterbank: !document.getElementById("chk-interbank").classList.contains("off"),
activoCaja: !document.getElementById("chk-caja").classList.contains("off"),
activoYape: !document.getElementById("chk-yape").classList.contains("off"),
cuentaBCP: document.getElementById("cfg-bcp").value.trim(),
cuentaInterbank: document.getElementById("cfg-interbank").value.trim(),
cuentaCajaHuancayo: document.getElementById("cfg-caja").value.trim(),
numeroYapePlin: document.getElementById("cfg-yape").value.trim(),
docPartidaSunarp: document.getElementById("cfg-doc-sunarp").value.trim(),
docHabilitacionUrbana: document.getElementById("cfg-doc-hab").value.trim(),
docPlanoPerimetrico: document.getElementById("cfg-doc-plano").value.trim(),
docContratoSeparacion: document.getElementById("cfg-doc-contrato").value.trim(),
activoSeparacionPromo: !document.getElementById("chk-promo-sep").classList.contains("off"),
activoBonoDescuento: !document.getElementById("chk-promo-desc").classList.contains("off"),
activoTiempoFinanciamiento: !document.getElementById("chk-tiempo-fin").classList.contains("off"),
montoSeparacionPromo: Number(document.getElementById("cfg-promo-sep").value) || 500,
bonoDescuentoPromo: Number(document.getElementById("cfg-promo-desc").value) || 5000,
tiempoFinanciamientoMeses: Number(document.getElementById("cfg-tiempo-fin").value) || 24,
modoInteres: document.getElementById("cfg-modo-interes")?.value || "sin_interes",
soloContado: (document.getElementById("cfg-modo-interes")?.value === "solo_contado"),
mesesSinInteres: Number(document.getElementById("cfg-meses-sin-interes")?.value ?? 12),
tasaTea: Number(document.getElementById("cfg-tasa-tea")?.value ?? 0),
inventarioLotes: lotes,
estilos: {
colorPrimario: document.getElementById("cfg-col-primario").value,
colorSecundario: document.getElementById("cfg-col-secundario").value,
colorFondo: document.getElementById("cfg-col-fondo").value,
colorDisponible: document.getElementById("cfg-col-disp").value,
colorSeparado: document.getElementById("cfg-col-sep").value,
colorVendido: document.getElementById("cfg-col-vend").value,
fuente: document.getElementById("cfg-fuente").value,
tamanoLetra: document.getElementById("cfg-tamano-letra").value,
      mostrarFiltros: document.getElementById("cfg-mostrar-filtros").value === "si",
archivoPlanoSvg: document.getElementById("cfg-arch-svg").value.trim(),
archivoTerrenoPc: document.getElementById("cfg-arch-pc").value.trim(),
archivoTerrenoMovil: document.getElementById("cfg-arch-movil").value.trim(),
unificarFondoCalibracion: document.getElementById("cfg-unificar-pc-movil") ? Boolean(document.getElementById("cfg-unificar-pc-movil").checked) : true,
calibracionPc: document.getElementById("cfg-cal-pc").value.trim(),
calibracionMovil: document.getElementById("cfg-cal-movil").value.trim(),
garantia1: document.getElementById("cfg-badge-1").value.trim(),
garantia2: document.getElementById("cfg-badge-2").value.trim(),
garantia3: document.getElementById("cfg-badge-3").value.trim()
}
};
localStorage.setItem("arcocasas_excel_" + idActivo, JSON.stringify(lotes));
try {
  const b64Logo = window.__LOGO_DATA_URL_CFG || localStorage.getItem("arcocasas_logo_b64_" + idActivo) || "";
  if (b64Logo && b64Logo.startsWith("data:image")) listaProyectos[idActivo].logoEmpresa = b64Logo;
  const domSnap = {};
  document.querySelectorAll("input[id], select[id], textarea[id]").forEach(el => {
    if (el.type === "file" || el.type === "password") return;
    domSnap[el.id] = (el.type === "checkbox" || el.type === "radio") ? el.checked : el.value;
  });
  localStorage.setItem("arcocasas_borrador_cfg_" + idActivo, JSON.stringify(listaProyectos[idActivo]));
  localStorage.setItem("arcocasas_dom_avanzada_" + idActivo, JSON.stringify(domSnap));
} catch(e) {}
}

(function activarAutoGuardadoCamposCfg() {
  if (window.__autoGuardadoCfgActivo) return;
  window.__autoGuardadoCfgActivo = true;
  if (!document.getElementById("css-autoglow-cfg")) {
    const st = document.createElement("style");
    st.id = "css-autoglow-cfg";
    st.textContent = "@keyframes pulsoAutoVerdeCfg{0%,100%{box-shadow:0 0 10px rgba(34,197,94,0.55),0 0 0 0 rgba(34,197,94,0.45);}50%{box-shadow:0 0 22px rgba(34,197,94,0.92),0 0 0 6px rgba(34,197,94,0);}}#estado-guardado.auto-verde-brillante{display:inline-flex !important;align-items:center;gap:6px;background:linear-gradient(135deg,#15803d,#22c55e) !important;color:#ffffff !important;border:1.5px solid #86efac !important;border-radius:999px !important;padding:6px 14px !important;font-weight:800 !important;letter-spacing:0.01em;animation:pulsoAutoVerdeCfg 1.6s infinite ease-in-out !important;cursor:pointer;}";
    document.head.appendChild(st);
  }
  const aplicarEstiloAutoVerde = (texto, pulsando) => {
    const el = document.getElementById("estado-guardado");
    if (!el) return;
    el.innerText = texto;
    el.classList.add("auto-verde-brillante");
    el.style.animationDuration = pulsando ? "0.75s" : "2.1s";
    el.onclick = () => { if (typeof guardarTodoSistema === "function") guardarTodoSistema(false); };
  };
  let timerAuto = null;
  const disparar = (e) => {
    const t = e.target;
    if (!t || !t.id || t.type === "file" || t.id === "sel-proyecto-cfg") return;
    if (typeof guardarFormularioEnMemoria === "function") guardarFormularioEnMemoria();
    aplicarEstiloAutoVerde("🟢 Autoguardando cambios...", true);
    clearTimeout(timerAuto);
    timerAuto = setTimeout(async () => {
      if (typeof guardarTodoSistema === "function") {
        try { await guardarTodoSistema(true); } catch (_) {}
      }
      aplicarEstiloAutoVerde("🟢 Guardado automático en nube", false);
    }, 1100);
  };
  document.addEventListener("input", disparar, true);
  document.addEventListener("change", disparar, true);
})();
function generarTextoArchivoJS() {
guardarFormularioEnMemoria();
const principal = listaProyectos[idActivo];
return [
"// CONFIGURACIÓN MAESTRA MULTI-PROYECTO",
"const PROYECTO = " + JSON.stringify(principal, null, 2) + ";",
"",
"const PROYECTOS = " + JSON.stringify(listaProyectos, null, 2) + ";"
].join(String.fromCharCode(10));
}
async function guardarTodoSistema(silencioso = false) {
  try {
    const _pidDirecto = (typeof idActivo !== "undefined" && idActivo) ? idActivo : "proyecto-principal";
    const _mIntD = document.getElementById("cfg-modo-interes")?.value || "sin_interes";
    const _payloadD = {
      modoInteres: _mIntD,
      soloContado: (_mIntD === "solo_contado"),
      tasaTea: Number(document.getElementById("cfg-tasa-tea")?.value) || 0,
      activoSeparacionPromo: document.getElementById("chk-promo-sep") ? !document.getElementById("chk-promo-sep").classList.contains("off") : true,
      montoSeparacionPromo: Number(document.getElementById("cfg-promo-sep")?.value) || 0,
      activoBonoDescuento: document.getElementById("chk-promo-desc") ? !document.getElementById("chk-promo-desc").classList.contains("off") : false,
      bonoDescuentoPromo: Number(document.getElementById("cfg-promo-desc")?.value) || 0,
      activoTiempoFinanciamiento: document.getElementById("chk-tiempo-fin") ? !document.getElementById("chk-tiempo-fin").classList.contains("off") : false,
      tiempoFinanciamientoMeses: Number(document.getElementById("cfg-tiempo-fin")?.value) || 24,
      nombreEmpresa: (document.getElementById("cfg-empresa")?.value || "").trim(),
      nombreProyecto: (document.getElementById("cfg-proyecto")?.value || "").trim(),
      ubicacion: (document.getElementById("cfg-ubicacion")?.value || "").trim(),
      tipoInmueble: (document.getElementById("cfg-tipo-inmueble")?.value || "Lote").trim(),
      numeroWhatsapp: (document.getElementById("cfg-wsp")?.value || "").trim(),
      enlaceGoogleMaps: (document.getElementById("cfg-maps")?.value || "").trim(),
      coordenadasMaps: (document.getElementById("cfg-coords-maps")?.value || "").trim(),
      urlVideoTour: (document.getElementById("cfg-video-tour")?.value || "").trim(),
      titularCuenta: (document.getElementById("cfg-titular")?.value || "").trim(),
      rucEmpresa: (document.getElementById("cfg-ruc")?.value || "").trim(),
      cuentaBCP: (document.getElementById("cfg-bcp")?.value || "").trim(),
      cuentaInterbank: (document.getElementById("cfg-interbank")?.value || "").trim(),
      cuentaCajaHuancayo: (document.getElementById("cfg-caja")?.value || "").trim(),
      numeroYapePlin: (document.getElementById("cfg-yape")?.value || "").trim(),
      activoBCP: document.getElementById("chk-bcp") ? !document.getElementById("chk-bcp").classList.contains("off") : true,
      activoInterbank: document.getElementById("chk-interbank") ? !document.getElementById("chk-interbank").classList.contains("off") : true,
      activoCaja: document.getElementById("chk-caja") ? !document.getElementById("chk-caja").classList.contains("off") : true,
      activoYape: document.getElementById("chk-yape") ? !document.getElementById("chk-yape").classList.contains("off") : true,
      docPartidaSunarp: (document.getElementById("cfg-doc-sunarp")?.value || "").trim(),
      docHabilitacionUrbana: (document.getElementById("cfg-doc-hab")?.value || "").trim(),
      docPlanoPerimetrico: (document.getElementById("cfg-doc-plano")?.value || "").trim(),
      docContratoSeparacion: (document.getElementById("cfg-doc-contrato")?.value || "").trim(),
      documentosLegales: {
        sunarp: (document.getElementById("cfg-doc-sunarp")?.value || "").trim(),
        habilitacion: (document.getElementById("cfg-doc-hab")?.value || "").trim(),
        planoPerimetrico: (document.getElementById("cfg-doc-plano")?.value || "").trim(),
        contratoSeparacion: (document.getElementById("cfg-doc-contrato")?.value || "").trim()
      },
      garantia1: (document.getElementById("cfg-badge-1")?.value || "").trim(),
      garantia2: (document.getElementById("cfg-badge-2")?.value || "").trim(),
      garantia3: (document.getElementById("cfg-badge-3")?.value || "").trim(),
      galeriaFotos: Array.isArray(window.GALERIA_ACTUAL_CFG) ? window.GALERIA_ACTUAL_CFG : [],
      inventarioLotes: (typeof leerTablaExcelDOM === "function") ? leerTablaExcelDOM() : [],
      fondoPc: (urlsLocalesPlanos.pc || (listaProyectos[_pidDirecto] && listaProyectos[_pidDirecto].fondoPc) || ""),
      fondoMovil: (urlsLocalesPlanos.movil || (listaProyectos[_pidDirecto] && listaProyectos[_pidDirecto].fondoMovil) || ""),
      svgPlano: ((listaProyectos[_pidDirecto] && listaProyectos[_pidDirecto].svgPlano) || localStorage.getItem("arcocasas_svg_local_" + _pidDirecto) || ""),
      estilos: {
        colorPrimario: document.getElementById("cfg-col-primario")?.value || "#0B1F3A",
        colorSecundario: document.getElementById("cfg-col-secundario")?.value || "#D4AF37",
        colorFondo: document.getElementById("cfg-col-fondo")?.value || "#FAF8F5",
        colorDisponible: document.getElementById("cfg-col-disp")?.value || "#16a34a",
        colorSeparado: document.getElementById("cfg-col-sep")?.value || "#d97706",
        colorVendido: document.getElementById("cfg-col-vend")?.value || "#dc2626",
        fuente: document.getElementById("cfg-fuente")?.value || "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif",
        tamanoLetra: document.getElementById("cfg-tamano-letra")?.value || "16px",
        mostrarFiltros: (document.getElementById("cfg-mostrar-filtros")?.value === "si"),
        archivoPlanoSvg: (document.getElementById("cfg-arch-svg")?.value || "").trim() || ((urlsLocalesPlanos.svg || (listaProyectos[_pidDirecto] && listaProyectos[_pidDirecto].svgPlano)) ? "plano-vinculado.svg" : ""),
        archivoTerrenoPc: (document.getElementById("cfg-arch-pc")?.value || "").trim() || ((urlsLocalesPlanos.pc || (listaProyectos[_pidDirecto] && listaProyectos[_pidDirecto].fondoPc)) ? "fondo-pc-vinculado.jpg" : ""),
        archivoTerrenoMovil: (document.getElementById("cfg-arch-movil")?.value || "").trim() || ((urlsLocalesPlanos.movil || (listaProyectos[_pidDirecto] && listaProyectos[_pidDirecto].fondoMovil)) ? "fondo-movil-vinculado.jpg" : ""),
        unificarFondoCalibracion: document.getElementById("cfg-unificar-pc-movil") ? Boolean(document.getElementById("cfg-unificar-pc-movil").checked) : true,
        calibracionPc: (document.getElementById("cfg-cal-pc")?.value || "translate(0px, 0px) rotate(0deg) scale(1)").trim(),
        calibracionMovil: (document.getElementById("cfg-cal-movil")?.value || "translate(0px, 0px) rotate(0deg) scale(1)").trim(),
        garantia1: (document.getElementById("cfg-badge-1")?.value || "").trim(),
        garantia2: (document.getElementById("cfg-badge-2")?.value || "").trim(),
        garantia3: (document.getElementById("cfg-badge-3")?.value || "").trim()
      }
    };
    await fetch("https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com/inmobiliaria/" + _pidDirecto + "/config.json", { method: "PATCH", body: JSON.stringify(_payloadD) });
  } catch (_) {}
const contenido = generarTextoArchivoJS();
const proy = listaProyectos[idActivo] || (listaProyectos[idActivo] = { id: idActivo });
if (proy) {
  if (document.getElementById("chk-promo-sep")) proy.activoSeparacionPromo = !document.getElementById("chk-promo-sep").classList.contains("off");
  if (document.getElementById("cfg-promo-sep")) proy.montoSeparacionPromo = Number(document.getElementById("cfg-promo-sep").value) || 0;
  if (document.getElementById("chk-promo-desc")) proy.activoBonoDescuento = !document.getElementById("chk-promo-desc").classList.contains("off");
  if (document.getElementById("cfg-promo-desc")) proy.bonoDescuentoPromo = Number(document.getElementById("cfg-promo-desc").value) || 0;
  if (document.getElementById("chk-tiempo-fin")) proy.activoTiempoFinanciamiento = !document.getElementById("chk-tiempo-fin").classList.contains("off");
  if (document.getElementById("cfg-tiempo-fin")) proy.tiempoFinanciamientoMeses = Number(document.getElementById("cfg-tiempo-fin").value) || 24;
  if (document.getElementById("cfg-modo-interes")) { proy.modoInteres = document.getElementById("cfg-modo-interes").value; proy.soloContado = (proy.modoInteres === "solo_contado"); }
  try { const _laC = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}"); _laC[idActivo] = Object.assign({}, _laC[idActivo] || {}, proy); localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(_laC)); } catch (_) {}
}
let guardadoDisco = false;
try {
const listaIdx = Object.keys(listaProyectos).map(k => ({
  id: k,
  carpeta: "proyectos/" + k,
  nombre: (listaProyectos[k] && listaProyectos[k].nombreProyecto) ? listaProyectos[k].nombreProyecto : k
}));
const defId = (listaIdx.length > 0) ? listaIdx[0].id : "";
  const indiceContenido = "const LISTA_SUBPROYECTOS = " + JSON.stringify(listaIdx, null, 2) + ";\nconst PROYECTO_DEFECTO = " + JSON.stringify(defId) + ";\n";
if (!location.hostname.endsWith("github.io")) { const res = await fetch("/api/guardar-config", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    contenido: contenido,
    rutaArchivo: "proyectos/" + idActivo + "/CONFIGURACION.js",
    indiceContenido: indiceContenido
  })
});
if (res.ok) guardadoDisco = true; }
} catch (e) {}
let guardadoNube = false;
if ((!proy.urlFirebase || proy.urlFirebase === "")) proy.urlFirebase = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
if (typeof window.PROYECTO === "object" && window.PROYECTO) { window.PROYECTO.id = idActivo; window.PROYECTO.urlFirebase = proy.urlFirebase; }
if (proy.urlFirebase && typeof NubeInmobiliaria !== "undefined") {
const mapaLotes = {};
(proy.inventarioLotes || []).forEach(it => { mapaLotes[it.id] = it; });
guardadoNube = await NubeInmobiliaria.subirDatos("lotes", mapaLotes, proy.urlFirebase);
    await NubeInmobiliaria.subirDatos("config", {
      nombreEmpresa: proy.nombreEmpresa,
      logoEmpresa: (proy.logoEmpresa || localStorage.getItem("arcocasas_logo_emp_" + idActivo) || ""),
      nombreProyecto: proy.nombreProyecto,
      tipoInmueble: proy.tipoInmueble || "Lote",
      modoInteres: proy.modoInteres || "sin_intereses",
      soloContado: (proy.modoInteres === "solo_contado" || proy.soloContado === true),
      tasaTea: Number(proy.tasaTea) || 0,
      activoSeparacionPromo: (proy.activoSeparacionPromo !== false),
      montoSeparacionPromo: Number(proy.montoSeparacionPromo ?? 500),
      activoBonoDescuento: (proy.activoBonoDescuento !== false),
      bonoDescuentoPromo: Number(proy.bonoDescuentoPromo ?? 5000),
      activoTiempoFinanciamiento: (proy.activoTiempoFinanciamiento !== false),
      tiempoFinanciamientoMeses: Number(proy.tiempoFinanciamientoMeses ?? 24),
      galeriaFotos: Array.isArray(proy.galeriaFotos) ? proy.galeriaFotos : [],
      numeroWhatsapp: proy.numeroWhatsapp,
      enlaceGoogleMaps: proy.enlaceGoogleMaps,
      mostrarFiltros: Boolean(proy.estilos && proy.estilos.mostrarFiltros),
      estilos: proy.estilos || {},
      garantia1: (proy.estilos && proy.estilos.garantia1) || "",
      garantia2: (proy.estilos && proy.estilos.garantia2) || "",
      garantia3: (proy.estilos && proy.estilos.garantia3) || "",
      publicado: true
    }, proy.urlFirebase);
    try {
      const _fbSeg = ((typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : proy.urlFirebase) || "").replace(/\/+$/, "");
      const _fbOk = (_fbSeg && _fbSeg.includes(".firebaseio.com") && !_fbSeg.replace("https://","").startsWith("firebaseio.com")) ? _fbSeg : "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
      const _uDir = _fbOk + "/inmobiliaria/" + idActivo + "/config.json";
      await fetch(_uDir, { method: "PATCH", body: JSON.stringify({
        modoInteres: proy.modoInteres || "sin_intereses",
        soloContado: (proy.modoInteres === "solo_contado" || proy.soloContado === true),
        tasaTea: Number(proy.tasaTea) || 0,
        activoSeparacionPromo: (proy.activoSeparacionPromo !== false),
        montoSeparacionPromo: Number(proy.montoSeparacionPromo ?? 500),
        activoBonoDescuento: (proy.activoBonoDescuento !== false),
        bonoDescuentoPromo: Number(proy.bonoDescuentoPromo ?? 5000),
        activoTiempoFinanciamiento: (proy.activoTiempoFinanciamiento !== false),
        tiempoFinanciamientoMeses: Number(proy.tiempoFinanciamientoMeses ?? 24)
      }) });
    } catch (_) {}
    const _fPcReal = urlsLocalesPlanos.pc || localStorage.getItem("arcocasas_fondo_pc_" + idActivo) || proy.fondoPc || "";
    const _fMvReal = urlsLocalesPlanos.movil || localStorage.getItem("arcocasas_fondo_movil_" + idActivo) || proy.fondoMovil || "";
    if (_fPcReal) proy.fondoPc = _fPcReal;
    if (_fMvReal) proy.fondoMovil = _fMvReal;
    let _svgReal = proy.svgPlano || localStorage.getItem("arcocasas_svg_local_" + idActivo) || "";
    if (!_svgReal && typeof urlsLocalesPlanos !== "undefined" && urlsLocalesPlanos.svg && urlsLocalesPlanos.svg.startsWith("data:image/svg+xml")) {
      try { _svgReal = decodeURIComponent(urlsLocalesPlanos.svg.split(",").slice(1).join(",")); } catch (_) {}
    }
    const _calPcReal = (document.getElementById("cfg-cal-pc")?.value || (proy.estilos && proy.estilos.calibracionPc) || "").trim();
    const _calMvReal = (document.getElementById("cfg-cal-movil")?.value || (proy.estilos && proy.estilos.calibracionMovil) || "").trim();
    if (_svgReal) proy.svgPlano = _svgReal;
    proy.estilos = proy.estilos || {};
    if (_calPcReal) proy.estilos.calibracionPc = _calPcReal;
    if (_calMvReal) proy.estilos.calibracionMovil = _calMvReal;
    await NubeInmobiliaria.subirDatos("estudio_plano", {
      fondoPc: _fPcReal,
      fondoMovil: _fMvReal,
      svgPlano: _svgReal,
      calibracionPc: _calPcReal,
      calibracionMovil: _calMvReal,
      lotes: proy.inventarioLotes || []
    }, proy.urlFirebase);
}
if (guardadoDisco && guardadoNube) {
setEstado("✅ Guardado en carpeta local y sincronizado en Firebase");
if (!silencioso) alert("✅ ¡Guardado en disco y sincronizado en Firebase! Recarga el Plano del Cliente (Cmd+R).");
} else if (guardadoDisco) {
setEstado("✅ Guardado directo en CONFIGURACION.js (servidor local activo)");
if (!silencioso) alert("✅ ¡Guardado directo en CONFIGURACION.js! Recarga el Plano del Cliente (Cmd+R) para ver la calibración.");
} else if (guardadoNube) {
setEstado("☁️ Sincronizado en Firebase (Descarga CONFIGURACION.js si estás en GitHub)");
} else {
descargarConfiguracionJS();
}
}
function descargarConfiguracionJS() {
  const proyAct = listaProyectos[idActivo] || {};
  const nomReal = (document.getElementById("cfg-nombre-proyecto")?.value || proyAct.nombreProyecto || idActivo || "proyecto-principal").trim();
  const slugReal = nomReal.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "proyecto-principal";
  const contenido = generarTextoArchivoJS();
  const blob = new Blob([contenido], { type: "application/javascript;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "CONFIGURACION.js";
  a.click();
  const listaIdx = Object.entries(listaProyectos || {}).map(([k, v]) => {
    const n = (k === idActivo ? nomReal : (v.nombreProyecto || k)).trim();
    const s = n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || k;
    return { id: s, nombre: n, carpeta: "proyectos/" + s };
  });
  if (!listaIdx.length) listaIdx.push({ id: slugReal, nombre: nomReal, carpeta: "proyectos/" + slugReal });
  const idxTxt = "const LISTA_SUBPROYECTOS = " + JSON.stringify(listaIdx, null, 2) + ";\n";
  setTimeout(() => {
    const a2 = document.createElement("a");
    a2.href = URL.createObjectURL(new Blob([idxTxt], { type: "application/javascript;charset=utf-8;" }));
    a2.download = "PROYECTOS_INDEX.js";
    a2.click();
  }, 350);
  setEstado("✅ Descargados CONFIGURACION.js (para carpeta proyectos/" + slugReal + "/) y PROYECTOS_INDEX.js");
}
async function probarConexionFirebase() {
const url = document.getElementById("cfg-firebase-url").value.trim().replace(new RegExp("/+$"), "");
if (!url.startsWith("http")) return alert("Ingresa una URL válida de Firebase (ej. firebaseio.com)");
setEstado("⏳ Probando conexión con Firebase...", "#facc15");
try {
const _pidTest = (typeof idActivo !== "undefined" && idActivo) ? idActivo : "proyecto-principal";
const res = await fetch(url + "/inmobiliaria/" + encodeURIComponent(_pidTest) + "/config.json?shallow=true");
if (res.ok) {
setEstado("✅ Conexión exitosa con Firebase Realtime Database");
alert("✅ ¡Conexión exitosa con Firebase!");
} else {
setEstado("❌ Error de permisos o URL en Firebase (" + res.status + ")", "#fb7185");
alert("Error HTTP " + res.status + ". Verifica las reglas de lectura/escritura en Firebase.");
}
} catch (e) {
setEstado("❌ No se pudo conectar a Firebase", "#fb7185");
alert("No se pudo conectar. Revisa tu conexión a internet o la URL.");
}
}
async function subirLotesANube() {
guardarFormularioEnMemoria();
const proy = listaProyectos[idActivo] || (listaProyectos[idActivo] = { id: idActivo });
if (!proy.urlFirebase) return alert("Primero pega la URL de Firebase Realtime Database.");
const mapaLotes = {};
(proy.inventarioLotes || []).forEach(it => { mapaLotes[it.id] = it; });
setEstado("⏳ Subiendo lotes a Firebase...", "#facc15");
const ok = await NubeInmobiliaria.subirDatos("lotes", mapaLotes, proy.urlFirebase);
if (ok) setEstado("☁️ Lotes sincronizados en Firebase correctamente");
else setEstado("❌ Error subiendo lotes a Firebase", "#fb7185");
}
function comprimirImagenLogoAuto(dataUrl, maxSide, cb) {
  const img = new Image();
  img.onload = () => {
    const esc = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round((img.width || 1) * esc));
    c.height = Math.max(1, Math.round((img.height || 1) * esc));
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, c.width, c.height);
    cb(c.toDataURL("image/png"));
  };
  img.onerror = () => cb(dataUrl);
  img.src = dataUrl;
}
function previsualizarLogoLocal(input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];
  const inpRuta = document.getElementById("cfg-logo-ruta");
  if (inpRuta) inpRuta.value = file.name;
  const pid = (typeof idActivo !== "undefined" && idActivo) ? idActivo : "default";
  const reader = new FileReader();
  reader.onload = e => {
    comprimirImagenLogoAuto(e.target.result, 360, (b64Ok) => {
      window.__LOGO_DATA_URL_CFG = b64Ok;
      try { localStorage.setItem("arcocasas_logo_b64_" + pid, b64Ok); } catch (_) {}
      const imgPrev = document.getElementById("prev-logo-img");
      if (imgPrev) imgPrev.src = b64Ok;
      if (typeof actualizarVistaPrevia === "function") actualizarVistaPrevia();
    });
  };
  reader.readAsDataURL(file);
}

function actualizarVistaPrevia() {
const box = document.getElementById("box-preview-tema");
const btn = document.getElementById("prev-btn-muestra");
const cPrim = document.getElementById("cfg-col-primario").value;
const cSec = document.getElementById("cfg-col-secundario").value;
const cFon = document.getElementById("cfg-col-fondo").value;
const fuente = document.getElementById("cfg-fuente").value;
box.style.background = cFon;
box.style.borderColor = cPrim;
box.style.fontFamily = fuente;
btn.style.background = "linear-gradient(135deg, " + cPrim + ", " + cSec + ")";
document.getElementById("prev-emp-txt").innerText = document.getElementById("cfg-empresa").value || "Inmobiliaria";
document.getElementById("prev-proy-txt").innerText = document.getElementById("cfg-proyecto").value || "Proyecto";
const b64Prev = window.__LOGO_DATA_URL_CFG || localStorage.getItem("arcocasas_logo_b64_" + (typeof idActivo !== "undefined" ? idActivo : "default")) || "";
if (b64Prev && b64Prev.startsWith("data:image")) {
  const imgPrev = document.getElementById("prev-logo-img") || document.querySelector("#box-preview-tema img");
  if (imgPrev) imgPrev.src = b64Prev;
}
}
async function cargarArchivoPlano(input, inputTextoId, tipo) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];
  const inpTxt = document.getElementById(inputTextoId);
  if (inpTxt) inpTxt.value = file.name;
  const pid = (typeof idActivo !== "undefined" && idActivo) ? idActivo : "proyecto-ejemplo-1";
  if (tipo === "svg") {
    const rawSvg = await file.text();
    const limpio = window.SeguridadXSS ? SeguridadXSS.sanitizarSVG(rawSvg) : rawSvg;
    urlsLocalesPlanos.svg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(limpio);
    if (typeof listaProyectos !== "undefined" && listaProyectos[pid]) listaProyectos[pid].svgPlano = limpio;
    try { localStorage.setItem("arcocasas_svg_local_" + pid, limpio); } catch (_) {}
    const _fmGuardado = localStorage.getItem("arcocasas_fondo_movil_" + (typeof idActivo !== "undefined" ? idActivo : "proyecto-ejemplo-1"));
  if (_fmGuardado && _fmGuardado.startsWith("data:")) urlsLocalesPlanos.movil = _fmGuardado;
  if (typeof activarCalibradorCfg === "function") activarCalibradorCfg(typeof modoCalibradorActual !== "undefined" ? modoCalibradorActual : "pc");
  if (typeof guardarTodoSistema === "function") guardarTodoSistema(true);
    return;
  }
  const b64 = await new Promise(res => {
    const fr = new FileReader();
    fr.onload = e => {
      const img = new Image();
      img.onload = () => {
        const maxW = tipo === "movil" ? 800 : 1376;
        const maxH = tipo === "movil" ? 1200 : 768;
        const esc = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.round(img.width * esc);
        const h = Math.round(img.height * esc);
        const cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        const ctx = cv.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, w, h);
        res(cv.toDataURL("image/jpeg", 0.88));
      };
      img.onerror = () => res(e.target.result);
      img.src = e.target.result;
    };
    fr.readAsDataURL(file);
  });
  urlsLocalesPlanos[tipo] = b64;
  try { localStorage.setItem("arcocasas_fondo_" + tipo + "_" + pid, b64); } catch (_) {}
  if (typeof listaProyectos !== "undefined" && listaProyectos[pid]) {
    if (tipo === "pc") listaProyectos[pid].fondoPc = b64;
    if (tipo === "movil") {
      listaProyectos[pid].fondoMovil = b64;
      window.__FONDO_MOVIL_FIJO_MANUAL = true;
      const fbM = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (localStorage.getItem("arcocasas_firebase_url") || "")).replace(/\/+$/, "");
      if (fbM && fbM.includes(".firebaseio.com")) {
        fetch(`${fbM}/inmobiliaria/${pid}/config/fondoMovil.json`, { method: "PUT", body: JSON.stringify(b64) }).catch(() => {});
      }
    }
  }
  if (tipo === "pc") {
    ESTUDIO_BG_DATAURL = b64;
    const im = new Image(); im.onload = () => { ESTUDIO_BG_IMG = im; if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano(); }; im.src = b64;
  }
  if (typeof activarCalibradorCfg === "function") activarCalibradorCfg(tipo);
}
function alternarModoUnificadoCalibracion(autoGuardar = false) {
  const chk = document.getElementById("cfg-unificar-pc-movil");
  const unificado = chk ? Boolean(chk.checked) : true;
  const banner = document.getElementById("banner-unificar-cal");
  if (banner) {
    banner.style.setProperty("background", unificado ? "#eff6ff" : "#fffbeb", "important");
    banner.style.setProperty("border-color", unificado ? "#2563eb" : "#d97706", "important");
  }
  const lbl = document.getElementById("lbl-estado-unificado");
  if (lbl) {
    lbl.textContent = unificado
      ? "Activo: Smartphone usa el mismo mapa y calibración de PC"
      : "Desactivado: Puedes subir fondo vertical 800×1200 y calibrar móvil aparte";
    lbl.style.setProperty("color", unificado ? "#1d4ed8" : "#b45309", "important");
  }
  ["wrap-campo-fondo-movil", "wrap-campo-cal-movil", "btn-calibrar-movil"].forEach(idWrap => {
    const el = document.getElementById(idWrap);
    if (el) {
      el.style.opacity = unificado ? "0.42" : "1";
      el.style.pointerEvents = unificado ? "none" : "auto";
    }
  });
  if (unificado && typeof modoCalibradorActual !== "undefined" && modoCalibradorActual === "movil") {
    const visor = document.getElementById("visor-calibrador-cfg");
    if (visor && visor.style.display !== "none" && typeof activarCalibradorCfg === "function") {
      activarCalibradorCfg("pc");
    }
  }
  if (autoGuardar && typeof guardarTodoSistema === "function") {
    guardarTodoSistema(true);
  }
}
window.alternarModoUnificadoCalibracion = alternarModoUnificadoCalibracion;

function activarCalibradorCfg(modo) {
if (modo === "movil" && document.getElementById("cfg-unificar-pc-movil")?.checked) modo = "pc";
modoCalibradorActual = modo;
const visor = document.getElementById("visor-calibrador-cfg");
const lienzo = document.getElementById("cal-lienzo");
const imgFondo = document.getElementById("cal-img-fondo");
const imgSvg = document.getElementById("cal-img-svg");
visor.style.display = "block";
document.getElementById("cal-cfg-titulo").innerText = modo === "pc"
? "🎯 Calibrador PC (1376 × 768) — Vista Escritorio"
: "🎯 Calibrador Móvil (800 × 1200) — Vista Celular";
const idProyCal = (typeof idActivo !== "undefined" && idActivo) ? idActivo : (document.getElementById("sel-proyecto-cfg")?.value || "proyecto-ejemplo-1");
const prefijoProy = "proyectos/" + idProyCal + "/";
const resolverRutaProy = (val, def) => {
  const v = (val || def).trim();
  if (v.startsWith("data:") || v.startsWith("http") || v.startsWith("proyectos/")) return v;
  return prefijoProy + v + "?v=" + Date.now();
};
imgFondo.onerror = () => { imgFondo.style.display = "none"; };
let _srcFondoCal = "";
if (modo === "pc") {
const wrap = document.getElementById("cal-wrapper"); if (wrap) { wrap.style.width = (1376 * 0.55) + "px"; wrap.style.height = (768 * 0.55) + "px"; } lienzo.style.width = "1376px"; lienzo.style.height = "768px"; lienzo.style.transform = "scale(0.55)";
const _valPcCal = (document.getElementById("cfg-arch-pc").value || "").trim();
const _nomPcLimpio = (_valPcCal && !_valPcCal.includes("✅")) ? _valPcCal : "";
_srcFondoCal = urlsLocalesPlanos.pc || localStorage.getItem("arcocasas_fondo_pc_" + idActivo) || (typeof listaProyectos !== "undefined" && listaProyectos[idActivo]?.fondoPc) || (typeof ESTUDIO_BG_DATAURL !== "undefined" && ESTUDIO_BG_DATAURL) || localStorage.getItem("arcocasas_bg_local_" + idActivo) || (_nomPcLimpio ? resolverRutaProy(_nomPcLimpio, "") : "");
} else {
const wrap = document.getElementById("cal-wrapper"); if (wrap) { wrap.style.width = (800 * 0.45) + "px"; wrap.style.height = (1200 * 0.45) + "px"; } lienzo.style.width = "800px"; lienzo.style.height = "1200px"; lienzo.style.transform = "scale(0.45)";
const _valMovCal = (document.getElementById("cfg-arch-movil").value || "").trim();
const _nomMovLimpio = (_valMovCal && !_valMovCal.includes("✅")) ? _valMovCal : "";
_srcFondoCal = urlsLocalesPlanos.movil || localStorage.getItem("arcocasas_fondo_movil_" + idActivo) || (typeof listaProyectos !== "undefined" && listaProyectos[idActivo]?.fondoMovil) || (_nomMovLimpio ? resolverRutaProy(_nomMovLimpio, "") : "");
}
if (_srcFondoCal) { imgFondo.style.display = "block"; imgFondo.src = _srcFondoCal; } else { imgFondo.style.display = "none"; imgFondo.removeAttribute("src"); }
const _svgGuardado = urlsLocalesPlanos.svg
  || (typeof listaProyectos !== "undefined" && listaProyectos[idActivo] && listaProyectos[idActivo].svgPlano ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(listaProyectos[idActivo].svgPlano) : "")
  || (localStorage.getItem("arcocasas_svg_local_" + idActivo) ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(localStorage.getItem("arcocasas_svg_local_" + idActivo)) : "");
const _valSvg = (document.getElementById("cfg-arch-svg").value || "").trim();
const rutaSvg = _svgGuardado || (_valSvg ? resolverRutaProy(_valSvg, "") : "");
if (!rutaSvg) { imgSvg.innerHTML = ""; imgSvg.style.display = "none"; } else if (rutaSvg.startsWith("data:image/svg+xml")) {
  try {
    const rawDec = decodeURIComponent(rutaSvg.split(",").slice(1).join(","));
    imgSvg.style.display = "block";
    imgSvg.innerHTML = rawDec.replace(/<\?xml.*?\?>/g, "").trim();
    const sEl = imgSvg.querySelector("svg");
    if (sEl) {
      if (!sEl.getAttribute("viewBox")) {
        sEl.setAttribute("viewBox", "0 0 " + (parseFloat(sEl.getAttribute("width")) || 1376) + " " + (parseFloat(sEl.getAttribute("height")) || 768));
      }
      sEl.removeAttribute("width");
      sEl.removeAttribute("height");
      sEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
      sEl.style.width = "100%";
      sEl.style.height = "100%";
      sEl.style.display = "block";
    }
  } catch(_) {}
} else fetch(rutaSvg).then(function(r) { if (!r.ok) throw new Error("SVG no encontrado"); return r.text(); }).then(function(txt) {
  if (!txt.includes("<svg")) { imgSvg.innerHTML = ""; imgSvg.style.display = "none"; return; }
  imgSvg.style.display = "block";
  imgSvg.innerHTML = txt.replace(/<\?xml.*?\?>/g, "").trim();
  const sEl = imgSvg.querySelector("svg");
  if (sEl) {
    if (!sEl.getAttribute("viewBox")) {
      sEl.setAttribute("viewBox", "0 0 " + (parseFloat(sEl.getAttribute("width")) || 800) + " " + (parseFloat(sEl.getAttribute("height")) || 600));
    }
    sEl.removeAttribute("width");
    sEl.removeAttribute("height");
    sEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
    sEl.style.width = "100%";
    sEl.style.height = "100%";
  }
});
const valActual = document.getElementById(modo === "pc" ? "cfg-cal-pc" : "cfg-cal-movil").value;
const m = valActual.match(/translate\(([-0-9.]+)px,\s*([-0-9.]+)px\)\s*rotate\(([-0-9.]+)deg\)\s*scale\(([-0-9.]+)\)/);
document.getElementById("cal-num-x").value = m ? m[1] : (modo === "pc" ? "0" : "0");
document.getElementById("cal-num-y").value = m ? m[2] : (modo === "pc" ? "0" : "0");
document.getElementById("cal-num-r").value = m ? m[3] : "0";
document.getElementById("cal-num-s").value = m ? m[4] : "1";
actualizarTransformCal(false);
}
let _timerAutoSaveCal = null;
function actualizarTransformCal(autoGuardar = true) {
const x = document.getElementById("cal-num-x").value;
const y = document.getElementById("cal-num-y").value;
const r = document.getElementById("cal-num-r").value;
const s = document.getElementById("cal-num-s").value;
const tr = "translate(" + x + "px, " + y + "px) rotate(" + r + "deg) scale(" + s + ")";
document.getElementById("cal-img-svg").style.transform = tr;
document.getElementById(modoCalibradorActual === "pc" ? "cfg-cal-pc" : "cfg-cal-movil").value = tr;
if (autoGuardar && typeof guardarTodoSistema === "function") {
  clearTimeout(_timerAutoSaveCal);
  _timerAutoSaveCal = setTimeout(() => { guardarTodoSistema(true); }, 650);
}
}
function asignarRutaDocumento(input, inputId) {
if (!input.files || !input.files[0]) return;
document.getElementById(inputId).value = "documentos/" + input.files[0].name;
setEstado("📄 Documento asignado: documentos/" + input.files[0].name);
}
function obtenerLotesProyecto(id) {
const p = listaProyectos[id] || {};
if (Array.isArray(p.inventarioLotes)) return p.inventarioLotes;
const guardado = localStorage.getItem("arcocasas_excel_" + id);
if (guardado) { try { const parsed = JSON.parse(guardado); if (Array.isArray(parsed)) return parsed; } catch (e) {} }
return [];
}
function renderizarTablaExcel(id) {
  setTimeout(() => { if (typeof actualizarKpisYSemaforoHojaMaestra === "function") actualizarKpisYSemaforoHojaMaestra(); if (typeof filtrarTablaHojaMaestra === "function") filtrarTablaHojaMaestra(); }, 30);
const tbody = document.getElementById("tbody-excel-lotes");
if (!tbody) return;
const lotes = obtenerLotesProyecto(id);
tbody.innerHTML = "";
lotes.forEach((item, idx) => {
const tr = document.createElement("tr");
tr.style.borderBottom = "1px solid rgba(255,255,255,0.08)";
function celdaInput(val, tipo, ancho, campo) {
const td = document.createElement("td"); td.style.padding = "6px";
const inp = document.createElement("input");
inp.type = tipo; inp.value = val; inp.style.width = ancho;
inp.style.padding = "6px 8px"; inp.style.borderRadius = "6px";
inp.style.border = "1px solid #334155"; inp.style.background = "#0b1221";
inp.style.color = "#fff"; inp.style.fontWeight = "700"; inp.style.fontSize = "0.8rem";
inp.dataset.idx = idx; inp.dataset.campo = campo;
td.appendChild(inp); return td;
}
tr.appendChild(celdaInput(item.id, "text", "105px", "id"));
tr.appendChild(celdaInput(item.manzana || "A", "text", "48px", "manzana"));
tr.appendChild(celdaInput(item.lote, "text", "52px", "lote"));
tr.appendChild(celdaInput(item.area, "text", "95px", "area"));
tr.appendChild(celdaInput(item.precio, "number", "105px", "precio"));
const tdEst = document.createElement("td"); tdEst.style.padding = "6px";
const sel = document.createElement("select");
sel.style.padding = "6px 8px"; sel.style.borderRadius = "6px";
sel.style.border = "1px solid #334155"; sel.style.background = "#0b1221";
sel.style.color = "#38bdf8"; sel.style.fontWeight = "800"; sel.style.fontSize = "0.8rem";
sel.dataset.idx = idx; sel.dataset.campo = "estado";
["Disponible", "Separado", "Vendido"].forEach(op => {
const o = document.createElement("option"); o.value = op; o.textContent = op;
if (String(item.estado).toLowerCase() === op.toLowerCase()) o.selected = true;
sel.appendChild(o);
});
tdEst.appendChild(sel); tr.appendChild(tdEst);
tr.appendChild(celdaInput(item.medidas || "", "text", "185px", "medidas"));
const tdDel = document.createElement("td"); tdDel.style.padding = "6px";
const btn = document.createElement("button"); btn.type = "button";
btn.className = "btn-top btn-salir"; btn.style.padding = "4px 8px"; btn.textContent = "✕";
btn.onclick = () => {
const arr = leerTablaExcelDOM(); arr.splice(idx, 1);
listaProyectos[idActivo].inventarioLotes = arr;
renderizarTablaExcel(idActivo);
};
tdDel.appendChild(btn); tr.appendChild(tdDel);
tbody.appendChild(tr);
});
}
function leerTablaExcelDOM() {
const tbody = document.getElementById("tbody-excel-lotes");
if (!tbody) return [];
const filas = [];
tbody.querySelectorAll("tr").forEach(tr => {
const obj = {};
tr.querySelectorAll("input, select").forEach(el => {
const c = el.dataset.campo;
obj[c] = c === "precio" ? (parseFloat(el.value) || 0) : el.value.trim();
});
if (obj.id) filas.push(obj);
});
return filas;
}
function agregarFilaLoteExcel() {
const arr = leerTablaExcelDOM();
const n = arr.length + 1;
const numStr = n < 10 ? "0" + n : String(n);
arr.push({ id: "MZ-A-L" + numStr, manzana: "A", lote: String(n), area: "120.00 m2", precio: 95000, estado: "Disponible", medidas: "8.00 x 15.00" });
listaProyectos[idActivo].inventarioLotes = arr;
renderizarTablaExcel(idActivo);
}


window.ingresarConfig = ingresarConfig;
window.salirConfig = salirConfig;
window.abrirTabCfg = abrirTabCfg;
window.crearNuevoProyecto = crearNuevoProyecto;
window.guardarTodoSistema = guardarTodoSistema;
window.descargarConfiguracionJS = descargarConfiguracionJS;
window.probarConexionFirebase = probarConexionFirebase;
window.subirLotesANube = subirLotesANube;
window.previsualizarLogoLocal = previsualizarLogoLocal;
window.actualizarVistaPrevia = actualizarVistaPrevia;
window.cargarArchivoPlano = cargarArchivoPlano;
window.activarCalibradorCfg = activarCalibradorCfg;
window.actualizarTransformCal = actualizarTransformCal;
window.asignarRutaDocumento = asignarRutaDocumento;
window.agregarFilaLoteExcel = agregarFilaLoteExcel;


async function sincronizarDesdeNubeCfg() {
  const proy = listaProyectos[idActivo] || (listaProyectos[idActivo] = { id: idActivo });
  const url = (proy && proy.urlFirebase) || (BASE_DEFAULT && BASE_DEFAULT.urlFirebase) || "";
  if (!url || typeof NubeInmobiliaria === "undefined") return;
  const lotesNube = await NubeInmobiliaria.leerDatos("lotes", url);
  if (!lotesNube) return;
  const listaNube = Array.isArray(lotesNube) ? lotesNube : Object.values(lotesNube);
  if (listaNube.length > 0) {
    listaProyectos[idActivo].inventarioLotes = listaNube;
    localStorage.setItem("arcocasas_excel_" + idActivo, JSON.stringify(listaNube));
    renderizarTablaExcel(idActivo);
    setEstado("☁️ Sincronizado con Firebase en tiempo real", "#38bdf8");
  }
}


function aplicarEstadoBancoUI(clave, activo) {
  const btn = document.getElementById("chk-" + clave);
  const inp = document.getElementById("cfg-" + clave);
  if (!btn || !inp) return;
  btn.classList.toggle("off", !activo);
  btn.textContent = activo ? "✓" : "✕";
  inp.classList.toggle("desactivado", !activo);
}
function toggleBancoCfg(clave) {
  const btn = document.getElementById("chk-" + clave);
  if (!btn) return;
  const nuevoEstado = btn.classList.contains("off");
  aplicarEstadoBancoUI(clave, nuevoEstado);
}


function generarIndiceProyectosJS() {
  const arr = (typeof LISTA_PROY !== "undefined" ? LISTA_PROY : []).map(item => {
    const p = listaProyectos[item.id];
    return {
      id: item.id,
      carpeta: "proyectos/" + item.id,
      nombre: (p && p.nombreProyecto) ? p.nombreProyecto : item.nombre
    };
  });
  return "const LISTA_SUBPROYECTOS = " + JSON.stringify(arr, null, 2) + ";\nconst PROYECTO_DEFECTO = " + JSON.stringify(arr[0] ? arr[0].id : "proyecto-ejemplo-1") + ";\n";
}


function descargarMarcaAsesorJS() {
  const objMarca = {
    nombreAsesor: document.getElementById("cfg-marca-nombre").value.trim() || "Nombre del Asesor",
    cargoCorto: document.getElementById("cfg-marca-cargo").value.trim() || "Asesor Inmobiliario",
    subtituloAsesor: document.getElementById("cfg-marca-sub").value.trim() || "Asesor Inmobiliario — Portafolio Oficial",
    sloganCatalogo: document.getElementById("cfg-marca-slogan").value.trim() || "Construye hoy tu mejor inversión.",
    logoAsesor: document.getElementById("cfg-marca-logo").value.trim() || "logo-gerente.png"
  };
  const contenido = "const MARCA_PERSONAL = " + JSON.stringify(objMarca, null, 2) + ";\n";
  const blob = new Blob([contenido], { type: "application/javascript;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "MARCA_ASESOR.js";
  a.click();
}


window.GALERIA_ACTUAL_CFG = [];
function renderizarMiniaturasGaleria() {
  const cont = document.getElementById("grid-miniaturas-gal");
  const lbl = document.getElementById("lbl-conteo-fotos");
  if (!cont) return;
  const arr = window.GALERIA_ACTUAL_CFG || [];
  if (lbl) lbl.innerText = arr.length + (arr.length === 1 ? " foto cargada" : " fotos cargadas");
  cont.innerHTML = arr.map((ruta, i) => {
    const limpia = String(ruta || "").replace(/^\/+/, "");
    const baseSrc = (limpia.startsWith("http") || limpia.startsWith("data:"))
      ? limpia
      : (limpia.startsWith("proyectos/") ? limpia : ("proyectos/" + idActivo + "/" + limpia));
    const src = baseSrc.startsWith("data:") ? baseSrc : (baseSrc + "?t=" + Date.now());
    const altGal = (!baseSrc.startsWith("http") && !baseSrc.startsWith("data:") && !baseSrc.includes("/galeria/"))
      ? ("proyectos/" + idActivo + "/galeria/" + limpia.split("/").pop() + "?t=" + Date.now()) : "";
    const onErr = altGal ? (" onerror=\"if(!this.dataset.f){this.dataset.f=1;this.src='" + altGal + "';}\"") : "";
    return '<div style="position:relative;width:62px;height:48px;border-radius:8px;overflow:hidden;border:1px solid #38bdf8;"><img src="' + src + '"' + onErr + ' style="width:100%;height:100%;object-fit:cover;" /><button type="button" onclick="eliminarFotoGaleria(' + i + ')" style="position:absolute;top:2px;right:2px;background:#ef4444;color:#fff;border:none;border-radius:50%;width:18px;height:18px;font-size:10px;font-weight:900;cursor:pointer;line-height:1;">✕</button></div>';
  }).join("");
}
async function sincronizarGaleriaNubeDirecto() {
  try {
    const pid = (typeof idActivo !== "undefined" && idActivo) ? idActivo : (localStorage.getItem("arcocasas_proyecto_activo_cfg") || "proyecto-principal");
    const arr = Array.isArray(window.GALERIA_ACTUAL_CFG) ? [...window.GALERIA_ACTUAL_CFG] : [];
    if (typeof listaProyectos === "object" && listaProyectos[pid]) listaProyectos[pid].galeriaFotos = arr;
    try {
      localStorage.removeItem("arcocasas_borrador_cfg_" + pid);
      localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(listaProyectos));
    } catch (_) {}
    if (typeof setEstado === "function") setEstado("⏳ Sincronizando galería (" + arr.length + " fotos) en nube...", "#38bdf8");
    const fb = "https://proyectos-inmobiliarios-danilo-default-rtdb" + ".firebaseio.com";
    const r = await fetch(fb + "/inmobiliaria/" + encodeURIComponent(pid) + "/config.json", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ galeriaFotos: arr })
    });
    if (r.ok && typeof setEstado === "function") setEstado("✅ Galería guardada en nube (" + arr.length + " fotos)", "#4ade80");
  } catch (_) {}
}
function eliminarFotoGaleria(idx) {
  window.GALERIA_ACTUAL_CFG.splice(idx, 1);
  if (typeof renderizarMiniaturasGaleria === "function") renderizarMiniaturasGaleria();
  sincronizarGaleriaNubeDirecto();
}
function comprimirImagenWebHD(file, maxLado = 1600, calidad = 0.82) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxLado || h > maxLado) {
          if (w > h) { h = Math.round((h * maxLado) / w); w = maxLado; }
          else { w = Math.round((w * maxLado) / h); h = maxLado; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", calidad));
      };
      img.onerror = () => resolve(ev.target.result);
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

async function procesarFotosSubidas(files) {
  if (!files || !files.length) return;
  const lbl = document.getElementById("lbl-conteo-fotos");
  if (lbl) lbl.innerText = "Optimizando y subiendo...";
  for (const file of Array.from(files)) {
    const b64 = await comprimirImagenWebHD(file, 1280, 0.72);
    const nombreJpg = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    try {
      if (location.hostname.endsWith("github.io")) throw new Error("gh");
      const resp = await fetch("/api/subir-foto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proyectoId: idActivo, nombre: nombreJpg, contenidoBase64: b64 })
      });
      const json = await resp.json();
      if (json.ok && json.rutaRel) {
        if (!window.GALERIA_ACTUAL_CFG.includes(json.rutaRel)) window.GALERIA_ACTUAL_CFG.push(json.rutaRel);
      }
    } catch (e) { if (!window.GALERIA_ACTUAL_CFG.includes(b64)) window.GALERIA_ACTUAL_CFG.push(b64); }
  }
  if (typeof renderizarMiniaturasGaleria === "function") renderizarMiniaturasGaleria();
  await sincronizarGaleriaNubeDirecto();
}

// === ESTUDIO VISUAL DE PLANOS (IMAN DE ESQUINAS Y CIERRE MAGNETICO) ===
let ESTUDIO_BG_IMG = null, ESTUDIO_BG_DATAURL = null, ESTUDIO_MODO = "lote";
let ESTUDIO_PUNTOS_ACTIVOS = [], ESTUDIO_CURSOR_ACTUAL = null;
let ESTUDIO_POLIGONOS = [], ESTUDIO_CALLES = [], ESTUDIO_ZOOM = 1;
let ESTUDIO_ESPACIO_PRESIONADO = false, ESTUDIO_ARRASTRANDO = false;
let ESTUDIO_PAN_INICIO = { x: 0, y: 0, scrollLeft: 0, scrollTop: 0 };

window.addEventListener("keydown", (e) => {
  if (e.code === "Space" && document.activeElement && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    const c = document.getElementById("canvas-estudio-plano");
    if (c && c.matches(":hover")) { e.preventDefault(); ESTUDIO_ESPACIO_PRESIONADO = true; c.style.cursor = "grab"; }
  }
});
window.addEventListener("keyup", (e) => {
  if (e.code === "Space") {
    ESTUDIO_ESPACIO_PRESIONADO = false; ESTUDIO_ARRASTRANDO = false;
    const c = document.getElementById("canvas-estudio-plano");
    if (c) c.style.cursor = ESTUDIO_MODO === "mover" ? "grab" : "crosshair";
  }
});
function ajustarZoomEstudio(delta, reset = false) {
  const c = document.getElementById("canvas-estudio-plano");
  if (!c) return;
  ESTUDIO_ZOOM = reset ? 1 : Math.min(4, Math.max(0.5, Number((ESTUDIO_ZOOM + delta).toFixed(2))));
  c.style.width = Math.round(ESTUDIO_ZOOM * 100) + "%";
  const b = document.getElementById("btn-zoom-reset-est");
  if (b) b.innerText = Math.round(ESTUDIO_ZOOM * 100) + "%";
}
function aplicarImanEsquinas(pt) {
  if (ESTUDIO_MODO_ORTO && typeof ESTUDIO_PUNTOS_ACTIVOS !== "undefined" && ESTUDIO_PUNTOS_ACTIVOS.length >= 1) {
    const ult = ESTUDIO_PUNTOS_ACTIVOS[ESTUDIO_PUNTOS_ACTIVOS.length - 1];
    const dx = Math.abs(pt.x - ult.x), dy = Math.abs(pt.y - ult.y);
    if (dx >= dy) pt = { x: pt.x, y: ult.y };
    else pt = { x: ult.x, y: pt.y };
  }
  const r = 14;
  if (ESTUDIO_PUNTOS_ACTIVOS.length >= 3) {
    const p0 = ESTUDIO_PUNTOS_ACTIVOS[0];
    if (Math.hypot(pt.x - p0.x, pt.y - p0.y) <= r) return { x: p0.x, y: p0.y, esCierreInicial: true, esIman: true };
  }
  for (const poly of ESTUDIO_POLIGONOS) {
    for (const v of poly.puntos) {
      if (Math.hypot(pt.x - v.x, pt.y - v.y) <= r) return { x: v.x, y: v.y, esCierreInicial: false, esIman: true };
    }
  }
  return { x: pt.x, y: pt.y, esCierreInicial: false, esIman: false };
}
function iniciarEstudioPlano() {
  const canvas = document.getElementById("canvas-estudio-plano");
  if (!canvas) return;
  const img = new Image();
  img.onload = () => { ESTUDIO_BG_IMG = img; redibujarEstudioPlano(); };
  img.onerror = () => { generarFondoModeloHD("campo", false); };
  img.src = RUTA_PROYECTO + "terreno.jpg?t=" + Date.now();
  const obtenerCoord = (e) => {
    const r = canvas.getBoundingClientRect();
    return aplicarImanEsquinas({ x: Math.round((e.clientX - r.left) * (canvas.width / r.width)), y: Math.round((e.clientY - r.top) * (canvas.height / r.height)) });
  };
  enlazarControladorCanvasUnificado();
  canvas.addEventListener("wheel", (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); ajustarZoomEstudio(e.deltaY < 0 ? 0.2 : -0.2); } }, { passive: false });
}
function activarModoDibujo(modo) {
  ESTUDIO_MODO = modo;
  if (modo === "mover" && typeof ESTUDIO_MODO_PISTA !== "undefined" && ESTUDIO_MODO_PISTA) { ESTUDIO_MODO_PISTA = false; const bp = document.getElementById("btn-estudio-pista"); if (bp) { bp.style.background = "#1e293b"; bp.style.borderColor = "#38bdf8"; bp.innerText = "🛣️ Crear Pista"; } }
  if (modo !== "mover") { ESTUDIO_PUNTOS_ACTIVOS = []; ESTUDIO_CURSOR_ACTUAL = null; }
  const cnv = document.getElementById("canvas-estudio-plano");
  if (cnv) cnv.style.cursor = modo === "mover" ? "grab" : "crosshair";
  redibujarEstudioPlano();
}
function cerrarPoligonoEstudio() {
  const pts = [...ESTUDIO_PUNTOS_ACTIVOS]; ESTUDIO_PUNTOS_ACTIVOS = [];
  if (ESTUDIO_MODO_PARQUE) {
    const nomP = (prompt("Nombre del Parque / Área Verde:", "🌳 PARQUE CENTRAL") || "🌳 PARQUE CENTRAL").trim();
    const idP = "PARQUE-" + Date.now().toString(36).toUpperCase();
    ESTUDIO_POLIGONOS.push({ id: idP, esParque: true, manzana: "PARQUE", lote: nomP, textoLbl: nomP, etiquetaTxt: nomP, area: "-", medidas: "-", precio: 0, estado: "PARQUE", puntos: pts });
    ESTUDIO_MODO_PARQUE = false;
    const b = document.getElementById("btn-estudio-parque");
    if (b) { b.style.background = "#1e293b"; b.style.borderColor = "#34d399"; b.innerText = "🌳 Crear Parque / Área Verde"; }
    if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
    return;
  }
  const lotesReales = ESTUDIO_POLIGONOS.filter(p => !p.esParque && !String(p.id || "").startsWith("PARQUE-"));
  const ultLote = lotesReales.length ? lotesReales[lotesReales.length - 1] : null;
  const mz = ultLote ? String(ultLote.manzana || "A").toUpperCase() : "A";
  const num = String(lotesReales.length + 1).padStart(2, "0");
  const etiquetaVisible = "LOTE " + num;
  const calcAuto = typeof calcularAreaYMedidasReales === "function" ? calcularAreaYMedidasReales(pts) : null;
  const area = calcAuto ? calcAuto.areaTxt : "120.00 m2";
  const med = calcAuto ? calcAuto.medTxt : "6.00 x 20.00";
  const precio = ultLote && ultLote.precio ? Number(ultLote.precio) : 45000;
  const estado = "DISPONIBLE";
  const idGen = "LOTE-" + mz + "-" + num;
  ESTUDIO_POLIGONOS.push({ id: idGen, manzana: mz, lote: num, textoLbl: etiquetaVisible, area, medidas: med, precio, estado, puntos: pts });
  if (listaProyectos[idActivo]) {
    listaProyectos[idActivo].inventarioLotes = listaProyectos[idActivo].inventarioLotes || [];
    const estadoTabla = estado === "VENDIDO" ? "Vendido" : (estado === "SEPARADO" ? "Separado" : "Disponible");
    const idxExistente = listaProyectos[idActivo].inventarioLotes.findIndex(x => String(x.id).toUpperCase() === idGen.toUpperCase());
    const filaLote = { id: idGen, manzana: mz, lote: num, area, precio, estado: estadoTabla, medidas: med };
    if (idxExistente !== -1) listaProyectos[idActivo].inventarioLotes[idxExistente] = filaLote;
    else listaProyectos[idActivo].inventarioLotes.push(filaLote);
    localStorage.setItem("arcocasas_excel_" + idActivo, JSON.stringify(listaProyectos[idActivo].inventarioLotes));
    if (typeof renderizarTablaExcel === "function") renderizarTablaExcel(idActivo);
  }
  redibujarEstudioPlano();
}
function deshacerUltimoTrazo() {
  if (ESTUDIO_PUNTOS_ACTIVOS.length > 0) { ESTUDIO_PUNTOS_ACTIVOS.pop(); if (!ESTUDIO_PUNTOS_ACTIVOS.length) ESTUDIO_CURSOR_ACTUAL = null; }
  else if (ESTUDIO_MODO === "calle" && ESTUDIO_CALLES.length > 0) ESTUDIO_CALLES.pop();
  else if (ESTUDIO_POLIGONOS.length > 0) {
    const quitado = ESTUDIO_POLIGONOS.pop();
    if (quitado && listaProyectos[idActivo] && Array.isArray(listaProyectos[idActivo].inventarioLotes)) {
      listaProyectos[idActivo].inventarioLotes = listaProyectos[idActivo].inventarioLotes.filter(x => x.id !== quitado.id);
      localStorage.setItem("arcocasas_excel_" + idActivo, JSON.stringify(listaProyectos[idActivo].inventarioLotes));
      if (typeof renderizarTablaExcel === "function") renderizarTablaExcel(idActivo);
    }
  }
  redibujarEstudioPlano();
}
function generarFondoModeloHD(tipo, avisar = true) {
  const c = document.createElement("canvas"); c.width = 1400; c.height = 900;
  const ctx = c.getContext("2d");
  ctx.fillStyle = tipo === "campo" ? "#1e3a2f" : "#f8fafc"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = tipo === "campo" ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)"; ctx.lineWidth = 1;
  for (let x = 0; x <= c.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, c.height); ctx.stroke(); }
  for (let y = 0; y <= c.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(c.width, y); ctx.stroke(); }
  ESTUDIO_BG_DATAURL = c.toDataURL("image/jpeg", 0.88);
  const img = new Image(); img.onload = () => { ESTUDIO_BG_IMG = img; redibujarEstudioPlano(); }; img.src = ESTUDIO_BG_DATAURL;
  if (avisar) alert("✅ Fondo modelo creado.");
}
function subirFondoPropioPlano(file) {
  if (!file) return;
  comprimirImagenWebHD(file, 1600, 0.85).then((b64) => {
    ESTUDIO_BG_DATAURL = b64;
    const img = new Image();
    img.onload = () => { ESTUDIO_BG_IMG = img; const c = document.getElementById("canvas-estudio-plano"); if (c && img.naturalWidth) { c.width = img.naturalWidth; c.height = img.naturalHeight; ajustarZoomEstudio(0, true); } redibujarEstudioPlano(); };
    img.src = b64;
  });
}
function redibujarEstudioPlano() {
  const canvas = document.getElementById("canvas-estudio-plano"); if (!canvas) return;
  const ctx = canvas.getContext("2d"); ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (ESTUDIO_BG_IMG) ctx.drawImage(ESTUDIO_BG_IMG, 0, 0, canvas.width, canvas.height);
  ESTUDIO_POLIGONOS.forEach((p) => {
    if (p.puntos.length < 3) return;
    if (p.esParque || String(p.id || "").startsWith("PARQUE-")) { dibujarParqueEnCanvas(ctx, p); return; }
    ctx.beginPath(); ctx.moveTo(p.puntos[0].x, p.puntos[0].y); p.puntos.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y)); ctx.closePath();
    ctx.fillStyle = p.estado === "VENDIDO" ? "rgba(239, 68, 68, 0.48)" : (p.estado === "SEPARADO" ? "rgba(234, 179, 8, 0.48)" : "rgba(34, 197, 94, 0.42)");
    ctx.save(); ctx.setLineDash([]); ctx.fill(); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore();
    p.puntos.forEach(v => { ctx.fillStyle = "#0284c7"; ctx.beginPath(); ctx.arc(v.x, v.y, 4, 0, Math.PI * 2); ctx.fill(); });
    const cx = Math.round(p.puntos.reduce((s, pt) => s + pt.x, 0) / p.puntos.length), cy = Math.round(p.puntos.reduce((s, pt) => s + pt.y, 0) / p.puntos.length);
    ctx.fillStyle = "#0f172a"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.fillText("LOTE " + p.lote, cx, cy);
  });
  if (!window._omitirCallesBase) ESTUDIO_CALLES.forEach((c) => {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate((c.angulo * Math.PI) / 180);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)"; ctx.fillRect(-110, -14, 220, 26);
    ctx.fillStyle = "#38bdf8"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center"; ctx.fillText(c.texto, 0, 4); ctx.restore();
  });
  if (ESTUDIO_PUNTOS_ACTIVOS.length > 0) {
    ctx.save(); ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.moveTo(ESTUDIO_PUNTOS_ACTIVOS[0].x, ESTUDIO_PUNTOS_ACTIVOS[0].y); ESTUDIO_PUNTOS_ACTIVOS.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
    const ult = ESTUDIO_PUNTOS_ACTIVOS[ESTUDIO_PUNTOS_ACTIVOS.length - 1];
    if (ESTUDIO_CURSOR_ACTUAL) {
      ctx.save(); ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(ult.x, ult.y); ctx.lineTo(ESTUDIO_CURSOR_ACTUAL.x, ESTUDIO_CURSOR_ACTUAL.y);
      const cruza = tramoInvadeLoteExistente(ult, ESTUDIO_CURSOR_ACTUAL); ctx.strokeStyle = cruza ? "#ef4444" : (ESTUDIO_CURSOR_ACTUAL.esCierreInicial ? "#10b981" : "#0284c7"); ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
    }
    ESTUDIO_PUNTOS_ACTIVOS.forEach((pt, idx) => {
      ctx.fillStyle = idx === 0 ? "#10b981" : "#f59e0b";
      ctx.beginPath(); ctx.arc(pt.x, pt.y, idx === 0 ? 7 : 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5; ctx.stroke();
    });
  }
  if (ESTUDIO_CURSOR_ACTUAL && ESTUDIO_CURSOR_ACTUAL.esIman) {
    ctx.save(); const cruza = tramoInvadeLoteExistente(ult, ESTUDIO_CURSOR_ACTUAL); ctx.strokeStyle = cruza ? "#ef4444" : (ESTUDIO_CURSOR_ACTUAL.esCierreInicial ? "#10b981" : "#0284c7"); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(ESTUDIO_CURSOR_ACTUAL.x, ESTUDIO_CURSOR_ACTUAL.y, 11, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}
async function guardarPlanoDesdeEstudio(silencioso = false) {
  try { localStorage.removeItem(claveBorradorPlano()); document.getElementById("banner-restaurar-borrador")?.remove(); } catch(e) {}
  const canvas = document.getElementById("canvas-estudio-plano");
  let elems = "";
  if (typeof ESTUDIO_PISTAS !== "undefined" && ESTUDIO_PISTAS.length) {
    let dPistas = "";
    ESTUDIO_PISTAS.forEach(pi => {
      if (pi.puntos?.length >= 2) {
        dPistas += "M " + pi.puntos.map(pt => pt.x + " " + pt.y).join(" L ") + " ";
      }
    });
    if (dPistas) {
      elems += `<g class="pistas-urbanas" opacity="${ESTUDIO_OPACIDAD_PISTA}" pointer-events="none" stroke-linejoin="round" stroke-linecap="round"><path d="${dPistas.trim()}" fill="none" stroke="#475569" stroke-width="${ESTUDIO_ANCHO_PISTA + 13}" /><path d="${dPistas.trim()}" fill="none" stroke="#e2e8f0" stroke-width="${ESTUDIO_ANCHO_PISTA + 10}" /><path d="${dPistas.trim()}" fill="none" stroke="#1e293b" stroke-width="${ESTUDIO_ANCHO_PISTA}" /><path d="${dPistas.trim()}" fill="none" stroke="#facc15" stroke-width="1.6" stroke-dasharray="8 8" /></g>`;
    }
  }
  if (typeof generarSvgNorteYEscala === "function") elems += generarSvgNorteYEscala(canvas);
  ESTUDIO_POLIGONOS.forEach((p, idxP) => {
    if (p.esParque || String(p.id || "").startsWith("PARQUE-")) {
      elems += generarSvgParqueInteractivo(p, idxP);
      return;
    }
    const ptsStr = p.puntos.map(pt => pt.x + "," + pt.y).join(" ");
    const cx = Math.round(p.puntos.reduce((s, pt) => s + pt.x, 0) / p.puntos.length), cy = Math.round(p.puntos.reduce((s, pt) => s + pt.y, 0) / p.puntos.length);
    const colHex = p.estado === "VENDIDO" ? "#ef4444" : (p.estado === "SEPARADO" ? "#eab308" : "#22c55e");
    elems += `<polygon id="${p.id}" points="${ptsStr}" fill="${colHex}" stroke="#ffffff" stroke-width="2" />`;
    const ef = p.efectoTxt || "limpio";
    if (ef !== "oculto") {
      const pos = obtenerCentroLote(p), tam = p.tamTxt || 14, col = p.colorTxt || "#0f172a", ang = p.angTxt || 0;
      const txtVal = p.etiquetaTxt !== undefined ? p.etiquetaTxt : ("LOTE " + p.lote);
      const w = Math.max(50, txtVal.length * (tam * 0.62) + 16), h = tam + 10;
      const bg = (ef === "capsula" || ef === "blanca") ? `<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="6" fill="${ef === 'blanca' ? 'rgba(255,255,255,0.9)' : 'rgba(15,23,42,0.85)'}" />` : "";
      const stk = ef === "contorno" ? ' stroke="#ffffff" stroke-width="3" paint-order="stroke"' : "";
      elems += `<g transform="translate(${pos.x},${pos.y}) rotate(${ang})" pointer-events="none">${bg}<text x="0" y="${Math.round(tam*0.35)}" fill="${col}" font-family="${p.fuenteTxt || 'sans-serif'}" font-size="${tam}" font-weight="bold" text-anchor="middle"${stk}>${txtVal}</text></g>`;
    }
  });
  ESTUDIO_CALLES.forEach((c) => {
    const tam = c.tamano || 15, col = c.color || "#38bdf8", ef = c.efecto || "capsula", w = Math.max(90, (c.texto || "").length * (tam * 0.62) + 24), h = tam + 14;
    const _fMap = { blanca: 'rgba(255,255,255,0.94)', 'ejecutiva-dorada': 'rgba(10,14,23,0.93)', 'ejecutiva-esmeralda': 'rgba(2,44,34,0.92)', 'ejecutiva-azul': 'rgba(12,30,56,0.92)', 'ejecutiva-cristal': 'rgba(15,23,42,0.52)' };
    const _bMap = { 'ejecutiva-dorada': '#fbbf24', 'ejecutiva-esmeralda': '#10b981', 'ejecutiva-azul': '#38bdf8', 'ejecutiva-cristal': 'rgba(255,255,255,0.75)' };
    const fondo = ef === "ejecutiva-lineas" ? `<line x1="${-w/2+6}" y1="${-h/2+2}" x2="${w/2-6}" y2="${-h/2+2}" stroke="${col}" stroke-width="1.6" /><line x1="${-w/2+6}" y1="${h/2-2}" x2="${w/2-6}" y2="${h/2-2}" stroke="${col}" stroke-width="1.6" />` : ((ef === "capsula" || ef === "blanca" || ef.startsWith("ejecutiva-")) ? `<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="7" fill="${_fMap[ef] || 'rgba(15,23,42,0.86)'}"${_bMap[ef] ? ` stroke="${_bMap[ef]}" stroke-width="1.6"` : ''} />` : "");
    const strokeTxt = ef === "contorno" ? ' stroke="#0f172a" stroke-width="3" paint-order="stroke"' : "";
    elems += `<g transform="translate(${c.x},${c.y}) rotate(${c.angulo || 0})">${fondo}<text x="0" y="${Math.round(tam*0.35)}" fill="${col}" font-family="${c.fuente || 'sans-serif'}" font-size="${tam}" font-weight="bold" text-anchor="middle"${strokeTxt}>${c.texto}</text></g>`;
  });
  const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvas.width} ${canvas.height}">${elems}</svg>`;
  const svgLimpio = (ESTUDIO_POLIGONOS.length || ESTUDIO_LINEAS.length || ESTUDIO_CALLES.length) ? svgStr : "";
  if (typeof listaProyectos !== "undefined" && listaProyectos[idActivo]) { listaProyectos[idActivo].svgPlano = svgLimpio; listaProyectos[idActivo].archivoPlanoSvg = "plano.svg"; }
  const inpSvg1 = document.getElementById("cfg-arch-svg"); if (inpSvg1) { inpSvg1.value = "plano.svg"; inpSvg1.style.borderColor = "#10b981"; }
  if (svgLimpio && typeof urlsLocalesPlanos !== "undefined") urlsLocalesPlanos.svg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgLimpio);
  try { if (svgLimpio) localStorage.setItem("arcocasas_svg_local_" + idActivo, svgLimpio); } catch(_) {}
  if (!location.hostname.endsWith("github.io")) { try { await fetch("/api/guardar-plano", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ proyectoId: idActivo, svgContenido: svgLimpio, fondoBase64: ESTUDIO_BG_DATAURL || "" }) }); } catch(_) {} }
  await guardarTodoSistema(true);
  const _fmGuardado = localStorage.getItem("arcocasas_fondo_movil_" + (typeof idActivo !== "undefined" ? idActivo : "proyecto-ejemplo-1"));
  if (_fmGuardado && _fmGuardado.startsWith("data:")) urlsLocalesPlanos.movil = _fmGuardado;
  if (typeof activarCalibradorCfg === "function") activarCalibradorCfg(typeof modoCalibradorActual !== "undefined" ? modoCalibradorActual : "pc");
  if (!silencioso) alert("✅ Plano grabado automáticamente en Archivo Plano SVG y sincronizado en la nube.");
}
setTimeout(iniciarEstudioPlano, 400);

async function cargarPdfGuiaEstudio(file) {
  if (!file) return;
  const lbl = document.getElementById("estado-estudio-plano");
  if (lbl) lbl.innerText = "⏳ Convirtiendo plano PDF en alta definición...";
  try {
    window.pdfjsLib = window.pdfjsLib || window["pdfjs-dist/build/pdf"];
    if (!window.pdfjsLib) {
      await new Promise((ok, err) => {
        const s = document.createElement("script");
        s.src = "pdf.min.js?v=3.11.174";
        s.onload = ok; s.onerror = () => err(new Error("No se pudo cargar motor PDF.js"));
        document.head.appendChild(s);
      });
      window.pdfjsLib = window.pdfjsLib || window["pdfjs-dist/build/pdf"];
    }
    if (!window.pdfjsLib) throw new Error("Motor PDF.js no inicializado en ventana");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "pdf.worker.min.js?v=3.11.174";
    const buf = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    const page = await pdf.getPage(1);
    const vp = page.getViewport({ scale: 2.2 });
    const off = document.createElement("canvas");
    off.width = Math.round(vp.width); off.height = Math.round(vp.height);
    await page.render({ canvasContext: off.getContext("2d"), viewport: vp }).promise;
    const imagenBase64 = off.toDataURL("image/jpeg", 0.92);
    const usarComoFondo = document.getElementById("chk-pdf-como-fondo") && document.getElementById("chk-pdf-como-fondo").checked;
    if (usarComoFondo) ESTUDIO_BG_DATAURL = imagenBase64;
    const img = new Image();
    img.onload = () => {
      ESTUDIO_BG_IMG = img;
      const c = document.getElementById("canvas-estudio-plano");
      if (c && img.naturalWidth && img.naturalHeight) { c.width = img.naturalWidth; c.height = img.naturalHeight; ajustarZoomEstudio(0, true); }
      redibujarEstudioPlano();
      if (lbl) lbl.innerText = "✅ Plano PDF cargado en alta definición. Usa 'Dibujar Lote' para calcar encima.";
    };
    img.src = imagenBase64;
  } catch (e) {
    if (lbl) lbl.innerText = "❌ Error al procesar PDF.";
    alert("Error al procesar PDF: " + (e.message || e));
  }
}

function rotarFondoEstudio() {
  if (!ESTUDIO_BG_IMG) return;
  const off = document.createElement("canvas");
  off.width = ESTUDIO_BG_IMG.naturalHeight || ESTUDIO_BG_IMG.height;
  off.height = ESTUDIO_BG_IMG.naturalWidth || ESTUDIO_BG_IMG.width;
  const ctx = off.getContext("2d");
  ctx.translate(off.width / 2, off.height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(ESTUDIO_BG_IMG, -off.height / 2, -off.width / 2);
  const dataUrl = off.toDataURL("image/png");
  if (ESTUDIO_BG_DATAURL) ESTUDIO_BG_DATAURL = dataUrl;
  const img = new Image();
  img.onload = () => {
    ESTUDIO_BG_IMG = img;
    const c = document.getElementById("canvas-estudio-plano");
    if (c) { c.width = img.naturalWidth; c.height = img.naturalHeight; ajustarZoomEstudio(0, true); }
    redibujarEstudioPlano();
  };
  img.src = dataUrl;
}


// === EDICION DIRECTA DE ESQUINAS Y ANTISOLAPAMIENTO ===
let ESTUDIO_VERTICES_ARRASTRANDO = [];
let ESTUDIO_VERTICE_HOVER = null;

function puntoEnPoligono(pt, vs) {
  let inside = false;
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const xi = vs[i].x, yi = vs[i].y, xj = vs[j].x, yj = vs[j].y;
    const intersect = ((yi > pt.y) !== (yj > pt.y)) && (pt.x < (xj - xi) * (pt.y - yi) / ((yj - yi) || 0.0001) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function proyectarEnSegmento(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return { x: a.x, y: a.y, dist: Math.hypot(p.x - a.x, p.y - a.y) };
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = Math.round(a.x + t * dx), py = Math.round(a.y + t * dy);
  return { x: px, y: py, dist: Math.hypot(p.x - px, p.y - py) };
}

aplicarImanEsquinas = function(pt) {
  const radioIman = 16;
  if (ESTUDIO_PUNTOS_ACTIVOS.length >= 3) {
    const p0 = ESTUDIO_PUNTOS_ACTIVOS[0];
    if (Math.hypot(pt.x - p0.x, pt.y - p0.y) <= radioIman) return { x: p0.x, y: p0.y, esCierreInicial: true, esIman: true };
  }
  // 1. Iman a vertices existentes
  for (const poly of ESTUDIO_POLIGONOS) {
    for (const v of poly.puntos) {
      if (Math.hypot(pt.x - v.x, pt.y - v.y) <= radioIman) return { x: v.x, y: v.y, esCierreInicial: false, esIman: true };
    }
  }
  // 2. Iman a bordes/lineas existentes + expulsion si cae dentro de otro lote
  let mejorBorde = null;
  for (const poly of ESTUDIO_POLIGONOS) {
    const dentro = puntoEnPoligono(pt, poly.puntos);
    for (let i = 0; i < poly.puntos.length; i++) {
      const a = poly.puntos[i], b = poly.puntos[(i + 1) % poly.puntos.length];
      const proj = proyectarEnSegmento(pt, a, b);
      if (dentro || proj.dist <= radioIman) {
        if (!mejorBorde || proj.dist < mejorBorde.dist) mejorBorde = proj;
      }
    }
  }
  if (mejorBorde) return { x: mejorBorde.x, y: mejorBorde.y, esCierreInicial: false, esIman: true };
  return { x: pt.x, y: pt.y, esCierreInicial: false, esIman: false };
};

function buscarVerticesCercanos(x, y, radio = 18) {
  const encontrados = [];
  ESTUDIO_POLIGONOS.forEach((poly, pIdx) => {
    poly.puntos.forEach((v, vIdx) => {
      if (Math.hypot(x - v.x, y - v.y) <= radio) encontrados.push({ pIdx, vIdx, x: v.x, y: v.y });
    });
  });
  return encontrados;
}

const _redibujarBase = redibujarEstudioPlano;
window.redibujarEstudioPlano = function() {
  _redibujarBase();
  const canvas = document.getElementById("canvas-estudio-plano");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (ESTUDIO_MODO === "editar") {
    ESTUDIO_POLIGONOS.forEach(p => {
      p.puntos.forEach(v => {
        ctx.save(); ctx.fillStyle = "#0ea5e9"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(v.x, v.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      });
    });
  }
  if (ESTUDIO_VERTICE_HOVER) {
    ctx.save(); ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ESTUDIO_VERTICE_HOVER.x, ESTUDIO_VERTICE_HOVER.y, 12, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
};

// === BLOQUEO ESTRICTO DE SUPERPOSICION ENTRE LOTES ===
function segmentosSeCruzan(a, b, c, d) {
  const ccw = (p1, p2, p3) => (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
  const comparteVertice = [a, b].some(p => [c, d].some(q => Math.hypot(p.x - q.x, p.y - q.y) < 3));
  if (comparteVertice) return false;
  return (ccw(a, c, d) !== ccw(b, c, d)) && (ccw(a, b, c) !== ccw(a, b, d));
}

function tramoInvadeLoteExistente(p1, p2) {
  const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
  for (const poly of ESTUDIO_POLIGONOS) {
    const pts = poly.puntos;
    // Si el punto medio cae estrictamente dentro (lejos de bordes), invade
    let enBorde = false;
    for (let i = 0; i < pts.length; i++) {
      if (proyectarEnSegmento(mid, pts[i], pts[(i + 1) % pts.length]).dist < 4) enBorde = true;
    }
    if (!enBorde && puntoEnPoligono(mid, pts)) return true;
    // Si cruza cualquiera de los lados del poligono existente
    for (let i = 0; i < pts.length; i++) {
      if (segmentosSeCruzan(p1, p2, pts[i], pts[(i + 1) % pts.length])) return true;
    }
  }
  return false;
}

const _cerrarOrig = cerrarPoligonoEstudio;
cerrarPoligonoEstudio = function() {
  const pts = ESTUDIO_PUNTOS_ACTIVOS;
  for (let i = 0; i < pts.length; i++) {
    if (tramoInvadeLoteExistente(pts[i], pts[(i + 1) % pts.length])) {
      alert("⚠️ No se puede cerrar este lote porque uno de sus lados se sobrepone sobre otro lote ya dibujado. Usa 'Deshacer' y marca las esquinas compartidas del borde.");
      return;
    }
  }
  _cerrarOrig();
};


// === MODO TRAZAR LINEA ABIERTA + RESALTADO PROFESIONAL DE HERRAMIENTA ACTIVA ===
let ESTUDIO_LINEAS = [];
let ESTUDIO_LINEA_ACTIVA = [];

function actualizarBotonesHerramientaActiva(modo) {
  const mapaBtns = {
    mover: "btn-modo-mover",
    lote: "btn-modo-lote",
    editar: "btn-modo-editar",
    linea: "btn-modo-linea",
    calle: "btn-modo-calle"
  };
  Object.values(mapaBtns).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove("btn-herr-activa");
  });
  const activoEl = document.getElementById(mapaBtns[modo]);
  if (activoEl) activoEl.classList.add("btn-herr-activa");
}

const _activarModoOrig = activarModoDibujo;
activarModoDibujo = function(modo) {
  if (ESTUDIO_LINEA_ACTIVA.length >= 2) {
    ESTUDIO_LINEAS.push([...ESTUDIO_LINEA_ACTIVA]);
  }
  ESTUDIO_LINEA_ACTIVA = [];
  _activarModoOrig(modo);
  actualizarBotonesHerramientaActiva(modo);
  const lbl = document.getElementById("estado-estudio-plano");
  if (lbl && modo === "linea") {
    lbl.innerText = "〰️ MODO LÍNEA: Haz clic para trazar bordes de calle o vías y doble clic (o Enter) para finalizar la línea.";
  }
};

function finalizarLineaActual() {
  if (ESTUDIO_LINEA_ACTIVA.length >= 2) {
    ESTUDIO_LINEAS.push([...ESTUDIO_LINEA_ACTIVA]);
  }
  ESTUDIO_LINEA_ACTIVA = [];
  ESTUDIO_CURSOR_ACTUAL = null;
  redibujarEstudioPlano();
}

window.addEventListener("keydown", (e) => {
  if (ESTUDIO_MODO === "linea" && (e.key === "Enter" || e.key === "Escape")) {
    finalizarLineaActual();
  }
});

const _deshacerOrig = deshacerUltimoTrazo;
deshacerUltimoTrazo = function() {
  if (ESTUDIO_LINEA_ACTIVA.length > 0) {
    ESTUDIO_LINEA_ACTIVA.pop();
    if (!ESTUDIO_LINEA_ACTIVA.length) ESTUDIO_CURSOR_ACTUAL = null;
    redibujarEstudioPlano();
    return;
  }
  if (ESTUDIO_MODO === "linea" && ESTUDIO_LINEAS.length > 0) {
    ESTUDIO_LINEAS.pop();
    redibujarEstudioPlano();
    return;
  }
  _deshacerOrig();
};

const _redibujarConLineas = redibujarEstudioPlano;
window.redibujarEstudioPlano = function() {
  _redibujarConLineas();
  const canvas = document.getElementById("canvas-estudio-plano");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  // Dibujar lineas guardadas (calles/bordes)
  if (typeof dibujarPistasEnCanvas === "function") dibujarPistasEnCanvas(canvas.getContext("2d"), canvas);
  ESTUDIO_LINEAS.forEach(lin => {
    if (lin.length < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lin[0].x, lin[0].y);
    lin.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  });

  // Dibujar linea activa en progreso + guia punteada
  if (ESTUDIO_LINEA_ACTIVA.length > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([7, 5]);
    ctx.moveTo(ESTUDIO_LINEA_ACTIVA[0].x, ESTUDIO_LINEA_ACTIVA[0].y);
    ESTUDIO_LINEA_ACTIVA.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);

    const ult = ESTUDIO_LINEA_ACTIVA[ESTUDIO_LINEA_ACTIVA.length - 1];
    if (ESTUDIO_CURSOR_ACTUAL) {
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(ult.x, ult.y);
      ctx.lineTo(ESTUDIO_CURSOR_ACTUAL.x, ESTUDIO_CURSOR_ACTUAL.y);
      ctx.strokeStyle = "#5eead4";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ESTUDIO_LINEA_ACTIVA.forEach(pt => {
      ctx.fillStyle = "#14b8a6";
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }
};

guardarPlanoDesdeEstudio = async function(silencioso = false) {
  const canvas = document.getElementById("canvas-estudio-plano");
  if (!canvas) return;
  let elems = "";
  if (typeof dibujarPistasEnCanvas === "function") dibujarPistasEnCanvas(canvas.getContext("2d"), canvas);
  ESTUDIO_LINEAS.forEach(lin => {
    if (lin.length < 2) return;
    const ptsStr = lin.map(pt => pt.x + "," + pt.y).join(" ");
    elems += `<polyline points="${ptsStr}" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />`;
  });
  ESTUDIO_POLIGONOS.forEach((p) => {
    const ptsStr = p.puntos.map(pt => pt.x + "," + pt.y).join(" ");
    const estNorm = String(p.estado || "DISPONIBLE").toUpperCase();
    const colHex = estNorm === "VENDIDO" ? "#ef4444" : (estNorm === "SEPARADO" ? "#eab308" : "#22c55e");
    const clsEst = estNorm === "VENDIDO" ? "vend" : (estNorm === "SEPARADO" ? "sep" : "disp");
    elems += `<polygon id="${p.id}" class="lote ${clsEst}" points="${ptsStr}" fill="${colHex}" fill-opacity="0.45" stroke="#ffffff" stroke-width="2" stroke-opacity="0.9" />`;
    const ef = p.efectoLbl || "contorno";
    if (ef !== "oculto") {
      const pos = centroPoligonoEstudio(p);
      const tam = p.tamanoLbl || 14;
      const col = p.colorLbl || "#ffffff";
      const ang = p.anguloLbl || 0;
      const txtVal = p.textoLbl || ("LOTE " + p.lote);
      const w = Math.max(50, txtVal.length * (tam * 0.62) + 16), h = tam + 10;
      const bg = (ef === "capsula" || ef === "blanca") ? `<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="6" fill="${ef === 'blanca' ? 'rgba(255,255,255,0.9)' : 'rgba(15,23,42,0.85)'}" />` : "";
      const stk = ef === "contorno" ? ' stroke="#0f172a" stroke-width="3" paint-order="stroke"' : "";
      elems += `<g transform="translate(${pos.x},${pos.y}) rotate(${ang})" pointer-events="none">${bg}<text x="0" y="${Math.round(tam*0.35)}" fill="${col}" font-family="${p.fuenteLbl || 'sans-serif'}" font-size="${tam}" font-weight="bold" text-anchor="middle"${stk}>${txtVal}</text></g>`;
    }
  });
  ESTUDIO_CALLES.forEach((c) => {
    const tam = c.tamano || 15, col = c.color || "#38bdf8", ef = c.efecto || "capsula", w = Math.max(90, (c.texto || "").length * (tam * 0.62) + 24), h = tam + 14;
    const _fMap = { blanca: 'rgba(255,255,255,0.94)', 'ejecutiva-dorada': 'rgba(10,14,23,0.93)', 'ejecutiva-esmeralda': 'rgba(2,44,34,0.92)', 'ejecutiva-azul': 'rgba(12,30,56,0.92)', 'ejecutiva-cristal': 'rgba(15,23,42,0.52)' };
    const _bMap = { 'ejecutiva-dorada': '#fbbf24', 'ejecutiva-esmeralda': '#10b981', 'ejecutiva-azul': '#38bdf8', 'ejecutiva-cristal': 'rgba(255,255,255,0.75)' };
    const fondo = ef === "ejecutiva-lineas" ? `<line x1="${-w/2+6}" y1="${-h/2+2}" x2="${w/2-6}" y2="${-h/2+2}" stroke="${col}" stroke-width="1.6" /><line x1="${-w/2+6}" y1="${h/2-2}" x2="${w/2-6}" y2="${h/2-2}" stroke="${col}" stroke-width="1.6" />` : ((ef === "capsula" || ef === "blanca" || ef.startsWith("ejecutiva-")) ? `<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="7" fill="${_fMap[ef] || 'rgba(15,23,42,0.86)'}"${_bMap[ef] ? ` stroke="${_bMap[ef]}" stroke-width="1.6"` : ''} />` : "");
    const strokeTxt = ef === "contorno" ? ' stroke="#0f172a" stroke-width="3" paint-order="stroke"' : "";
    elems += `<g transform="translate(${c.x},${c.y}) rotate(${c.angulo || 0})">${fondo}<text x="0" y="${Math.round(tam*0.35)}" fill="${col}" font-family="${c.fuente || 'sans-serif'}" font-size="${tam}" font-weight="bold" text-anchor="middle"${strokeTxt}>${c.texto}</text></g>`;
  });
  const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvas.width} ${canvas.height}">${elems}</svg>`;
  const proyDestino = (typeof idActivo !== "undefined" && idActivo) ? idActivo : (document.getElementById("sel-proyecto-cfg")?.value || "proyecto-ejemplo-1");
  const resp = location.hostname.endsWith("github.io") ? null : await fetch("/api/guardar-plano", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      proyectoId: proyDestino,
      svgContenido: (ESTUDIO_POLIGONOS.length || ESTUDIO_LINEAS.length || ESTUDIO_CALLES.length) ? svgStr : "",
      fondoBase64: ESTUDIO_BG_DATAURL || ""
    })
  }).catch(() => null);
  let resJson = { ok: false };
  try { if (resp && resp.ok) resJson = await resp.json(); } catch (_) {}

  const svgFinal = (ESTUDIO_POLIGONOS.length || ESTUDIO_LINEAS.length || ESTUDIO_CALLES.length) ? svgStr : "";
  try { if (svgFinal) localStorage.setItem("arcocasas_svg_local_" + proyDestino, svgFinal); } catch (_) {}
  if (typeof urlsLocalesPlanos !== "undefined") urlsLocalesPlanos.svg = svgFinal ? ("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgFinal)) : "";
  if (typeof listaProyectos !== "undefined" && listaProyectos[proyDestino]) {
    listaProyectos[proyDestino].svgPlano = svgFinal;
    listaProyectos[proyDestino].archivoPlanoSvg = svgFinal ? "plano.svg" : "";
    if (listaProyectos[proyDestino].estilos) listaProyectos[proyDestino].estilos.archivoPlanoSvg = svgFinal ? "plano.svg" : "";
    if (ESTUDIO_BG_DATAURL) {
      listaProyectos[proyDestino].fondoPc = ESTUDIO_BG_DATAURL;
      const _mvExist = urlsLocalesPlanos.movil || localStorage.getItem("arcocasas_fondo_movil_" + proyDestino) || listaProyectos[proyDestino].fondoMovil || "";
      if (!_mvExist) listaProyectos[proyDestino].fondoMovil = ESTUDIO_BG_DATAURL;
    }
  }
  const inpSvg = document.getElementById("cfg-arch-svg");
  if (inpSvg) {
    inpSvg.value = svgFinal ? "plano.svg" : "";
    inpSvg.style.borderColor = svgFinal ? "#10b981" : "";
  }
  const calSvgEl = document.getElementById("cal-img-svg");
  if (calSvgEl) {
    calSvgEl.innerHTML = svgFinal || "";
    const sEl = calSvgEl.querySelector("svg");
    if (sEl) { sEl.removeAttribute("width"); sEl.removeAttribute("height"); sEl.setAttribute("preserveAspectRatio", "xMidYMid meet"); sEl.style.width = "100%"; sEl.style.height = "100%"; }
  }
  if (inpSvg) {
    inpSvg.value = svgFinal ? "plano.svg" : "";
    inpSvg.style.borderColor = "#10b981";
  }
  const calSvgDirecto = document.getElementById("cal-img-svg");
  if (calSvgDirecto && svgFinal) {
    calSvgDirecto.innerHTML = svgFinal;
    const sEl = calSvgDirecto.querySelector("svg");
    if (sEl) { sEl.removeAttribute("width"); sEl.removeAttribute("height"); sEl.setAttribute("preserveAspectRatio", "xMidYMid meet"); sEl.style.width = "100%"; sEl.style.height = "100%"; }
    inpSvg.title = "Plano SVG guardado automáticamente desde el Estudio de Planos";
  }

  if (resJson.ok || !resp || !resp.ok) {
    if (svgFinal) {
      urlsLocalesPlanos.svg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgFinal);
      try { localStorage.setItem("arcocasas_svg_local_" + proyDestino, svgFinal); } catch(_) {}
    } else {
      urlsLocalesPlanos.svg = null;
    }
    if (ESTUDIO_BG_DATAURL) {
      if (!urlsLocalesPlanos.pc && !localStorage.getItem("arcocasas_fondo_pc_" + proyDestino)) urlsLocalesPlanos.pc = ESTUDIO_BG_DATAURL;
      try { localStorage.setItem("arcocasas_bg_local_" + proyDestino, ESTUDIO_BG_DATAURL); } catch(_) {}
      const inpPc = document.getElementById("cfg-arch-pc");
      const inpMov = document.getElementById("cfg-arch-movil");
      if (inpPc) inpPc.value = "terreno.jpg";
    }
    if (!silencioso) {
      if (svgFinal) alert("✅ Plano guardado automáticamente en Archivo Plano SVG (" + ESTUDIO_POLIGONOS.length + " lotes, " + ESTUDIO_CALLES.length + " calles).");
      else alert("⚠️ Dibuja al menos 1 lote o calle en el Estudio de Planos antes de guardar el SVG.");
      if (inpMov) inpMov.value = "terreno-movil.jpg";
    }
    if (!silencioso && typeof activarCalibradorCfg === "function") {
      activarCalibradorCfg(typeof modoCalibradorActual !== "undefined" ? modoCalibradorActual : "pc");
    }
    if (!resJson.ok) {
      if (typeof guardarTodoSistema === "function") await guardarTodoSistema(silencioso);
      if (typeof setEstado === "function") setEstado("✅ Plano SVG vinculado a plano.svg y guardado en Firebase", "#4ade80");
      if (!silencioso) alert("✅ Plano SVG guardado en la nube y actualizado en el Calibrador.");
      return;
    }
    urlsLocalesPlanos.svg = null;
    if (ESTUDIO_BG_DATAURL) {
      urlsLocalesPlanos.pc = null;
      urlsLocalesPlanos.movil = null;
      const inpPc = document.getElementById("cfg-arch-pc");
      const inpMov = document.getElementById("cfg-arch-movil");
      if (inpPc) inpPc.value = "terreno.jpg";
      if (inpMov) inpMov.value = "terreno-movil.jpg";
    }
    if (typeof guardarTodoSistema === "function") await guardarTodoSistema(true);
    if (typeof activarCalibradorCfg === "function") {
      activarCalibradorCfg(modoCalibradorActual || "pc");
      const visorCal = document.getElementById("visor-calibrador-cfg");
      if (visorCal) visorCal.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    alert("✅ Plano SVG guardado y cargado en el Calibrador (proyectos/" + proyDestino + "/)");
  } else {
    alert("❌ Error al guardar plano: " + (resJson.error || "Desconocido"));
  }
};

// === EDITOR VISUAL PRO DE CALLES Y TEXTOS ===
let ESTUDIO_CALLE_SEL_IDX = -1;
let ESTUDIO_ARRASTRANDO_CALLE = false;

function abrirEditorCalle(idx) {
  ESTUDIO_CALLE_SEL_IDX = idx;
  const c = ESTUDIO_CALLES[idx];
  const panel = document.getElementById("panel-editor-calle");
  if (!c || !panel) return;
  panel.style.display = "flex";
  document.getElementById("calle-edit-texto").value = c.texto || "";
  document.getElementById("calle-edit-tam").value = c.tamano || 15;
  document.getElementById("calle-edit-ang").value = c.angulo || 0;
  const spT = document.getElementById("calle-tam-val"); if (spT) spT.textContent = (c.tamano || 16) + "px";
  const spA = document.getElementById("calle-ang-val"); if (spA) spA.textContent = (c.angulo || 0) + "°";
  document.getElementById("calle-edit-fuente").value = c.fuente || "sans-serif";
  document.getElementById("calle-edit-efecto").value = c.efecto || "capsula";
  document.getElementById("calle-edit-color").value = c.color || "#38bdf8";
  redibujarEstudioPlano();
}

function cerrarEditorCalle() {
  ESTUDIO_CALLE_SEL_IDX = -1;
  const panel = document.getElementById("panel-editor-calle");
  if (panel) panel.style.display = "none";
  redibujarEstudioPlano();
}

function actualizarPropCalle(prop, val) {
  if (ESTUDIO_CALLE_SEL_IDX < 0 || !ESTUDIO_CALLES[ESTUDIO_CALLE_SEL_IDX]) return;
  ESTUDIO_CALLES[ESTUDIO_CALLE_SEL_IDX][prop] = prop === "texto" ? String(val).toUpperCase() : val;
  if (prop === "tamano") { const spT = document.getElementById("calle-tam-val"); if (spT) spT.textContent = val + "px"; }
  if (prop === "angulo") { const spA = document.getElementById("calle-ang-val"); if (spA) spA.textContent = val + "°"; } if (typeof programarAutoSavePlano === "function") programarAutoSavePlano();
  redibujarEstudioPlano();
}

function eliminarCalleSeleccionada() {
  if (ESTUDIO_CALLE_SEL_IDX < 0) return;
  window._borrandoCalleManual = true; ESTUDIO_CALLES.splice(ESTUDIO_CALLE_SEL_IDX, 1); window._BACKUP_CALLES_ESTUDIO = ESTUDIO_CALLES.map(x => Object.assign({}, x)); window._borrandoCalleManual = false; if (typeof programarAutoSavePlano === "function") programarAutoSavePlano();
  cerrarEditorCalle();
}

function buscarCalleEnPunto(x, y) {
  for (let i = ESTUDIO_CALLES.length - 1; i >= 0; i--) {
    const c = ESTUDIO_CALLES[i];
    const tam = c.tamano || 15;
    const radio = Math.max(45, (c.texto || "").length * (tam * 0.42));
    if (Math.hypot(x - c.x, y - c.y) <= radio) return i;
  }
  return -1;
}

function dibujarCalleProCanvas(ctx, c, seleccionada) {
  const tam = c.tamano || 15;
  const fuente = c.fuente || "sans-serif";
  const color = c.color || "#38bdf8";
  const efecto = c.efecto || "capsula";
  const txt = c.texto || "CALLE";

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(((c.angulo || 0) * Math.PI) / 180);
  ctx.font = "bold " + tam + "px " + fuente;
  const w = ctx.measureText(txt).width + 26;
  const h = tam + 14;

  if (efecto === "capsula" || efecto === "blanca" || efecto.startsWith("ejecutiva-")) {
    if (efecto === "ejecutiva-lineas") {
      ctx.strokeStyle = color; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -h / 2 + 2); ctx.lineTo(w / 2 - 6, -h / 2 + 2);
      ctx.moveTo(-w / 2 + 6, h / 2 - 2); ctx.lineTo(w / 2 - 6, h / 2 - 2); ctx.stroke();
    } else {
      const fills = { blanca: "rgba(255,255,255,0.94)", "ejecutiva-dorada": "rgba(10,14,23,0.93)", "ejecutiva-esmeralda": "rgba(2,44,34,0.92)", "ejecutiva-azul": "rgba(12,30,56,0.92)", "ejecutiva-cristal": "rgba(15,23,42,0.52)" };
      const borders = { "ejecutiva-dorada": "#fbbf24", "ejecutiva-esmeralda": "#10b981", "ejecutiva-azul": "#38bdf8", "ejecutiva-cristal": "rgba(255,255,255,0.75)" };
      ctx.fillStyle = fills[efecto] || "rgba(15,23,42,0.86)";
      ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 7); ctx.fill();
      if (borders[efecto]) { ctx.strokeStyle = borders[efecto]; ctx.lineWidth = 1.6; ctx.stroke(); }
    }
  }
  if (efecto === "sombra") {
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (efecto === "contorno") {
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#0f172a";
    ctx.strokeText(txt, 0, 0);
  }
  ctx.fillStyle = color;
  ctx.fillText(txt, 0, 0);

  if (seleccionada) {
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8);
  }
  ctx.restore();
}

const _redibujarAntesCallePro = redibujarEstudioPlano;
window.redibujarEstudioPlano = function() {
  if (Array.isArray(ESTUDIO_CALLES) && ESTUDIO_CALLES.length > 0) {
    window._BACKUP_CALLES_ESTUDIO = ESTUDIO_CALLES.map(x => Object.assign({}, x));
  } else if (Array.isArray(window._BACKUP_CALLES_ESTUDIO) && window._BACKUP_CALLES_ESTUDIO.length > 0 && !window._borrandoCalleManual) {
    ESTUDIO_CALLES.splice(0, ESTUDIO_CALLES.length, ...window._BACKUP_CALLES_ESTUDIO.map(x => Object.assign({}, x)));
  }
  window._omitirCallesBase = true;
  try { _redibujarAntesCallePro(); } finally { window._omitirCallesBase = false; }
  const canvas = document.getElementById("canvas-estudio-plano");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (typeof ESTUDIO_PUNTOS_ACTIVOS !== "undefined" && ESTUDIO_PUNTOS_ACTIVOS.length > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ESTUDIO_PUNTOS_ACTIVOS[0].x, ESTUDIO_PUNTOS_ACTIVOS[0].y);
    ESTUDIO_PUNTOS_ACTIVOS.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
    if (typeof ESTUDIO_CURSOR_ACTUAL !== "undefined" && ESTUDIO_CURSOR_ACTUAL && ESTUDIO_MODO === "lote") {
      ctx.lineTo(ESTUDIO_CURSOR_ACTUAL.x, ESTUDIO_CURSOR_ACTUAL.y);
    }
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 3;
    ctx.stroke();
    if (typeof dibujarReglaEnCanvas === "function") dibujarReglaEnCanvas(ctx);
    ESTUDIO_PUNTOS_ACTIVOS.forEach((pt, idx) => {
      ctx.fillStyle = idx === 0 ? "#facc15" : "#ef4444";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, idx === 0 ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
    ctx.restore();
  }
  if (typeof ESTUDIO_LINEA_ACTIVA !== "undefined" && ESTUDIO_LINEA_ACTIVA.length > 0) {
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(ESTUDIO_LINEA_ACTIVA[0].x, ESTUDIO_LINEA_ACTIVA[0].y);
    ESTUDIO_LINEA_ACTIVA.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
    if (typeof ESTUDIO_CURSOR_ACTUAL !== "undefined" && ESTUDIO_CURSOR_ACTUAL && ESTUDIO_MODO === "linea") {
      ctx.lineTo(ESTUDIO_CURSOR_ACTUAL.x, ESTUDIO_CURSOR_ACTUAL.y);
    }
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.stroke();
    ESTUDIO_LINEA_ACTIVA.forEach((pt, idx) => {
      ctx.fillStyle = idx === 0 ? "#facc15" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
  if (Array.isArray(ESTUDIO_CALLES)) {
    ESTUDIO_CALLES.forEach((c, idx) => {
      if (!c) return;
      try {
        if (typeof dibujarCalleProCanvas === "function") {
          dibujarCalleProCanvas(ctx, c, idx === (typeof ESTUDIO_CALLE_SEL_IDX !== "undefined" ? ESTUDIO_CALLE_SEL_IDX : -1));
        } else {
          ctx.save();
          ctx.translate(Number(c.x || 0), Number(c.y || 0));
          ctx.rotate(((Number(c.angulo || 0)) * Math.PI) / 180);
          const txt = String(c.texto || "");
          const tam = Number(c.tamano || 16);
          ctx.font = "bold " + tam + "px " + (c.fuente || "sans-serif");
          const w = ctx.measureText(txt).width + 18, h = tam + 10;
          ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
          ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 6); ctx.fill();
          ctx.fillStyle = c.color || "#38bdf8";
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(txt, 0, 0);
          ctx.restore();
        }
      } catch (_) {}
    });
  }
};


// === ATAJO DE TECLADO NATIVO CMD+Z / CTRL+Z PARA DESHACER EN ESTUDIO DE PLANOS ===
window.addEventListener("keydown", (e) => {
  const esDeshacer = (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z";
  if (!esDeshacer) return;
  const tag = document.activeElement ? document.activeElement.tagName : "";
  if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
  if (typeof deshacerUltimoTrazo === "function") {
    e.preventDefault();
    deshacerUltimoTrazo();
  }
});


// === EDITOR VISUAL PRO DE ETIQUETAS DE LOTE ===
let ESTUDIO_LOTE_LBL_IDX = -1;
let ESTUDIO_ARRASTRANDO_LOTE_LBL = false;

function centroPoligonoEstudio(p) {
  const cx = Math.round(p.puntos.reduce((s, pt) => s + pt.x, 0) / p.puntos.length);
  const cy = Math.round(p.puntos.reduce((s, pt) => s + pt.y, 0) / p.puntos.length);
  if (typeof p.lblX !== "number") p.lblX = cx;
  if (typeof p.lblY !== "number") p.lblY = cy;
  if (!p.textoLbl) p.textoLbl = "LOTE " + p.lote;
  return { x: p.lblX, y: p.lblY };
}

function abrirEditorLoteLbl(idx) {
  if (typeof cerrarEditorCalle === "function") cerrarEditorCalle();
  ESTUDIO_LOTE_LBL_IDX = idx;
  const p = ESTUDIO_POLIGONOS[idx];
  const panel = document.getElementById("panel-editor-lote-lbl");
  if (!p || !panel) return;
  centroPoligonoEstudio(p);
  panel.style.display = "flex";
  document.getElementById("lote-lbl-texto").value = p.textoLbl;
  document.getElementById("lote-lbl-tam").value = p.tamanoLbl || 14;
  document.getElementById("lote-lbl-ang").value = p.anguloLbl || 0;
  document.getElementById("lote-lbl-fuente").value = p.fuenteLbl || "sans-serif";
  document.getElementById("lote-lbl-efecto").value = p.efectoLbl || "contorno";
  document.getElementById("lote-lbl-color").value = p.colorLbl || "#ffffff";
  redibujarEstudioPlano();
}

function cerrarEditorLoteLbl() {
  ESTUDIO_LOTE_LBL_IDX = -1;
  const panel = document.getElementById("panel-editor-lote-lbl");
  if (panel) panel.style.display = "none";
  redibujarEstudioPlano();
}

function actualizarPropLoteLbl(prop, val) {
  if (ESTUDIO_LOTE_LBL_IDX < 0 || !ESTUDIO_POLIGONOS[ESTUDIO_LOTE_LBL_IDX]) return;
  ESTUDIO_POLIGONOS[ESTUDIO_LOTE_LBL_IDX][prop] = val;
  redibujarEstudioPlano();
}

function buscarEtiquetaLoteEnPunto(x, y) {
  for (let i = ESTUDIO_POLIGONOS.length - 1; i >= 0; i--) {
    const pos = centroPoligonoEstudio(ESTUDIO_POLIGONOS[i]);
    const tam = ESTUDIO_POLIGONOS[i].tamanoLbl || 14;
    const radio = Math.max(26, (ESTUDIO_POLIGONOS[i].textoLbl || "").length * (tam * 0.4));
    if (Math.hypot(x - pos.x, y - pos.y) <= radio) return i;
  }
  return -1;
}

function dibujarEtiquetaLoteProCanvas(ctx, p, seleccionada) {
  const pos = centroPoligonoEstudio(p);
  const tam = p.tamanoLbl || 14;
  const fuente = p.fuenteLbl || "sans-serif";
  const color = p.colorLbl || "#ffffff";
  const efecto = p.efectoLbl || "contorno";
  const txt = p.textoLbl || ("LOTE " + p.lote);

  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(((p.anguloLbl || 0) * Math.PI) / 180);
  ctx.font = "bold " + tam + "px " + fuente;
  const w = ctx.measureText(txt).width + 18;
  const h = tam + 10;

  if (efecto === "capsula") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 6);
    ctx.fill();
  }
  if (efecto === "sombra") {
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (efecto === "contorno") {
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#0f172a";
    ctx.strokeText(txt, 0, 0);
  }
  ctx.fillStyle = color;
  ctx.fillText(txt, 0, 0);

  if (seleccionada) {
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8);
  }
  ctx.restore();
}

const _redibujarAntesLoteLbl = window.redibujarEstudioPlano;
window.redibujarEstudioPlano = function() {
  const respaldoLotes = ESTUDIO_POLIGONOS.map(p => p.lote);
  ESTUDIO_POLIGONOS.forEach(p => { p.__ocultarTextoBase = true; });
  _redibujarAntesLoteLbl();
  const canvas = document.getElementById("canvas-estudio-plano");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  // Redibujar poligonos limpios y luego sus etiquetas Pro personalizadas
  if (ESTUDIO_BG_IMG) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(ESTUDIO_BG_IMG, 0, 0, canvas.width, canvas.height);
  }
  if (typeof dibujarPistasEnCanvas === "function") dibujarPistasEnCanvas(canvas.getContext("2d"), canvas);
  ESTUDIO_LINEAS.forEach(lin => {
    if (lin.length < 2) return;
    ctx.save(); ctx.beginPath(); ctx.moveTo(lin[0].x, lin[0].y); lin.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  });
  ESTUDIO_POLIGONOS.forEach((p, idx) => {
    if (p.puntos.length < 3) return;
    ctx.beginPath(); ctx.moveTo(p.puntos[0].x, p.puntos[0].y); p.puntos.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y)); ctx.closePath();
    ctx.fillStyle = p.estado === "VENDIDO" ? "rgba(239, 68, 68, 0.48)" : (p.estado === "SEPARADO" ? "rgba(234, 179, 8, 0.48)" : "rgba(34, 197, 94, 0.42)");
    ctx.save(); ctx.setLineDash([]); ctx.fill(); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore();
    if (ESTUDIO_MODO === "editar") {
      p.puntos.forEach(v => { ctx.save(); ctx.fillStyle = "#0ea5e9"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(v.x, v.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); });
    }
    if (p.esParque || String(p.id || "").startsWith("PARQUE-") || String(p.textoLbl || p.etiquetaTxt || "").toUpperCase().includes("PARQUE")) {
      dibujarParqueEnCanvas(ctx, p);
    }
    if (typeof ESTUDIO_MODO_BLOQUE_MZ !== "undefined" && ESTUDIO_MODO_BLOQUE_MZ && !p.esParque && !String(p.id||"").startsWith("PARQUE-")) {
      const mzP = String(p.manzana || "A").toUpperCase();
      if (ESTUDIO_MZ_ACTIVA === "__TODAS__" || mzP === ESTUDIO_MZ_ACTIVA) {
        ctx.save(); ctx.beginPath(); ctx.moveTo(p.puntos[0].x, p.puntos[0].y); p.puntos.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y)); ctx.closePath();
        ctx.strokeStyle = "#c084fc"; ctx.lineWidth = 3.5; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.restore();
      }
    }
    dibujarEtiquetaLoteProCanvas(ctx, p, idx === ESTUDIO_LOTE_LBL_IDX);
  });
  if (typeof dibujarNorteYEscalaCanvas === "function") dibujarNorteYEscalaCanvas(ctx, canvas);
  if (typeof ESTUDIO_PUNTOS_ACTIVOS !== "undefined" && ESTUDIO_PUNTOS_ACTIVOS.length > 0) {
    ctx.save();
    // 1. Tramos ya fijados: línea sólida normal
    if (ESTUDIO_PUNTOS_ACTIVOS.length >= 2) {
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(ESTUDIO_PUNTOS_ACTIVOS[0].x, ESTUDIO_PUNTOS_ACTIVOS[0].y);
      ESTUDIO_PUNTOS_ACTIVOS.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // 2. Tramo activo hacia el cursor: línea punteada
    if (typeof ESTUDIO_CURSOR_ACTUAL !== "undefined" && ESTUDIO_CURSOR_ACTUAL && ESTUDIO_MODO === "lote") {
      const ultPt = ESTUDIO_PUNTOS_ACTIVOS[ESTUDIO_PUNTOS_ACTIVOS.length - 1];
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(ultPt.x, ultPt.y);
      ctx.lineTo(ESTUDIO_CURSOR_ACTUAL.x, ESTUDIO_CURSOR_ACTUAL.y);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // 3. Nubes con la medida en metros en CADA línea
    if (typeof dibujarReglaEnCanvas === "function") dibujarReglaEnCanvas(ctx);
    ESTUDIO_PUNTOS_ACTIVOS.forEach((pt, idx) => {
      ctx.fillStyle = idx === 0 ? "#facc15" : "#ef4444";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, idx === 0 ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
    ctx.restore();
  }
  if (typeof ESTUDIO_LINEA_ACTIVA !== "undefined" && ESTUDIO_LINEA_ACTIVA.length > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ESTUDIO_LINEA_ACTIVA[0].x, ESTUDIO_LINEA_ACTIVA[0].y);
    ESTUDIO_LINEA_ACTIVA.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
    if (typeof ESTUDIO_CURSOR_ACTUAL !== "undefined" && ESTUDIO_CURSOR_ACTUAL && ESTUDIO_MODO === "linea") {
      ctx.lineTo(ESTUDIO_CURSOR_ACTUAL.x, ESTUDIO_CURSOR_ACTUAL.y);
    }
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.stroke();
    ESTUDIO_LINEA_ACTIVA.forEach((pt, idx) => {
      ctx.fillStyle = idx === 0 ? "#facc15" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
  ESTUDIO_CALLES.forEach((c, idx) => dibujarCalleProCanvas(ctx, c, idx === ESTUDIO_CALLE_SEL_IDX));
};


// === CONTROLADOR CENTRALIZADO Y ÚNICO DE EVENTOS DEL CANVAS ===
let ESTUDIO_BLOQUEAR_CLICK_CANVAS = false;

function cursorPorDefectoEstudio() {
  if (ESTUDIO_MODO === "mover" || ESTUDIO_ESPACIO_PRESIONADO) return "grab";
  if (ESTUDIO_MODO === "editar") return "default";
  return "crosshair";
}

function enlazarControladorCanvasUnificado() {
  const canvas = document.getElementById("canvas-estudio-plano");
  if (!canvas || canvas.dataset.controladorUnificado === "1") return;
  canvas.dataset.controladorUnificado = "1";
  const cont = canvas.parentElement;

  const coordRaw = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: Math.round((e.clientX - r.left) * (canvas.width / r.width)),
      y: Math.round((e.clientY - r.top) * (canvas.height / r.height))
    };
  };

  const sinTrazoEnCurso = () =>
    (!ESTUDIO_PUNTOS_ACTIVOS || ESTUDIO_PUNTOS_ACTIVOS.length === 0) &&
    (!ESTUDIO_LINEA_ACTIVA || ESTUDIO_LINEA_ACTIVA.length === 0);

  canvas.oncontextmenu = (e) => e.preventDefault();

  canvas.onmousedown = (e) => {
    ESTUDIO_BLOQUEAR_CLICK_CANVAS = false;
    if (ESTUDIO_MODO === "mover" || ESTUDIO_ESPACIO_PRESIONADO || e.button === 1 || e.button === 2) {
      e.preventDefault();
      ESTUDIO_ARRASTRANDO = true;
      canvas.style.cursor = "grabbing";
      ESTUDIO_PAN_INICIO = { x: e.clientX, y: e.clientY, scrollLeft: cont.scrollLeft, scrollTop: cont.scrollTop };
      return;
    }
    if (e.button !== 0) return;
    const pt = coordRaw(e);

    if (ESTUDIO_MODO === "editar" && typeof buscarVerticesCercanos === "function") {
      const hits = buscarVerticesCercanos(pt.x, pt.y, 18);
      if (hits.length > 0) {
        e.preventDefault();
        ESTUDIO_VERTICES_ARRASTRANDO = hits;
        ESTUDIO_BLOQUEAR_CLICK_CANVAS = true;
        canvas.style.cursor = "grabbing";
        return;
      }
    }

    if (sinTrazoEnCurso() && typeof buscarEtiquetaLoteEnPunto === "function") {
      const hitLbl = buscarEtiquetaLoteEnPunto(pt.x, pt.y);
      if (hitLbl !== -1) {
        e.preventDefault();
        ESTUDIO_BLOQUEAR_CLICK_CANVAS = true;
        abrirEditorLoteLbl(hitLbl);
        ESTUDIO_ARRASTRANDO_LOTE_LBL = true;
        canvas.style.cursor = "grabbing";
        return;
      }
    }

    if (sinTrazoEnCurso() && ESTUDIO_MODO !== "lote" && ESTUDIO_MODO !== "linea" && typeof buscarCalleEnPunto === "function") {
      const hitCalle = buscarCalleEnPunto(pt.x, pt.y);
      if (hitCalle !== -1) {
        e.preventDefault();
        ESTUDIO_BLOQUEAR_CLICK_CANVAS = true;
        abrirEditorCalle(hitCalle);
        ESTUDIO_ARRASTRANDO_CALLE = true;
        canvas.style.cursor = "grabbing";
        return;
      }
    }
  };

  canvas.onmousemove = (e) => {
    if (ESTUDIO_ARRASTRANDO) {
      cont.scrollLeft = ESTUDIO_PAN_INICIO.scrollLeft - (e.clientX - ESTUDIO_PAN_INICIO.x);
      cont.scrollTop = ESTUDIO_PAN_INICIO.scrollTop - (e.clientY - ESTUDIO_PAN_INICIO.y);
      return;
    }
    const pt = coordRaw(e);

    if (typeof ESTUDIO_VERTICES_ARRASTRANDO !== "undefined" && ESTUDIO_VERTICES_ARRASTRANDO.length > 0) {
      ESTUDIO_VERTICES_ARRASTRANDO.forEach(item => {
        ESTUDIO_POLIGONOS[item.pIdx].puntos[item.vIdx].x = pt.x;
        ESTUDIO_POLIGONOS[item.pIdx].puntos[item.vIdx].y = pt.y;
      });
      ESTUDIO_VERTICE_HOVER = { x: pt.x, y: pt.y };
      redibujarEstudioPlano();
      return;
    }

    if (ESTUDIO_ARRASTRANDO_LOTE_LBL && ESTUDIO_LOTE_LBL_IDX !== -1 && ESTUDIO_POLIGONOS[ESTUDIO_LOTE_LBL_IDX]) {
      ESTUDIO_POLIGONOS[ESTUDIO_LOTE_LBL_IDX].lblX = pt.x;
      ESTUDIO_POLIGONOS[ESTUDIO_LOTE_LBL_IDX].lblY = pt.y;
      redibujarEstudioPlano();
      return;
    }

    if (ESTUDIO_ARRASTRANDO_CALLE && ESTUDIO_CALLE_SEL_IDX !== -1 && ESTUDIO_CALLES[ESTUDIO_CALLE_SEL_IDX]) {
      ESTUDIO_CALLES[ESTUDIO_CALLE_SEL_IDX].x = pt.x;
      ESTUDIO_CALLES[ESTUDIO_CALLE_SEL_IDX].y = pt.y; if (typeof programarAutoSavePlano === "function") programarAutoSavePlano();
      redibujarEstudioPlano();
      return;
    }

    if (ESTUDIO_MODO === "editar" && typeof buscarVerticesCercanos === "function") {
      const hits = buscarVerticesCercanos(pt.x, pt.y, 18);
      ESTUDIO_VERTICE_HOVER = hits.length > 0 ? { x: hits[0].x, y: hits[0].y } : null;
      redibujarEstudioPlano();
      if (hits.length > 0) { canvas.style.cursor = "move"; return; }
    }

    if (!ESTUDIO_ESPACIO_PRESIONADO && sinTrazoEnCurso() && typeof buscarEtiquetaLoteEnPunto === "function") {
      if (buscarEtiquetaLoteEnPunto(pt.x, pt.y) !== -1) {
        canvas.style.cursor = "move";
        if (ESTUDIO_CURSOR_ACTUAL) { ESTUDIO_CURSOR_ACTUAL = null; redibujarEstudioPlano(); }
        return;
      }
    }

    if (!ESTUDIO_ESPACIO_PRESIONADO && sinTrazoEnCurso() && ESTUDIO_MODO !== "lote" && ESTUDIO_MODO !== "linea" && typeof buscarCalleEnPunto === "function") {
      if (buscarCalleEnPunto(pt.x, pt.y) !== -1) { canvas.style.cursor = "move"; return; }
    }

    if (ESTUDIO_MODO === "lote" || ESTUDIO_MODO === "linea") {
      canvas.style.cursor = ESTUDIO_ESPACIO_PRESIONADO ? "grab" : "crosshair";
      ESTUDIO_CURSOR_ACTUAL = aplicarImanEsquinas(pt);
      redibujarEstudioPlano();
      return;
    }
    canvas.style.cursor = cursorPorDefectoEstudio();
  };

  canvas.onmouseleave = () => { ESTUDIO_CURSOR_ACTUAL = null; redibujarEstudioPlano(); };

  canvas.onclick = (e) => {
    if (ESTUDIO_BLOQUEAR_CLICK_CANVAS) { ESTUDIO_BLOQUEAR_CLICK_CANVAS = false; return; }
    if (ESTUDIO_ESPACIO_PRESIONADO || ESTUDIO_ARRASTRANDO) return;
    if (typeof ESTUDIO_VERTICES_ARRASTRANDO !== "undefined" && ESTUDIO_VERTICES_ARRASTRANDO.length > 0) return;

    const raw = coordRaw(e);
    if (sinTrazoEnCurso() && typeof buscarEtiquetaLoteEnPunto === "function") {
      const hitLbl = buscarEtiquetaLoteEnPunto(raw.x, raw.y);
      if (hitLbl !== -1) { abrirEditorLoteLbl(hitLbl); return; }
    }

    if (ESTUDIO_MODO !== "lote" && ESTUDIO_MODO !== "linea" && typeof buscarCalleEnPunto === "function") {
      const hitCalle = buscarCalleEnPunto(raw.x, raw.y);
      if (hitCalle !== -1) { abrirEditorCalle(hitCalle); return; }
    }

    if (ESTUDIO_MODO === "calle") {
      const nom = prompt("Nombre de la calle o avenida (Ej. AV. PRINCIPAL):");
      if (!nom) return;
      ESTUDIO_CALLES.push({ x: raw.x, y: raw.y, texto: nom.toUpperCase(), angulo: 0, tamano: 16, fuente: "sans-serif", color: "#38bdf8", efecto: "capsula" }); try { const _k = claveBorradorPlano(), _b = JSON.parse(localStorage.getItem(_k) || "{}"); _b.calles = [...ESTUDIO_CALLES]; _b.poligonos = [...ESTUDIO_POLIGONOS]; _b.hora = new Date().toLocaleTimeString("es-PE",{hour:"2-digit",minute:"2-digit",second:"2-digit"}); localStorage.setItem(_k, JSON.stringify(_b)); } catch(_) {}
      if (typeof programarAutoSavePlano === "function") programarAutoSavePlano();
      abrirEditorCalle(ESTUDIO_CALLES.length - 1);
      return;
    }

    const pt = aplicarImanEsquinas(raw);
    if (ESTUDIO_MODO === "linea") {
      if (ESTUDIO_MODO_PISTA) {
        const pSeg = ajustarEjePistaSinSuperponer(raw, canvas);
        const ultP = ESTUDIO_PISTA_ACTIVA[ESTUDIO_PISTA_ACTIVA.length - 1];
        if (ultP && Math.hypot(pSeg.x - ultP.x, pSeg.y - ultP.y) < 5) { finalizarPistaActiva(); return; }
        ESTUDIO_PISTA_ACTIVA.push(pSeg);
        redibujarEstudioPlano();
        return;
      }
      const ultLin = ESTUDIO_LINEA_ACTIVA[ESTUDIO_LINEA_ACTIVA.length - 1];
      if (ultLin && Math.hypot(pt.x - ultLin.x, pt.y - ultLin.y) < 4) return;
      ESTUDIO_LINEA_ACTIVA.push({ x: pt.x, y: pt.y });
      redibujarEstudioPlano();
      return;
    }

    if (ESTUDIO_MODO === "lote") {
      const ult = ESTUDIO_PUNTOS_ACTIVOS[ESTUDIO_PUNTOS_ACTIVOS.length - 1];
      if (ult && typeof tramoInvadeLoteExistente === "function" && tramoInvadeLoteExistente(ult, pt)) return;
      if (pt.esCierreInicial && ESTUDIO_PUNTOS_ACTIVOS.length >= 3) { ESTUDIO_CURSOR_ACTUAL = null; cerrarPoligonoEstudio(); return; }
      if (ult && Math.hypot(pt.x - ult.x, pt.y - ult.y) < 4) return;
      ESTUDIO_PUNTOS_ACTIVOS.push({ x: pt.x, y: pt.y });
      redibujarEstudioPlano();
    }
  };

  canvas.ondblclick = (e) => {
    const pt = coordRaw(e);
    if (sinTrazoEnCurso() && Array.isArray(ESTUDIO_POLIGONOS)) {
      const puntoEnPoligono = (x, y, poly) => {
        let dentro = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
          const intersecta = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi);
          if (intersecta) dentro = !dentro;
        }
        return dentro;
      };
      for (let i = ESTUDIO_POLIGONOS.length - 1; i >= 0; i--) {
        const pol = ESTUDIO_POLIGONOS[i];
        if (pol && Array.isArray(pol.puntos) && pol.puntos.length >= 3 && puntoEnPoligono(pt.x, pt.y, pol.puntos)) {
          e.preventDefault(); e.stopPropagation();
          if (typeof abrirMiniPanelLoteEstudio === "function") {
            abrirMiniPanelLoteEstudio(i);
          } else if (typeof abrirEditorLoteLbl === "function") {
            abrirEditorLoteLbl(i);
          }
          return;
        }
      }
    }
    if (sinTrazoEnCurso() && typeof buscarEtiquetaLoteEnPunto === "function") {
      const hitLbl = buscarEtiquetaLoteEnPunto(pt.x, pt.y);
      if (hitLbl !== -1) {
        e.preventDefault(); e.stopPropagation();
        abrirEditorLoteLbl(hitLbl);
        const inp = document.getElementById("lote-lbl-texto");
        if (inp) { inp.focus(); inp.select(); }
        return;
      }
    }
    if (ESTUDIO_MODO === "linea" && typeof finalizarLineaActual === "function") { e.preventDefault(); finalizarLineaActual(); }
  };

  window.addEventListener("mouseup", () => {
    let cambio = false;
    if (ESTUDIO_ARRASTRANDO) { ESTUDIO_ARRASTRANDO = false; cambio = true; }
    if (typeof ESTUDIO_VERTICES_ARRASTRANDO !== "undefined" && ESTUDIO_VERTICES_ARRASTRANDO.length > 0) { ESTUDIO_VERTICES_ARRASTRANDO = []; cambio = true; }
    if (ESTUDIO_ARRASTRANDO_LOTE_LBL) { ESTUDIO_ARRASTRANDO_LOTE_LBL = false; cambio = true; }
    if (ESTUDIO_ARRASTRANDO_CALLE) { ESTUDIO_ARRASTRANDO_CALLE = false; cambio = true; }
    if (cambio) { canvas.style.cursor = cursorPorDefectoEstudio(); redibujarEstudioPlano(); }
  });

  if (typeof actualizarBotonesHerramientaActiva === "function") actualizarBotonesHerramientaActiva(ESTUDIO_MODO);
}

setTimeout(enlazarControladorCanvasUnificado, 450);

// === PUBLICAR Y BORRAR PROYECTO DESDE BARRA SUPERIOR ===
async function publicarProyectoActual() {
  const proy = listaProyectos[idActivo] || {};
  const nombre = proy.nombreProyecto || idActivo;
  proy.publicado = true;
  listaProyectos[idActivo] = proy;
  const slugPub = String(nombre || idActivo).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || idActivo;
  try {
    const pubs = JSON.parse(localStorage.getItem("arcocasas_publicados") || "{}");
    pubs[idActivo] = true;
    pubs[slugPub] = true;
    localStorage.setItem("arcocasas_publicados", JSON.stringify(pubs));
  } catch (_) {}
  if (typeof setEstado === "function") setEstado("⏳ Guardando y publicando " + nombre + "...");
  if (typeof guardarTodoSistema === "function") await guardarTodoSistema(true);
  const fbBase = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (localStorage.getItem("arcocasas_firebase_url") || "")).replace(/\/+$/, "");
  if (fbBase && fbBase.includes(".firebaseio.com")) {
    try {
      await Promise.all([
        fetch(`${fbBase}/inmobiliaria/${idActivo}/config/publicado.json`, { method: "PUT", body: "true" }),
        fetch(`${fbBase}/inmobiliaria/publicados/${idActivo}.json`, { method: "PUT", body: "true" })
      ]);
    } catch (_) {}
  }
  if (typeof setEstado === "function") setEstado("🚀 Publicado en vivo: " + nombre);
  alert("🚀 ¡Proyecto \"" + nombre + "\" publicado! Ya está visible en el Catálogo del Cliente y del Asesor.");
}

async function borrarProyectoActual() {
  if (idActivo === "proyecto-principal" || idActivo === "proyecto-ejemplo-1" || Object.keys(listaProyectos).length <= 1) {
    alert("⚠️ No se puede eliminar el proyecto principal base.");
    return;
  }
  const proy = listaProyectos[idActivo] || {};
  const nombre = proy.nombreProyecto || idActivo;
  if (!confirm("🗑️ ¿Seguro que deseas eliminar permanentemente el proyecto \"" + nombre + "\" y toda su carpeta de planos y fotos?")) return;

  const idEliminar = idActivo;
  delete listaProyectos[idEliminar];
  localStorage.removeItem("arcocasas_excel_" + idEliminar);

  const listaIdx = Object.keys(listaProyectos).map(k => ({
    id: k,
    carpeta: "proyectos/" + k,
    nombre: (listaProyectos[k] && listaProyectos[k].nombreProyecto) ? listaProyectos[k].nombreProyecto : k
  }));
  const defId = (listaIdx.length > 0) ? listaIdx[0].id : "";
  const indiceContenido = "const LISTA_SUBPROYECTOS = " + JSON.stringify(listaIdx, null, 2) + ";\nconst PROYECTO_DEFECTO = " + JSON.stringify(defId) + ";\n";

  try {
    const _fbDel = ((typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (proy.urlFirebase || "")) || "").replace(/\/+$/, "");
    if (_fbDel && _fbDel.includes(".firebaseio.com")) {
      await Promise.allSettled([
        fetch(`${_fbDel}/inmobiliaria/${encodeURIComponent(idEliminar)}.json`, { method: "DELETE" }),
        fetch(`${_fbDel}/inmobiliaria/publicados/${encodeURIComponent(idEliminar)}.json`, { method: "DELETE" })
      ]);
    }
    await fetch("/api/borrar-proyecto", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proyectoId: idEliminar, indiceContenido })
    });
  } catch (e) {}

  idActivo = Object.keys(listaProyectos)[0] || "";
  if (typeof poblarSelectorProyectos === "function") poblarSelectorProyectos();
  if (typeof cargarFormulario === "function") cargarFormulario(idActivo);
  if (typeof guardarTodoSistema === "function") await guardarTodoSistema(true);
  alert("🗑️ Proyecto \"" + nombre + "\" eliminado correctamente.");
}

// === SINCRONIZACIÓN MULTI-PROYECTO AUTOMÁTICA EN CONFIGURADOR ===
(async function sincronizarTodosLosProyectosCfg() {
  try {
    const rIdx = await fetch("PROYECTOS_INDEX.js?t=" + Date.now());
    if (!rIdx.ok) return;
    const txtIdx = await rIdx.text();
    const listaSub = (new Function(txtIdx + "\nreturn typeof LISTA_SUBPROYECTOS !== \"undefined\" ? LISTA_SUBPROYECTOS : [];"))();
    let huboNuevos = false;
    for (const item of listaSub) {
      if (!item || !item.id || listaProyectos[item.id]) continue;
      const rutaCfg = (item.carpeta || ("proyectos/" + item.id)).replace(/\/+$/, "") + "/CONFIGURACION.js?t=" + Date.now();
      try {
        const rCfg = await fetch(rutaCfg);
        if (!rCfg.ok) continue;
        const txtCfg = await rCfg.text();
        const proyObj = (new Function(txtCfg + "\nreturn typeof PROYECTO !== \"undefined\" ? PROYECTO : null;"))();
        if (proyObj && typeof proyObj === "object") {
          listaProyectos[item.id] = proyObj;
          huboNuevos = true;
        }
      } catch (_) {}
    }
    try {
      const fbBase = (document.getElementById("inp-fb-url") && document.getElementById("inp-fb-url").value.trim())
        || (window.PROYECTO && PROYECTO.urlFirebase)
        || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
      if (fbBase && fbBase.startsWith("http")) {
        const rFb = await fetch(fbBase.replace(/\/+$/, "") + "/inmobiliaria.json?t=" + Date.now());
        if (rFb.ok) {
          const dFb = await rFb.json();
          if (dFb && typeof dFb === "object") {
            const _ignorarFb = new Set(["marca_personal", "publicados", "licencias", "config_saas"]);
            Object.entries(dFb).forEach(([k, val]) => {
              if (_ignorarFb.has(k) || !val || typeof val !== "object") return;
              const cfgRem = (val.config && typeof val.config === "object") ? val.config : ((val.config_proyecto && typeof val.config_proyecto === "object") ? val.config_proyecto : (val.nombreProyecto || val.nombreEmpresa ? val : null));
              if (cfgRem) {
                const bLocalFb = (() => { try { return JSON.parse(localStorage.getItem("arcocasas_borrador_cfg_" + k) || "null"); } catch(e) { return null; } })();
                listaProyectos[k] = Object.assign({}, listaProyectos[k] || {}, cfgRem, bLocalFb || {});
                const b64Fb = localStorage.getItem("arcocasas_logo_b64_" + k) || "";
                if (b64Fb && b64Fb.startsWith("data:image")) listaProyectos[k].logoEmpresa = b64Fb;
                const lotesArr = Array.isArray(val.lotes) ? val.lotes : (val.lotes && typeof val.lotes === "object" ? Object.values(val.lotes) : []);
                if (lotesArr.length) listaProyectos[k].inventarioLotes = lotesArr;
                huboNuevos = true;
              }
            });
          }
        }
      }
    } catch (_) {}

    if (huboNuevos) {
      ["proyecto-ejemplo-1"].forEach(defId => {
        if (listaProyectos[defId] && Object.keys(listaProyectos).length > 1) {
          const pDef = listaProyectos[defId];
          const sinDatos = (!Array.isArray(pDef.inventarioLotes) || !pDef.inventarioLotes.length) && (!pDef.nombreProyecto || pDef.nombreProyecto === "Proyecto Principal");
          if (sinDatos) delete listaProyectos[defId];
        }
      });
      if (!listaProyectos[idActivo] && Object.keys(listaProyectos).length > 0) {
        idActivo = Object.keys(listaProyectos)[0];
        window.RUTA_PROYECTO = "proyectos/" + idActivo + "/";
      }
      if (false) {
        if (false) {
        }
      }
      const fbPurga = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
      Object.keys(listaProyectos).forEach(k => {
        if (k === "proyecto-principal") return;
        const nomP = String((listaProyectos[k] && listaProyectos[k].nombreProyecto) || k).toLowerCase();
        const empP = String((listaProyectos[k] && listaProyectos[k].nombreEmpresa) || "").toLowerCase();
        if (/eucapiltos_demo_v1/.test(nomP) || /eucapiltos_demo_v1/.test(k.toLowerCase())) {
          delete listaProyectos[k];
          fetch(fbPurga + "/inmobiliaria/" + k + ".json", { method: "DELETE" }).catch(()=>{});
        }
      });
      const hKeys = Object.keys(listaProyectos).filter(k => String(listaProyectos[k]?.nombreProyecto || k).trim().toLowerCase() === "hualianta 1");
      if (hKeys.length > 1) {
        hKeys.sort((a, b) => (listaProyectos[b]?.inventarioLotes?.length || 0) - (listaProyectos[a]?.inventarioLotes?.length || 0) || (b === "hualianta-1" ? 1 : -1));
        hKeys.slice(1).forEach(dupK => {
          delete listaProyectos[dupK];
          fetch(fbPurga + "/inmobiliaria/" + dupK + ".json", { method: "DELETE" }).catch(()=>{});
        });
      }
      try { localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(listaProyectos)); } catch(_) {}
      if (!listaProyectos[idActivo] && Object.keys(listaProyectos).length > 0) {
        idActivo = Object.keys(listaProyectos)[0];
        window.RUTA_PROYECTO = "proyectos/" + idActivo + "/";
      }
      const _selP = document.getElementById("sel-proyecto-cfg");
      if (_selP) {
        _selP.innerHTML = "";
        Object.keys(listaProyectos).forEach(k => {
          const opt = document.createElement("option");
          opt.value = k;
          opt.textContent = (listaProyectos[k] && listaProyectos[k].nombreProyecto) || k;
          if (k === idActivo) opt.selected = true;
          _selP.appendChild(opt);
        });
      }
      if (idActivo && listaProyectos[idActivo] && typeof cargarFormulario === "function") {
        cargarFormulario(idActivo);
      }
    }
  } catch (_) {}
})();

function aplicarEstadoReglaUI(c,a){const b=document.getElementById("chk-"+c),i=document.getElementById("cfg-"+c);if(!b)return;if(a){b.classList.remove("off");if(i)i.style.opacity="1";}else{b.classList.add("off");if(i)i.style.opacity="0.45";}}
function toggleReglaCfg(c){const b=document.getElementById("chk-"+c);if(b)aplicarEstadoReglaUI(c,b.classList.contains("off"));}

(function(){
  const inpFb = document.getElementById("cfg-firebase-url");
  if (inpFb) {
    let timerFb = null;
    const guardarFbAuto = () => {
      const u = inpFb.value.trim().replace(new RegExp("/+$"), "");
      localStorage.setItem("arcocasas_fb_url_" + idActivo, u);
      if (u) localStorage.setItem("arcocasas_fb_url_global", u);
      if (listaProyectos[idActivo]) listaProyectos[idActivo].urlFirebase = u;
      clearTimeout(timerFb);
      timerFb = setTimeout(() => {
        if (typeof guardarTodoSistema === "function") guardarTodoSistema(true);
      }, 600);
    };
    inpFb.addEventListener("input", guardarFbAuto);
    inpFb.addEventListener("change", guardarFbAuto);
    inpFb.addEventListener("blur", guardarFbAuto);
  }
})();

function actualizarPropLoteTxt(prop, val) {
  if (typeof LOTE_SELECCIONADO_IDX !== "undefined" && Array.isArray(ESTUDIO_POLIGONOS) && ESTUDIO_POLIGONOS[LOTE_SELECCIONADO_IDX]) {
    ESTUDIO_POLIGONOS[LOTE_SELECCIONADO_IDX][prop] = val;
    if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
  }
}
function cerrarEditorLoteTxt() {
  const pnl = document.getElementById("panel-editor-lote-txt");
  if (pnl) pnl.style.display = "none";
}

function actualizarVistaPreviaMarcaWL() {
  const nom = (document.getElementById("wl-nombre")?.value || "").trim() || "Tu Inmobiliaria";
  const sub = (document.getElementById("wl-subtitulo")?.value || "").trim() || "Asesoría Inmobiliaria — Portafolio Oficial";
  const slo = (document.getElementById("wl-slogan")?.value || "").trim() || "Construye hoy tu mejor inversión.";
  const elN = document.getElementById("wl-prev-nombre"); if (elN) elN.innerText = nom;
  const elS = document.getElementById("wl-prev-sub"); if (elS) elS.innerText = sub;
  const elSl = document.getElementById("wl-prev-slogan"); if (elSl) elSl.innerText = "✨ " + slo;
  const espejo = [["wl-nombre","cfg-marca-nombre"],["wl-subtitulo","cfg-marca-sub"],["wl-cargo","cfg-marca-cargo"],["wl-slogan","cfg-marca-slogan"],["wl-logo","cfg-marca-logo"],["wl-logo","cfg-logo-ruta"]];
  espejo.forEach(([o, d]) => { const eo = document.getElementById(o), ed = document.getElementById(d); if (eo && ed) ed.value = eo.value; });
  const elHdrEmp = document.getElementById("hdr-emp"); if (elHdrEmp && nom !== "Tu Inmobiliaria") elHdrEmp.innerText = nom.toUpperCase();
  const b64 = window.__MARCA_WL_B64 || localStorage.getItem("arcocasas_marca_logo_b64") || "";
  const img = document.getElementById("wl-logo-preview");
  if (img && b64.startsWith("data:image")) {
    img.src = b64; img.style.opacity = "1";
    ["hdr-logo", "login-logo"].forEach(idH => { const elH = document.getElementById(idH); if (elH) elH.src = b64; });
  }
}
function subirFotoMarcaWL(input) {
  const file = input?.files?.[0];
  if (!file) return;
  const inp = document.getElementById("wl-logo");
  if (inp) inp.value = file.name;
  const reader = new FileReader();
  reader.onload = (e) => {
    comprimirImagenLogoAuto(e.target.result, 360, (b64Ok) => {
      window.__MARCA_WL_B64 = b64Ok;
      try { localStorage.setItem("arcocasas_marca_logo_b64", b64Ok); } catch (_) {}
      actualizarVistaPreviaMarcaWL();
    });
  };
  reader.readAsDataURL(file);
}
(function iniciarCamposMarcaWL() {
  let mpLoc = {};
  try { mpLoc = JSON.parse(localStorage.getItem("arcocasas_marca_personal") || "{}"); } catch (_) {}
  const mp = Object.assign({}, (typeof MARCA_PERSONAL !== "undefined") ? MARCA_PERSONAL : {}, mpLoc);
  const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ""; };
  setV("wl-nombre", mp.nombreAsesor || "");
  setV("wl-subtitulo", mp.subtituloAsesor || "");
  setV("wl-cargo", mp.cargoCorto || "");
  setV("wl-slogan", mp.sloganCatalogo || "");
  setV("wl-logo", mp.logoNombre || (mp.logoAsesor && !mp.logoAsesor.startsWith("data:") ? mp.logoAsesor : "logo.png"));
  if (mp.logoAsesor && mp.logoAsesor.startsWith("data:image")) window.__MARCA_WL_B64 = mp.logoAsesor;
  actualizarVistaPreviaMarcaWL();
})();

async function guardarMarcaWhiteLabel() {
  const b64 = window.__MARCA_WL_B64 || localStorage.getItem("arcocasas_marca_logo_b64") || "";
  const nomFile = (document.getElementById("wl-logo")?.value || "logo.png").trim();
  const data = {
    nombreAsesor: (document.getElementById("wl-nombre")?.value || "").trim(),
    subtituloAsesor: (document.getElementById("wl-subtitulo")?.value || "").trim(),
    cargoCorto: (document.getElementById("wl-cargo")?.value || "").trim(),
    sloganCatalogo: (document.getElementById("wl-slogan")?.value || "").trim(),
    logoNombre: nomFile,
    logoAsesor: b64.startsWith("data:image") ? b64 : nomFile
  };
  try { localStorage.setItem("arcocasas_marca_personal", JSON.stringify(data)); } catch (_) {}
  actualizarVistaPreviaMarcaWL();
  const fbBase = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (localStorage.getItem("arcocasas_firebase_url") || "")).replace(/\/+$/, "");
  if (fbBase && fbBase.includes(".firebaseio.com")) {
    try { await fetch(`${fbBase}/inmobiliaria/marca_personal.json`, { method: "PUT", body: JSON.stringify(data) }); } catch (_) {}
  }
  if (typeof setEstado === "function") setEstado("✅ Perfil Corporativo guardado y sincronizado en portada.");
  alert("✅ ¡Perfil Corporativo guardado! Ya se refleja en tu Catálogo del Cliente y del Asesor.");
}


async function subirVideoProyecto(input) {
  const files = Array.from((input && input.files) || []);
  if (!files.length) return;
  const lbl = document.getElementById("lbl-estado-video");
  const pid = (typeof idActivo !== "undefined" && idActivo) ? idActivo : "proyecto-ejemplo-1";
  const lista = obtenerGaleriaVideosProy();
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const esAnimImg = /\.(webp|gif)$/i.test(f.name || "") || /^image\/(webp|gif)/i.test(f.type || "");
    if (lbl) lbl.textContent = esAnimImg ? `⏳ Cargando animación ligera ${i + 1}/${files.length} ("${f.name}")...` : `⏳ Optimizando video ${i + 1}/${files.length} ("${f.name}") para celular...`;
    const blobComp = esAnimImg ? f : await comprimirVideoMovilAuto(f, (pct) => {
      if (lbl) lbl.textContent = `⏳ Comprimiendo video ${i + 1}/${files.length} (${pct}%) para carga rápida en móvil...`;
    });
    const dbKey = "vid_" + pid + "_" + Date.now() + "_" + i;
    await guardarBlobVideoDb(dbKey, blobComp);
    const pesoMb = (blobComp.size / (1024 * 1024)).toFixed(2);
    lista.push({ nombre: f.name, dbKey: dbKey, pesoMb: pesoMb, url: f.name });
  }
  const inpTxt = document.getElementById("cfg-video-tour");
  if (inpTxt && lista[0]) inpTxt.value = lista[0].url || lista[0].nombre || "";
  if (lbl) lbl.textContent = `✅ ${files.length} video(s) optimizado(s) y listos para celular.`;
  await renderizarListaVideosCfg();
  input.value = "";
}


async function resolverCoordenadasMaps(urlVal) {
  const u = String(urlVal || "").trim();
  const inpC = document.getElementById("cfg-coords-maps");
  if (!u || !inpC) return;
  const mDirecto = u.match(/(@|q=|ll=|!3d)(-?\d+\.\d+)(?:,|!4d)\s*(-?\d+\.\d+)/);
  if (mDirecto) {
    inpC.value = mDirecto[2] + ", " + mDirecto[3];
    return;
  }
  if (u.startsWith("http")) {
    try {
      inpC.placeholder = "⏳ Extrayendo coordenadas del enlace corto...";
      const res = await fetch("/api/resolver-maps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: u })
      });
      const data = await res.json();
      if (data && data.coords) {
        inpC.value = data.coords;
      } else {
        inpC.placeholder = "Pega latitud, longitud (ej. -11.9184, -75.3121)";
      }
    } catch (e) {}
  }
}


function exportarPaqueteMarca() {
  const campos = {};
  document.querySelectorAll("input[id^='cfg-'], select[id^='cfg-'], textarea[id^='cfg-']").forEach(el => {
    campos[el.id] = el.type === "checkbox" ? el.checked : el.value;
  });
  const paquete = {
    version: "1.0",
    fecha: new Date().toISOString(),
    proyecto: (typeof CFG !== "undefined" && CFG.nombreProyecto) ? CFG.nombreProyecto : "Proyecto",
    camposFormulario: campos,
    configuracionCompleta: typeof CFG !== "undefined" ? CFG : {}
  };
  const blob = new Blob([JSON.stringify(paquete, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  const slug = (paquete.proyecto || "Marca").replace(/[^a-zA-Z0-9_-]+/g, "_");
  a.download = "Paquete_Marca_" + slug + ".json";
  a.href = URL.createObjectURL(blob);
  a.click();
}

function importarPaqueteMarca(input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      const campos = data.camposFormulario || {};
      let aplicados = 0;
      Object.entries(campos).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (el.type === "checkbox") el.checked = Boolean(val);
        else el.value = val;
        aplicados++;
      });
      alert("✅ Paquete de marca importado (" + aplicados + " parámetros aplicados).\n\nRevisa los datos y presiona 'Guardar Cambios' para publicar.");
    } catch (e) {
      alert("❌ Archivo JSON inválido: " + e.message);
    }
    input.value = "";
  };
  r.readAsText(file);
}

window.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("barra-paquete-saas")) return;
  const target = document.querySelector("form") || document.querySelector(".contenedor") || document.body;
  const box = document.createElement("div");
  box.id = "barra-paquete-saas";
  box.style.cssText = "display:none !important;background:linear-gradient(135deg,#0f172a,#1e293b);border:1.5px solid #38bdf8;border-radius:16px;padding:14px 18px;margin:14px auto;max-width:1100px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;color:#f8fafc;box-shadow:0 8px 20px rgba(0,0,0,0.28);";
  box.innerHTML = `
    <div>
      <div style="font-size:0.72rem;font-weight:900;color:#38bdf8;letter-spacing:0.05em;">📦 CLONACIÓN Y RESPALDO MARCA BLANCA</div>
      <div style="font-size:0.84rem;color:#cbd5e1;font-weight:600;">Exporta o importa toda la identidad visual, precios y datos del proyecto en 1 clic.</div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button type="button" onclick="exportarPaqueteMarca()" style="padding:9px 14px;border-radius:10px;border:0;background:#0284c7;color:#fff;font-weight:900;font-size:0.8rem;cursor:pointer;">📤 Exportar Paquete (.json)</button>
      <label style="padding:9px 14px;border-radius:10px;border:1px solid #38bdf8;background:rgba(56,189,248,0.14);color:#7dd3fc;font-weight:900;font-size:0.8rem;cursor:pointer;">
        📥 Importar Paquete (.json)
        <input type="file" accept=".json,application/json" onchange="importarPaqueteMarca(this)" style="display:none;" />
      </label>
    </div>`;
  target.parentNode.insertBefore(box, target);
});


function clavePagosProyecto() {
  const id = (typeof idActivo !== "undefined" && idActivo) ? idActivo : ((typeof CFG !== "undefined" && CFG.id) ? CFG.id : "general");
  return "arcocasas_pagos_" + id;
}

function leerDatosPagoCfg() {
  try {
    return JSON.parse(localStorage.getItem(clavePagosProyecto()) || localStorage.getItem("arcocasas_pagos_general") || "{}");
  } catch (e) { return {}; }
}

function guardarDatosPagoCfg() {
  const datos = {
    titular: (document.getElementById("pay-titular")?.value || "").trim(),
    yapeNum: (document.getElementById("pay-yape-num")?.value || "").trim(),
    yapeQr: document.getElementById("pay-yape-qr-prev")?.dataset?.img || "",
    banco: (document.getElementById("pay-banco")?.value || "").trim(),
    cuenta: (document.getElementById("pay-cuenta")?.value || "").trim(),
    cci: (document.getElementById("pay-cci")?.value || "").trim(),
    linkPasarela: (document.getElementById("pay-link")?.value || "").trim()
  };
  localStorage.setItem(clavePagosProyecto(), JSON.stringify(datos));
  localStorage.setItem("arcocasas_pagos_general", JSON.stringify(datos));
  if (typeof NubeInmobiliaria !== "undefined" && NubeInmobiliaria.subirDatos) {
    NubeInmobiliaria.subirDatos("pagos_reserva", datos).catch(() => {});
  }
  const st = document.getElementById("pay-status-msg");
  if (st) { st.innerText = "✅ Datos de cobro guardados"; setTimeout(() => { st.innerText = ""; }, 2500); }
}

function cargarQrYapeInput(input) {
  const f = input?.files?.[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas"); c.width = 340; c.height = 340;
      c.getContext("2d").drawImage(im, 0, 0, 340, 340);
      const dataUrl = c.toDataURL("image/jpeg", 0.85);
      const prev = document.getElementById("pay-yape-qr-prev");
      if (prev) { prev.src = dataUrl; prev.style.display = "block"; prev.dataset.img = dataUrl; }
    };
    im.src = r.result;
  };
  r.readAsDataURL(f);
}

(function initPanelPagosSaaS() {
  return; // Desactivado por limpieza ejecutiva
  const montar = () => {
    if (document.getElementById("panel-pagos-saas")) return;
    const ref = document.getElementById("barra-paquete-saas") || document.querySelector("form") || document.body;
    const d = leerDatosPagoCfg();
    const box = document.createElement("div");
    box.id = "panel-pagos-saas";
    box.style.cssText = "display:none !important;background:#0f172a;border:1.5px solid #10b981;border-radius:16px;padding:14px 16px;margin:10px auto;width:calc(100% - 24px);max-width:1100px;box-sizing:border-box;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;";
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div>
          <div style="font-size:0.74rem;font-weight:900;color:#34d399;letter-spacing:0.05em;">💳 COBRO EXPRESS Y SEPARACIÓN ONLINE (QR YAPE / PLIN + TARJETA)</div>
          <div style="font-size:0.76rem;color:#94a3b8;">Toma automáticamente tu Titular, Yape/Plin y Cuenta principal desde <b>🏦 Cuentas Bancarias Oficiales</b>.</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span id="pay-status-msg" style="font-size:0.76rem;font-weight:800;color:#6ee7b7;"></span>
          <button type="button" onclick="sincronizarPasarelaDesdeCuentasCfg();guardarDatosPagoCfg();" style="padding:8px 13px;border-radius:10px;border:0;background:#10b981;color:#022c22;font-weight:900;font-size:0.78rem;cursor:pointer;">💾 Guardar Cobro Express</button>
        </div>
      </div>
      <div style="display:none;">
        <input id="pay-titular" value="${d.titular||""}" />
        <input id="pay-yape-num" value="${d.yapeNum||""}" />
        <input id="pay-banco" value="${d.banco||""}" />
        <input id="pay-cuenta" value="${d.cuenta||""}" />
        <input id="pay-cci" value="${d.cci||""}" />
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
        <div style="flex:1;min-width:240px;">
          <label style="display:block;font-size:0.68rem;font-weight:800;color:#94a3b8;margin-bottom:4px;">LINK PAGO CON TARJETA (CULQI / MERCADOPAGO / NIUBIZ — OPCIONAL)</label>
          <input id="pay-link" value="${d.linkPasarela||""}" placeholder="https://culqi.com... (dejar vacío si solo cobras con Yape/Banco)" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:8px;color:#fff;font-size:0.8rem;" />
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <label style="padding:8px 13px;border-radius:9px;border:1px solid #34d399;background:rgba(16,185,129,0.16);color:#6ee7b7;font-size:0.78rem;font-weight:800;cursor:pointer;white-space:nowrap;">
            📷 Subir QR Yape / Plin
            <input type="file" accept="image/*" onchange="cargarQrYapeInput(this)" style="display:none;" />
          </label>
          <img id="pay-yape-qr-prev" src="${d.yapeQr||""}" data-img="${d.yapeQr||""}" style="width:52px;height:52px;border-radius:10px;object-fit:cover;border:1.5px solid #34d399;background:#fff;display:${d.yapeQr?'block':'none'};" />
        </div>
      </div>`;
    if (ref && ref.parentNode) ref.parentNode.insertBefore(box, ref.nextSibling);
  };
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", montar); else montar();
})();




document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { const cnv = document.getElementById('canvas-estudio-plano'); if (cnv && cnv.offsetParent !== null) { e.preventDefault(); deshacerUltimoEstudio(); } } });

window.addEventListener("dblclick", e => {
  if (ESTUDIO_MODO_PISTA && e.target?.id === "canvas-estudio-plano") {
    e.preventDefault();
    finalizarPistaActiva();
  }
}, true);
document.addEventListener("keydown", e => {
  if (ESTUDIO_MODO_PISTA && e.key === "Enter") { e.preventDefault(); finalizarPistaActiva(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    if (ESTUDIO_PISTA_ACTIVA.length > 0) { e.preventDefault(); ESTUDIO_PISTA_ACTIVA.pop(); redibujarEstudioPlano(); }
    else if (ESTUDIO_PISTA_SEL_IDX >= 0 && ESTUDIO_PISTAS.length > 0) { e.preventDefault(); borrarPistaSeleccionada(); }
  }
});


let ESTUDIO_PISTA_ARRASTRANDO = null;
let ESTUDIO_PISTA_SEL_IDX = -1;
let ESTUDIO_PISTA_LAST_PT = null;

function buscarPistaEnPunto(x, y) {
  if (typeof ESTUDIO_PISTAS === "undefined" || !ESTUDIO_PISTAS.length) return -1;
  const tol = Math.max(24, (typeof ESTUDIO_ANCHO_PISTA !== "undefined" ? ESTUDIO_ANCHO_PISTA : 26) * 0.85);
  for (let i = ESTUDIO_PISTAS.length - 1; i >= 0; i--) {
    const pts = ESTUDIO_PISTAS[i].puntos || [];
    for (let j = 0; j < pts.length - 1; j++) {
      const proy = typeof proyectarEnSegmento === "function" ? proyectarEnSegmento({ x, y }, pts[j], pts[j + 1]) : pts[j];
      if (Math.hypot(x - proy.x, y - proy.y) <= tol) return i;
    }
  }
  return -1;
}

(function initArrastrePistas1Clic() {
  if (window._pistaDragGlobalOk) return;
  window._pistaDragGlobalOk = true;
  const getPt = (e, cnv) => {
    const r = cnv.getBoundingClientRect();
    return {
      x: Math.round((e.clientX - r.left) * (cnv.width / r.width)),
      y: Math.round((e.clientY - r.top) * (cnv.height / r.height))
    };
  };

  document.addEventListener("mousedown", (e) => {
    const cnv = e.target && e.target.id === "canvas-estudio-plano" ? e.target : null;
    if (!cnv) return;
    if (typeof ESTUDIO_PISTA_ACTIVA !== "undefined" && ESTUDIO_PISTA_ACTIVA.length > 0) return;
    if (typeof ESTUDIO_PUNTOS_ACTIVOS !== "undefined" && ESTUDIO_PUNTOS_ACTIVOS.length > 0) return;
    if (typeof ESTUDIO_MODO !== "undefined" && (ESTUDIO_MODO === "lote" || ESTUDIO_MODO === "calle")) return;
    const pt = getPt(e, cnv);
    const hit = typeof buscarPistaEnPunto === "function" ? buscarPistaEnPunto(pt.x, pt.y) : -1;
    if (hit !== -1) {
      e.preventDefault();
      e.stopImmediatePropagation();
      ESTUDIO_PISTA_ARRASTRANDO = hit;
      ESTUDIO_PISTA_SEL_IDX = hit;
      ESTUDIO_PISTA_LAST_PT = pt;
      cnv.style.cursor = "grabbing";
    }
  }, true);

  document.addEventListener("mousemove", (e) => {
    if (ESTUDIO_PISTA_ARRASTRANDO === null || !ESTUDIO_PISTA_LAST_PT) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const cnv = document.getElementById("canvas-estudio-plano");
    if (!cnv) return;
    const pt = getPt(e, cnv);
    const dx = pt.x - ESTUDIO_PISTA_LAST_PT.x;
    const dy = pt.y - ESTUDIO_PISTA_LAST_PT.y;
    const pista = ESTUDIO_PISTAS[ESTUDIO_PISTA_ARRASTRANDO];
    if (pista && pista.puntos && pista.puntos.length) {
      const m = Math.ceil(((typeof ESTUDIO_ANCHO_PISTA !== "undefined" ? ESTUDIO_ANCHO_PISTA : 26) + 13) / 2);
      const minX = Math.min(...pista.puntos.map(p => p.x)), maxX = Math.max(...pista.puntos.map(p => p.x));
      const minY = Math.min(...pista.puntos.map(p => p.y)), maxY = Math.max(...pista.puntos.map(p => p.y));
      const dxSafe = Math.max(m - minX, Math.min((cnv.width - m) - maxX, dx));
      const dySafe = Math.max(m - minY, Math.min((cnv.height - m) - maxY, dy));
      pista.puntos = pista.puntos.map(p => ({ x: p.x + dxSafe, y: p.y + dySafe }));
      ESTUDIO_PISTA_LAST_PT = pt;
      if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
    }
  }, true);

  document.addEventListener("mouseup", (e) => {
    if (ESTUDIO_PISTA_ARRASTRANDO !== null) {
      e.stopImmediatePropagation();
      ESTUDIO_PISTA_ARRASTRANDO = null;
      ESTUDIO_PISTA_LAST_PT = null;
      const cnv = document.getElementById("canvas-estudio-plano");
      if (cnv) cnv.style.cursor = "grab";
    }
  }, true);
})();

document.addEventListener("keydown", e => {
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if ((e.key === "Delete" || e.key === "Backspace") && ESTUDIO_PISTA_SEL_IDX >= 0 && ESTUDIO_PISTAS.length > 0) {
    e.preventDefault();
    borrarPistaSeleccionada();
  }
});


(function initArrastreNorte() {
  if (window._norteDragBound) return;
  window._norteDragBound = true;
  let dragN = false;
  const getPt = (e, cnv) => {
    const r = cnv.getBoundingClientRect();
    return { x: Math.round((e.clientX - r.left) * (cnv.width / r.width)), y: Math.round((e.clientY - r.top) * (cnv.height / r.height)) };
  };
  document.addEventListener("mousedown", e => {
    if (!ESTUDIO_NORTE_ACTIVO || e.target?.id !== "canvas-estudio-plano") return;
    const pt = getPt(e, e.target);
    const cx = ESTUDIO_NORTE_POS.x || (e.target.width - 78), cy = ESTUDIO_NORTE_POS.y || 68;
    if (Math.abs(pt.x - cx) <= 58 && Math.abs(pt.y - cy) <= 56) {
      e.preventDefault(); e.stopImmediatePropagation(); dragN = true;
    }
  }, true);
  document.addEventListener("mousemove", e => {
    if (!dragN) return;
    const cnv = document.getElementById("canvas-estudio-plano"); if (!cnv) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const pt = getPt(e, cnv);
    ESTUDIO_NORTE_POS = { x: Math.max(60, Math.min(cnv.width - 60, pt.x)), y: Math.max(50, Math.min(cnv.height - 68, pt.y)) };
    if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
  }, true);
  document.addEventListener("mouseup", () => { dragN = false; }, true);
})();

window.addEventListener('load', () => setTimeout(verificarBorradorPlanoPendiente, 700));

document.addEventListener("mouseup", e => { if (e.target?.id === "canvas-estudio-plano" && typeof programarAutoSavePlano === "function") programarAutoSavePlano(); }, true);


if (typeof redibujarEstudioPlano === "function" && !window._nubesWrapDefinitivo) {
  window._nubesWrapDefinitivo = true;
  const _origRedib = redibujarEstudioPlano;
  redibujarEstudioPlano = function() {
    _origRedib.apply(this, arguments);
    const cnv = document.getElementById("canvas-estudio-plano");
    if (cnv) {
      const ctxF = cnv.getContext("2d");
      if (typeof dibujarReglaEnCanvas === "function") dibujarReglaEnCanvas(ctxF);
    }
  };
}


if (!window._rafNubesBound) {
  window._rafNubesBound = true;
  document.addEventListener("mousemove", (e) => {
    if (e.target && e.target.id === "canvas-estudio-plano") {
      requestAnimationFrame(() => {
        const cnv = document.getElementById("canvas-estudio-plano");
        if (cnv && typeof dibujarReglaEnCanvas === "function") {
          dibujarReglaEnCanvas(cnv.getContext("2d"));
        }
      });
    }
  }, false);
}


let ESTUDIO_LOTE_EDIT_IDX = -1;

function abrirMiniPanelLoteEstudio(idx) {
  if (typeof ESTUDIO_POLIGONOS === "undefined" || !ESTUDIO_POLIGONOS[idx]) return;
  const p = ESTUDIO_POLIGONOS[idx];
  if (p.esParque || String(p.id || "").startsWith("PARQUE-")) return;
  ESTUDIO_LOTE_EDIT_IDX = idx;

  let modal = document.getElementById("modal-minipanel-lote");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "modal-minipanel-lote";
    modal.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.75);backdrop-filter:blur(4px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
    modal.onclick = e => { if (e.target === modal) modal.style.display = "none"; };
    document.body.appendChild(modal);
  }

  const est = String(p.estado || "DISPONIBLE").toUpperCase();
  modal.innerHTML = `<style>#modal-minipanel-lote input,#modal-minipanel-lote select,#modal-minipanel-lote input:focus,#modal-minipanel-lote select:focus{background:#1e293b !important;color:#f8fafc !important;-webkit-text-fill-color:#f8fafc !important;border-color:#38bdf8 !important;outline:none !important;}#modal-minipanel-lote #mp-lote-precio,#modal-minipanel-lote #mp-lote-precio:focus{color:#fde047 !important;-webkit-text-fill-color:#fde047 !important;}#modal-minipanel-lote option{background:#0f172a !important;color:#f8fafc !important;}</style><div style="background:#0f172a;border:1.5px solid #38bdf8;border-radius:18px;max-width:400px;width:100%;padding:20px;color:#f8fafc;font-family:system-ui,sans-serif;box-shadow:0 20px 45px rgba(0,0,0,0.65);">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <div>
        <div style="font-size:0.68rem;font-weight:900;color:#38bdf8;letter-spacing:0.06em;">✏️ EDICIÓN RÁPIDA DE UNIDAD</div>
        <h3 style="margin:2px 0 0;font-size:1.05rem;font-weight:900;">${p.id || ("LOTE " + p.lote)}</h3>
      </div>
      <button type="button" onclick="document.getElementById('modal-minipanel-lote').style.display='none'" style="background:#1e293b;border:0;color:#cbd5e1;border-radius:8px;padding:4px 9px;cursor:pointer;">✕</button>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
      <div><label style="font-size:0.7rem;color:#94a3b8;">Manzana / Sector</label><input id="mp-lote-mz" value="${p.manzana || 'A'}" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;font-weight:800;" /></div>
      <div><label style="font-size:0.7rem;color:#94a3b8;">N° Unidad</label><input id="mp-lote-num" value="${p.lote || '01'}" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;font-weight:800;" /></div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
      <div><label style="font-size:0.7rem;color:#94a3b8;">Área (m²)</label><input id="mp-lote-area" value="${p.area || '120.00 m2'}" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;" /></div>
      <div><label style="font-size:0.7rem;color:#94a3b8;">Precio (S/)</label><input id="mp-lote-precio" type="number" value="${p.precio || 45000}" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fde047;font-weight:900;" /></div>
    </div>

    <div style="margin-bottom:10px;">
      <label style="font-size:0.7rem;color:#94a3b8;">Medidas Perimétricas</label>
      <input id="mp-lote-med" value="${p.medidas || '6.00 x 20.00'}" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:7px;color:#fff;" />
    </div>

    <div style="margin-bottom:14px;">
      <label style="font-size:0.7rem;color:#94a3b8;display:block;margin-bottom:5px;">Estado Comercial</label>
      <select id="mp-lote-est" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:8px;color:#fff;font-weight:800;">
        <option value="DISPONIBLE" ${est === "DISPONIBLE" ? "selected" : ""}>🟢 DISPONIBLE (Verde)</option>
        <option value="SEPARADO" ${est === "SEPARADO" ? "selected" : ""}>🟡 SEPARADO (Ámbar)</option>
        <option value="VENDIDO" ${est === "VENDIDO" ? "selected" : ""}>🔴 VENDIDO (Rojo)</option>
      </select>
    </div>

    <div style="display:flex;gap:8px;">
      <button type="button" onclick="eliminarLoteDesdeMiniPanel()" style="padding:10px 12px;border-radius:10px;border:1px solid #ef4444;background:rgba(239,68,68,0.16);color:#fca5a5;font-weight:800;font-size:0.78rem;cursor:pointer;">🗑️ Eliminar</button>
      <button type="button" onclick="guardarMiniPanelLoteEstudio()" style="flex:1;padding:10px;border-radius:10px;border:0;background:#16a34a;color:#fff;font-weight:900;font-size:0.84rem;cursor:pointer;">💾 Aplicar Cambios</button>
    </div>
  </div>`;
  modal.style.display = "flex";
}

function guardarMiniPanelLoteEstudio() {
  if (ESTUDIO_LOTE_EDIT_IDX < 0 || !ESTUDIO_POLIGONOS[ESTUDIO_LOTE_EDIT_IDX]) return;
  const p = ESTUDIO_POLIGONOS[ESTUDIO_LOTE_EDIT_IDX];
  const idViejo = p.id;
  const mz = (document.getElementById("mp-lote-mz")?.value || "A").trim().toUpperCase();
  const num = (document.getElementById("mp-lote-num")?.value || "01").trim();
  const area = (document.getElementById("mp-lote-area")?.value || "120.00 m2").trim();
  const precio = Number(document.getElementById("mp-lote-precio")?.value || 45000);
  const med = (document.getElementById("mp-lote-med")?.value || "6.00 x 20.00").trim();
  const estado = (document.getElementById("mp-lote-est")?.value || "DISPONIBLE").toUpperCase();
  const idNuevo = "LOTE-" + mz + "-" + num;

  p.id = idNuevo;
  p.manzana = mz;
  p.lote = num;
  p.textoLbl = "LOTE " + num;
  p.etiquetaTxt = "LOTE " + num;
  p.area = area;
  p.precio = precio;
  p.medidas = med;
  p.estado = estado;

  if (typeof listaProyectos !== "undefined" && listaProyectos[idActivo]) {
    listaProyectos[idActivo].inventarioLotes = listaProyectos[idActivo].inventarioLotes || [];
    const estTabla = estado === "VENDIDO" ? "Vendido" : (estado === "SEPARADO" ? "Separado" : "Disponible");
    const fila = { id: idNuevo, manzana: mz, lote: num, area, precio, estado: estTabla, medidas: med };
    const idxT = listaProyectos[idActivo].inventarioLotes.findIndex(x => String(x.id).toUpperCase() === String(idViejo).toUpperCase() || String(x.id).toUpperCase() === idNuevo);
    if (idxT !== -1) listaProyectos[idActivo].inventarioLotes[idxT] = fila;
    else listaProyectos[idActivo].inventarioLotes.push(fila);
    localStorage.setItem("arcocasas_excel_" + idActivo, JSON.stringify(listaProyectos[idActivo].inventarioLotes));
    if (typeof renderizarTablaExcel === "function") renderizarTablaExcel(idActivo);
  }

  document.getElementById("modal-minipanel-lote").style.display = "none";
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

function eliminarLoteDesdeMiniPanel() {
  if (ESTUDIO_LOTE_EDIT_IDX < 0 || !ESTUDIO_POLIGONOS[ESTUDIO_LOTE_EDIT_IDX]) return;
  const elim = ESTUDIO_POLIGONOS.splice(ESTUDIO_LOTE_EDIT_IDX, 1)[0];
  ESTUDIO_LOTE_EDIT_IDX = -1;
  if (elim && typeof listaProyectos !== "undefined" && listaProyectos[idActivo]?.inventarioLotes) {
    listaProyectos[idActivo].inventarioLotes = listaProyectos[idActivo].inventarioLotes.filter(x => String(x.id).toUpperCase() !== String(elim.id).toUpperCase());
    localStorage.setItem("arcocasas_excel_" + idActivo, JSON.stringify(listaProyectos[idActivo].inventarioLotes));
    if (typeof renderizarTablaExcel === "function") renderizarTablaExcel(idActivo);
  }
  document.getElementById("modal-minipanel-lote").style.display = "none";
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
}

(function initDblClickMiniPanelLote() {
  if (window._dblClickLoteBound) return;
  window._dblClickLoteBound = true;
  document.addEventListener("dblclick", e => {
    const cnv = e.target && e.target.id === "canvas-estudio-plano" ? e.target : null;
    if (!cnv) return;
    if (typeof ESTUDIO_MODO_PISTA !== "undefined" && ESTUDIO_MODO_PISTA) return;
    if (typeof ESTUDIO_PUNTOS_ACTIVOS !== "undefined" && ESTUDIO_PUNTOS_ACTIVOS.length > 0) return;
    const r = cnv.getBoundingClientRect();
    const pt = { x: Math.round((e.clientX - r.left) * (cnv.width / r.width)), y: Math.round((e.clientY - r.top) * (cnv.height / r.height)) };
    if (typeof ESTUDIO_POLIGONOS !== "undefined" && typeof puntoEnPoligono === "function") {
      for (let i = ESTUDIO_POLIGONOS.length - 1; i >= 0; i--) {
        const p = ESTUDIO_POLIGONOS[i];
        if (!p.esParque && !String(p.id || "").startsWith("PARQUE-") && p.puntos?.length >= 3 && puntoEnPoligono(pt, p.puntos)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          abrirMiniPanelLoteEstudio(i);
          return;
        }
      }
    }
  }, true);
})();


function aplicarTemaMarcaPreset(tema) {
  const presets = {
    confianza: { p: "#0284c7", s: "#16a34a", f: "#070d19", d: "#4ade80", sep: "#facc15", v: "#fb7185", nota: "🛡️ Azul Institucional: proyecta seguridad jurídica, seriedad y respaldo SUNARP." },
    eco:       { p: "#059669", s: "#16a34a", f: "#041610", d: "#34d399", sep: "#fbbf24", v: "#f87171", nota: "🌿 Verde Esmeralda: comunica crecimiento patrimonial, naturaleza y lotes campestres." },
    plusvalia: { p: "#d97706", s: "#16a34a", f: "#0c0a09", d: "#4ade80", sep: "#facc15", v: "#f43f5e", nota: "👑 Dorado & Grafito: transmite exclusividad, estatus y alta rentabilidad VIP." },
    hogar:     { p: "#ea580c", s: "#16a34a", f: "#170e0b", d: "#4ade80", sep: "#facc15", v: "#fb7185", nota: "🧱 Terracota Cálido: evoca hogar, estabilidad familiar y pertenencia." }
  };
  const t = presets[tema];
  if (!t) return;
  const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  setV("cfg-col-primario", t.p);
  setV("cfg-col-secundario", t.s);
  setV("cfg-col-fondo", t.f);
  setV("cfg-col-disp", t.d);
  setV("cfg-col-sep", t.sep);
  setV("cfg-col-vend", t.v);
  window._notaPsicoMarca = t.nota || "";
  if (typeof actualizarVistaPrevia === "function") actualizarVistaPrevia();
  actualizarMiniPreviewMarca();
}

function actualizarMiniPreviewMarca() {
  const box = document.getElementById("mini-preview-marca");
  if (!box) return;
  const p = document.getElementById("cfg-col-primario")?.value || "#0284c7";
  const s = document.getElementById("cfg-col-secundario")?.value || "#16a34a";
  const f = document.getElementById("cfg-col-fondo")?.value || "#070d19";
  const d = document.getElementById("cfg-col-disp")?.value || "#4ade80";
  const sep = document.getElementById("cfg-col-sep")?.value || "#facc15";
  const v = document.getElementById("cfg-col-vend")?.value || "#fb7185";
  const fuente = document.getElementById("cfg-fuente")?.value || "'Plus Jakarta Sans', sans-serif";
  const b1 = document.getElementById("cfg-badge-1")?.value || "📜 SUNARP";
  const esClaro = f.toLowerCase() === "#f8fafc" || f.toLowerCase() === "#ffffff";
  box.style.background = f;
  box.style.fontFamily = fuente;
  box.style.color = esClaro ? "#0f172a" : "#f8fafc";
  box.innerHTML = `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
      <span style="font-size:0.72rem;font-weight:900;opacity:0.85;">${window._notaPsicoMarca || "VISTA PREVIA DE MARCA:"}</span>
      <span style="background:${p};color:#fff;padding:4px 10px;border-radius:8px;font-size:0.75rem;font-weight:800;">Botón Primario</span>
      <span style="background:${s};color:#fff;padding:4px 10px;border-radius:8px;font-size:0.75rem;font-weight:800;">WhatsApp</span>
      <span style="border:1px solid ${p};padding:3px 9px;border-radius:99px;font-size:0.72rem;font-weight:700;">${b1}</span>
    </div>
    <div style="display:flex;gap:6px;font-size:0.72rem;font-weight:900;color:#0f172a;">
      <span style="background:${d};padding:3px 8px;border-radius:6px;">Disponible</span>
      <span style="background:${sep};padding:3px 8px;border-radius:6px;">Separado</span>
      <span style="background:${v};color:#fff;padding:3px 8px;border-radius:6px;">Vendido</span>
    </div>`;
}

window.addEventListener('load', () => setTimeout(actualizarMiniPreviewMarca, 500));


async function subirFotoMarcaAsesor(file) {
  if (!file) return;
  const ext = (file.name.split(".").pop() || "png").toLowerCase();
  const nomDestino = "logo-gerente." + ext;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    const rawUrl = ev.target.result;
    const guardarLogoOpt = (finalUrl) => {
      window.__LOGO_DATA_URL_CFG = finalUrl;
      const pidNow = (typeof idActivo !== "undefined" && idActivo) ? idActivo : "default";
      try { localStorage.setItem("arcocasas_logo_b64_" + pidNow, finalUrl); } catch(e) {}
      const imgP = document.getElementById("prev-logo-img");
      if (imgP) imgP.src = finalUrl;
      if (typeof guardarFormularioEnMemoria === "function") guardarFormularioEnMemoria();
    };
    const tmpImg = new Image();
    tmpImg.onload = () => {
      try {
        const maxW = 320, esc = Math.min(1, maxW / (tmpImg.width || maxW));
        const cv = document.createElement("canvas");
        cv.width = Math.round((tmpImg.width || maxW) * esc);
        cv.height = Math.round((tmpImg.height || maxW) * esc);
        cv.getContext("2d").drawImage(tmpImg, 0, 0, cv.width, cv.height);
        guardarLogoOpt(cv.toDataURL("image/png"));
      } catch(e) { guardarLogoOpt(rawUrl); }
    };
    tmpImg.onerror = () => guardarLogoOpt(rawUrl);
    tmpImg.src = rawUrl;
    window._previewLogoAsesorDataUrl = dataUrl;
    const inp = document.getElementById("cfg-marca-logo");
    if (inp) inp.value = nomDestino;
    actualizarMiniPreviewAsesor();
    try {
      await fetch("/api/guardar_archivo_binario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ruta: nomDestino, base64: dataUrl })
      });
    } catch (e) {}
  };
  reader.readAsDataURL(file);
}

function actualizarMiniPreviewAsesor() {
  const box = document.getElementById("mini-preview-asesor");
  if (!box) return;
  const nom = document.getElementById("cfg-marca-nombre")?.value || "Asesor Inmobiliario";
  const cargo = document.getElementById("cfg-marca-cargo")?.value || "Asesor Inmobiliario";
  const slogan = document.getElementById("cfg-marca-slogan")?.value || "Construye hoy tu mejor inversión.";
  const logoArch = document.getElementById("cfg-marca-logo")?.value || "logo-gerente.png";
  const srcImg = window._previewLogoAsesorDataUrl || (logoArch + "?t=" + Math.floor(Date.now() / 10000));

  box.innerHTML = `<img src="${srcImg}" onerror="this.style.display='none'" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #38bdf8;flex-shrink:0;" />
    <div style="min-width:0;">
      <div style="font-size:0.65rem;font-weight:900;color:#38bdf8;letter-spacing:0.06em;">VISTA PREVIA EN PORTADA</div>
      <div style="font-size:0.92rem;font-weight:900;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${nom}</div>
      <div style="font-size:0.74rem;color:#cbd5e1;">${cargo}</div>
      <div style="font-size:0.7rem;color:#94a3b8;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">"${slogan}"</div>
    </div>`;
}

window.addEventListener('load', () => setTimeout(actualizarMiniPreviewAsesor, 550));


function subirYPrevisualizarLogoCorp(input) {
  if (typeof previsualizarLogoLocal === "function") { previsualizarLogoLocal(input); return; }
  const file = input?.files?.[0];
  if (!file) return;
  const ext = (file.name.split(".").pop() || "png").toLowerCase();
  const nomDestino = file.name || ("logo." + ext);
  const reader = new FileReader();
  reader.onload = async (ev) => {
    const dataUrl = ev.target.result;
    const inp = document.getElementById("cfg-logo-ruta");
    if (inp) inp.value = nomDestino;
    try {
      await fetch("/api/guardar_archivo_binario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ruta: nomDestino, base64: dataUrl })
      });
    } catch (e) {}
  };
  reader.readAsDataURL(file);
}

function aplicarEncuadreLogoCorp(modo) {
  const imgPrev = document.querySelector("#prev-logo-img, .prev-logo-box img, [id*='prev-logo']");
  if (!imgPrev) return;
  if (modo === "circular") {
    imgPrev.style.borderRadius = "50%";
    imgPrev.style.objectFit = "cover";
    imgPrev.style.background = "#ffffff";
    imgPrev.style.width = "48px";
  } else if (modo === "horizontal") {
    imgPrev.style.borderRadius = "6px";
    imgPrev.style.objectFit = "contain";
    imgPrev.style.background = "transparent";
    imgPrev.style.width = "auto";
    imgPrev.style.maxWidth = "150px";
  } else {
    imgPrev.style.borderRadius = "10px";
    imgPrev.style.objectFit = "contain";
    imgPrev.style.background = "#ffffff";
    imgPrev.style.width = "48px";
  }
}

function aplicarLogoComoFavicon() {
  const ruta = document.getElementById("cfg-logo-ruta")?.value || "logo.png";
  let link = document.querySelector("link[rel*='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = ruta + "?v=" + Date.now();
  const btn = event?.target;
  if (btn) {
    const orig = btn.innerText;
    btn.innerText = "✅ Favicon Aplicado";
    setTimeout(() => { btn.innerText = orig; }, 1800);
  }
}


function actualizarEstadoDocLegal(inpId) {
  const val = (document.getElementById(inpId)?.value || "").trim();
  const badge = document.getElementById("badge-" + inpId);
  if (!badge) return;
  if (val) {
    badge.innerText = "● Visible al cliente";
    badge.style.color = "#4ade80";
  } else {
    badge.innerText = "○ Oculto (En trámite)";
    badge.style.color = "#94a3b8";
  }
}

async function verPdfLegal(inpId) {
  const val = (document.getElementById(inpId)?.value || "").trim();
  if (!val) { alert("⚠️ Este documento está oculto o vacío. Pulsa '📤 Subir' para cargar un PDF."); return; }
  const ruta = (typeof RUTA_PROYECTO !== "undefined" && !val.startsWith("http") && !val.startsWith("proyectos/")) ? (RUTA_PROYECTO + val) : val;
  try {
    const r = await fetch(ruta + "?t=" + Date.now(), { method: "HEAD" });
    if (!r.ok) { alert("⚠️ El archivo '" + val + "' aún no existe en la carpeta del proyecto. Pulsa '📤 Subir' para cargarlo."); return; }
  } catch (e) {}
  window.open(ruta + "?t=" + Date.now(), "_blank");
}

function limpiarDocLegal(inpId, rutaDef) {
  const inp = document.getElementById(inpId);
  if (!inp) return;
  if (inp.value.trim()) {
    inp.value = "";
  } else if (rutaDef) {
    inp.value = rutaDef;
  }
  actualizarEstadoDocLegal(inpId);
}

function subirPdfLegalDirecto(input, inpId, rutaDefecto) {
  const file = input?.files?.[0];
  if (!file) return;
  const destinoRel = rutaDefecto || ("documentos/" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_"));
  const rutaCompleta = (typeof RUTA_PROYECTO !== "undefined" ? RUTA_PROYECTO : "") + destinoRel;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    const inp = document.getElementById(inpId);
    if (inp) { inp.value = destinoRel; actualizarEstadoDocLegal(inpId); }
    try {
      await fetch("/api/guardar_archivo_binario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ruta: rutaCompleta, base64: ev.target.result })
      });
    } catch (e) {}
  };
  reader.readAsDataURL(file);
}

window.addEventListener('load', () => setTimeout(() => ['cfg-doc-sunarp','cfg-doc-hab','cfg-doc-plano','cfg-doc-contrato'].forEach(actualizarEstadoDocLegal), 600));


function actualizarCamposInteresCfg() {
  const modo = document.getElementById("cfg-modo-interes")?.value || "sin_interes";
  const wMeses = document.getElementById("wrap-meses-sin-interes");
  const wTea = document.getElementById("wrap-tasa-tea");
  const lblTea = document.getElementById("lbl-tasa-tea");
  const inpMeses = document.getElementById("cfg-meses-sin-interes");
  const inpTea = document.getElementById("cfg-tasa-tea");

  const wCont = document.getElementById("wrap-aviso-contado"); if (wCont) wCont.style.display = (modo === "solo_contado") ? "block" : "none";
  if (modo === "sin_interes" || modo === "solo_contado") {
    if (wMeses) wMeses.style.display = "none";
    if (wTea) wTea.style.display = "none";
    if (inpTea) inpTea.value = 0;
  } else if (modo === "mixto") {
    if (wMeses) wMeses.style.display = "block";
    if (wTea) wTea.style.display = "block";
    const m = Number(inpMeses?.value || 12);
    if (lblTea) lblTea.innerText = `Tasa TEA (%) desde el Mes ${m + 1}`;
  } else {
    if (wMeses) wMeses.style.display = "none";
    if (wTea) wTea.style.display = "block";
    if (inpMeses) inpMeses.value = 0;
    if (lblTea) lblTea.innerText = "Tasa TEA (%) desde el Mes 1";
  }
}


function actualizarKpisYSemaforoHojaMaestra() {
  const tbody = document.getElementById("tbody-excel-lotes");
  const kpiBox = document.getElementById("kpi-hoja-maestra");
  if (!tbody) return;

  let tot = 0, disp = 0, sep = 0, vend = 0, areaDisp = 0, valorDisp = 0;
  tbody.querySelectorAll("tr").forEach(tr => {
    tot++;
    const inpArea = tr.querySelector('input[data-campo="area"]');
    const inpPrecio = tr.querySelector('input[data-campo="precio"]');
    const selEst = tr.querySelector('select[data-campo="estado"]');
    const areaNum = parseFloat(String(inpArea?.value || "0").replace(/[^0-9.]/g, "")) || 0;
    const precioNum = Number(inpPrecio?.value || 0);
    const est = String(selEst?.value || "Disponible").toUpperCase();

    if (selEst) {
      if (est === "VENDIDO") {
        selEst.style.background = "rgba(239,68,68,0.2)"; selEst.style.borderColor = "#ef4444"; selEst.style.color = "#fca5a5";
      } else if (est === "SEPARADO") {
        selEst.style.background = "rgba(245,158,11,0.2)"; selEst.style.borderColor = "#f59e0b"; selEst.style.color = "#fde047";
      } else {
        selEst.style.background = "rgba(34,197,94,0.18)"; selEst.style.borderColor = "#22c55e"; selEst.style.color = "#86efac";
      }
    }

    // Mostrar indicador S/ por m2 al lado del precio
    if (inpPrecio) {
      let tagM2 = inpPrecio.parentElement.querySelector(".tag-precio-m2");
      if (!tagM2) {
        tagM2 = document.createElement("span");
        tagM2.className = "tag-precio-m2";
        tagM2.style.cssText = "display:inline-block;margin-left:6px;font-size:0.7rem;color:#94a3b8;font-weight:700;";
        inpPrecio.parentElement.appendChild(tagM2);
      }
      tagM2.innerText = (areaNum > 0 && precioNum > 0) ? `S/ ${Math.round(precioNum / areaNum)}/m²` : "";
    }

    if (est === "VENDIDO") vend++;
    else if (est === "SEPARADO") sep++;
    else { disp++; areaDisp += areaNum; valorDisp += precioNum; }
  });

  if (kpiBox) {
    kpiBox.innerHTML = `
      <span style="background:#1e293b;padding:5px 10px;border-radius:8px;color:#e2e8f0;">Total: <b>${tot}</b></span>
      <span style="background:rgba(34,197,94,0.16);border:1px solid rgba(34,197,94,0.4);padding:5px 10px;border-radius:8px;color:#86efac;">🟢 Disponibles: <b>${disp}</b></span>
      <span style="background:rgba(245,158,11,0.16);border:1px solid rgba(245,158,11,0.4);padding:5px 10px;border-radius:8px;color:#fde047;">🟡 Separados: <b>${sep}</b></span>
      <span style="background:rgba(239,68,68,0.16);border:1px solid rgba(239,68,68,0.4);padding:5px 10px;border-radius:8px;color:#fca5a5;">🔴 Vendidos: <b>${vend}</b></span>
      <span style="background:#0f172a;border:1px solid #334155;padding:5px 10px;border-radius:8px;color:#7dd3fc;">📐 Área Disp.: <b>${areaDisp.toFixed(1)} m²</b></span>
      <span style="background:#0f172a;border:1px solid #334155;padding:5px 10px;border-radius:8px;color:#fde047;">💰 Stock Disp.: <b>S/ ${valorDisp.toLocaleString("es-PE")}</b></span>`;
  }
}

function filtrarTablaHojaMaestra() {
  const txt = (document.getElementById("filtro-excel-texto")?.value || "").trim().toUpperCase();
  const estF = (document.getElementById("filtro-excel-estado")?.value || "TODOS").toUpperCase();
  const tbody = document.getElementById("tbody-excel-lotes");
  if (!tbody) return;
  tbody.querySelectorAll("tr").forEach(tr => {
    const idVal = (tr.querySelector('input[data-campo="id"]')?.value || "").toUpperCase();
    const mzVal = (tr.querySelector('input[data-campo="manzana"]')?.value || "").toUpperCase();
    const loteVal = (tr.querySelector('input[data-campo="lote"]')?.value || "").toUpperCase();
    const estVal = (tr.querySelector('select[data-campo="estado"]')?.value || "DISPONIBLE").toUpperCase();
    const okTxt = !txt || idVal.includes(txt) || mzVal.includes(txt) || loteVal.includes(txt);
    const okEst = estF === "TODOS" || estVal === estF;
    tr.style.display = (okTxt && okEst) ? "" : "none";
  });
}

function calcularPreciosMasivoM2() {
  const resp = prompt("⚡ Cálculo Masivo de Precios\nIngresa la tarifa por metro cuadrado (S/ por m²) para aplicar a los lotes DISPONIBLES (Ej. 650):", "650");
  const tarifa = parseFloat(String(resp || "").replace(",", "."));
  if (!tarifa || tarifa <= 0) return;
  const tbody = document.getElementById("tbody-excel-lotes");
  if (!tbody) return;
  let actualizados = 0;
  tbody.querySelectorAll("tr").forEach(tr => {
    const est = String(tr.querySelector('select[data-campo="estado"]')?.value || "Disponible").toUpperCase();
    if (est !== "DISPONIBLE") return;
    const areaNum = parseFloat(String(tr.querySelector('input[data-campo="area"]')?.value || "0").replace(/[^0-9.]/g, "")) || 0;
    const inpP = tr.querySelector('input[data-campo="precio"]');
    if (areaNum > 0 && inpP) {
      inpP.value = Math.round(areaNum * tarifa);
      inpP.dispatchEvent(new Event("input", { bubbles: true }));
      inpP.dispatchEvent(new Event("change", { bubbles: true }));
      actualizados++;
    }
  });
  actualizarKpisYSemaforoHojaMaestra();
  alert(`✅ Precios recalculados a S/ ${tarifa}/m² en ${actualizados} lote(s) disponible(s).`);
}

function exportarCsvHojaMaestra() {
  const tbody = document.getElementById("tbody-excel-lotes");
  if (!tbody) return;
  const filas = [["ID Plano", "Manzana", "Lote", "Area", "Precio (S/)", "Estado", "Medidas"]];
  tbody.querySelectorAll("tr").forEach(tr => {
    const g = c => (tr.querySelector(`[data-campo="${c}"]`)?.value || "").replace(/;/g, ",");
    filas.push([g("id"), g("manzana"), g("lote"), g("area"), g("precio"), g("estado"), g("medidas")]);
  });
  const csv = "﻿" + filas.map(r => r.join(";")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  a.download = "inventario-lotes-" + (typeof idActivo !== "undefined" ? idActivo : "proyecto") + ".csv";
  a.click();
}

document.addEventListener("change", e => { if (e.target && e.target.closest("#tbody-excel-lotes")) actualizarKpisYSemaforoHojaMaestra(); });
document.addEventListener("input", e => { if (e.target && e.target.closest("#tbody-excel-lotes")) actualizarKpisYSemaforoHojaMaestra(); });


async function traerLotesDeNube() {
  const urlBase = (document.getElementById("cfg-firebase-url")?.value || "").trim().replace(/\/+$/, "");
  if (!urlBase || !urlBase.startsWith("http")) { alert("⚠️ Ingresa primero una URL válida de Firebase."); return; }
  const badge = document.getElementById("badge-sync-nube");
  if (badge) { badge.innerText = "⏳ Descargando lotes desde Firebase..."; badge.style.color = "#38bdf8"; }
  try {
    const r = await fetch(urlBase + "/inmobiliaria/" + idActivo + "/lotes.json?t=" + Date.now());
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    const raw = d && d.lotes ? d.lotes : d;
    const fbLotes = raw ? (Array.isArray(raw) ? raw : Object.values(raw)).filter(x => x && typeof x === "object") : [];
    if (!fbLotes.length) { alert("ℹ️ No hay lotes guardados en la nube para este proyecto todavía."); return; }
    if (typeof listaProyectos !== "undefined" && listaProyectos[idActivo]) {
      listaProyectos[idActivo].inventarioLotes = fbLotes;
      localStorage.setItem("arcocasas_excel_" + idActivo, JSON.stringify(fbLotes));
      if (typeof renderizarTablaExcel === "function") renderizarTablaExcel(idActivo);
    }
    const hora = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
    if (badge) { badge.innerText = "✅ Sincronizado desde la nube (" + fbLotes.length + " lotes • " + hora + ")"; badge.style.color = "#4ade80"; }
    alert("✅ Se trajeron " + fbLotes.length + " lote(s) actualizados desde Firebase.");
  } catch (e) {
    if (badge) { badge.innerText = "❌ Error al conectar con Firebase"; badge.style.color = "#fca5a5"; }
    alert("❌ No se pudo descargar desde Firebase: " + e.message);
  }
}

function descargarRespaldoTotalJson() {
  const data = {
    fechaRespaldo: new Date().toISOString(),
    proyectoId: typeof idActivo !== "undefined" ? idActivo : "proyecto",
    proyecto: (typeof listaProyectos !== "undefined" && listaProyectos[idActivo]) ? listaProyectos[idActivo] : {},
    poligonos: typeof ESTUDIO_POLIGONOS !== "undefined" ? ESTUDIO_POLIGONOS : []
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = "respaldo-" + data.proyectoId + "-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
}

function restaurarRespaldoTotalJson(input) {
  const file = input?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      if (data.proyecto && typeof listaProyectos !== "undefined" && idActivo) {
        listaProyectos[idActivo] = Object.assign({}, listaProyectos[idActivo], data.proyecto);
        if (Array.isArray(data.proyecto.inventarioLotes)) {
          localStorage.setItem("arcocasas_excel_" + idActivo, JSON.stringify(data.proyecto.inventarioLotes));
          if (typeof renderizarTablaExcel === "function") renderizarTablaExcel(idActivo);
        }
      }
      if (Array.isArray(data.poligonos) && typeof ESTUDIO_POLIGONOS !== "undefined") {
        ESTUDIO_POLIGONOS = data.poligonos;
        if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
      }
      alert("✅ Respaldo restaurado correctamente. Pulsa 'Guardar y Sincronizar' para hacerlo permanente.");
    } catch (e) {
      alert("❌ El archivo JSON de respaldo no es válido.");
    }
  };
  reader.readAsText(file);
}

function actualizarClaveAccesoPanel() {
  const val = (document.getElementById("cfg-nueva-clave-panel")?.value || "").trim();
  if (val.length < 4) { alert("⚠️ La contraseña debe tener al menos 4 caracteres."); return; }
  localStorage.setItem("arcocasas_clave_admin", val);
  const inpClave = document.getElementById("cfg-nueva-clave-panel"); if (inpClave) inpClave.value = "";
  alert("✅ Contraseña de administrador actualizada correctamente.");
}


function probarEnlaceMapsCfg() {
  const u = (document.getElementById("cfg-maps")?.value || "").trim();
  if (!u || !u.startsWith("http")) { alert("⚠️ Pega primero un enlace válido de Google Maps."); return; }
  window.open(u, "_blank");
}
function probarVideoTourCfg() {
  const v = (document.getElementById("cfg-video-tour")?.value || "").trim();
  if (!v) { alert("⚠️ Pega un enlace de YouTube o sube un archivo MP4 primero."); return; }
  const ruta = (!v.startsWith("http") && typeof RUTA_PROYECTO !== "undefined" && !v.startsWith("proyectos/")) ? (RUTA_PROYECTO + v) : v;
  window.open(ruta, "_blank");
}
function toggleVerPinCfg(id) {
  const inp = document.getElementById(id);
  if (inp) inp.type = (inp.type === "password") ? "text" : "password";
}
function generarPinSeguroCfg(id, len) {
  const inp = document.getElementById(id);
  if (!inp) return;
  const min = Math.pow(10, len - 1), max = Math.pow(10, len) - 1;
  inp.value = String(Math.floor(min + Math.random() * (max - min + 1)));
  inp.type = "text";
}


window.toggleVerPinCfg = function(id) {
  const inp = document.getElementById(id);
  if (inp) inp.type = (inp.type === "password") ? "text" : "password";
};
window.generarPinSeguroCfg = function(id, len) {
  const inp = document.getElementById(id);
  if (!inp) return;
  const min = Math.pow(10, len - 1), max = Math.pow(10, len) - 1;
  inp.value = String(Math.floor(min + Math.random() * (max - min + 1)));
  inp.type = "text";
};


// === AUTOSAVE AL EDITAR O MOVER CALLES/TEXTOS ===
(function() {
  document.addEventListener("input", function(e) {
    if (e.target && String(e.target.id || "").startsWith("calle-")) {
      if (typeof programarAutoSavePlano === "function") programarAutoSavePlano();
    }
  }, true);
  document.addEventListener("change", function(e) {
    if (e.target && String(e.target.id || "").startsWith("calle-")) {
      if (typeof programarAutoSavePlano === "function") programarAutoSavePlano();
    }
  }, true);
  document.addEventListener("click", function(e) {
    if (e.target && e.target.closest("#modal-editor-calle button")) {
      if (typeof programarAutoSavePlano === "function") programarAutoSavePlano();
    }
  }, true);
  window.addEventListener("mouseup", function() {
    if (typeof ESTUDIO_CALLES !== "undefined" && ESTUDIO_CALLES.length && typeof programarAutoSavePlano === "function") {
      programarAutoSavePlano();
    }
  });
})();

// === DOBLE CLIC EN CAPTURA SOBRE LOTES DIBUJADOS + PERSISTENCIA DE POLIGONOS EN NUBE ===
(function() {
  function puntoEnPoli(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
      const inter = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi);
      if (inter) inside = !inside;
    }
    return inside;
  }

  document.addEventListener("dblclick", function(e) {
    const cnv = document.getElementById("canvas-estudio-plano");
    if (!cnv || (e.target !== cnv && !cnv.contains(e.target))) return;
    if (typeof ESTUDIO_LINEA_ACTIVA !== "undefined" && Array.isArray(ESTUDIO_LINEA_ACTIVA) && ESTUDIO_LINEA_ACTIVA.length > 0) return;
    if (typeof ESTUDIO_POLIGONOS === "undefined" || !Array.isArray(ESTUDIO_POLIGONOS) || !ESTUDIO_POLIGONOS.length) return;

    const r = cnv.getBoundingClientRect();
    const x = (e.clientX - r.left) * (cnv.width / (r.width || 1));
    const y = (e.clientY - r.top) * (cnv.height / (r.height || 1));

    for (let i = ESTUDIO_POLIGONOS.length - 1; i >= 0; i--) {
      const pol = ESTUDIO_POLIGONOS[i];
      if (pol && Array.isArray(pol.puntos) && pol.puntos.length >= 3 && puntoEnPoli(x, y, pol.puntos)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (typeof abrirMiniPanelLoteEstudio === "function") {
          abrirMiniPanelLoteEstudio(i);
          const m = document.getElementById("modal-minipanel-lote");
          if (m) m.style.display = "flex";
        }
        return;
      }
    }
  }, true);

  if (typeof guardarTodoSistema === "function" && !window._wrapGuardarPolisNube) {
    window._wrapGuardarPolisNube = true;
    const _origGuardar = guardarTodoSistema;
    window.guardarTodoSistema = async function(silencioso = false) {
      if (silencioso && window._cambiandoProyectoCfg) return;
      if (!window._generandoSvgAuto && typeof ESTUDIO_POLIGONOS !== "undefined" && (ESTUDIO_POLIGONOS.length || (typeof ESTUDIO_CALLES !== "undefined" && ESTUDIO_CALLES.length))) {
        window._generandoSvgAuto = true;
        try { if (typeof guardarPlanoDesdeEstudio === "function") await guardarPlanoDesdeEstudio(true); } catch(_) {}
        window._generandoSvgAuto = false;
      }
      const res = await _origGuardar.apply(this, arguments);
      try {
        const proy = (typeof listaProyectos !== "undefined" && typeof idActivo !== "undefined") ? listaProyectos[idActivo] : null;
        if (proy && proy.urlFirebase && typeof NubeInmobiliaria !== "undefined" && typeof ESTUDIO_POLIGONOS !== "undefined") {
          await NubeInmobiliaria.subirDatos("estudio_plano", {
            poligonos: ESTUDIO_POLIGONOS,
            lineas: typeof ESTUDIO_LINEAS !== "undefined" ? ESTUDIO_LINEAS : [],
            calles: typeof ESTUDIO_CALLES !== "undefined" ? ESTUDIO_CALLES : [],
            pistas: typeof ESTUDIO_PISTAS !== "undefined" ? ESTUDIO_PISTAS : [],
            mobiliario: typeof ESTUDIO_MOBILIARIO !== "undefined" ? ESTUDIO_MOBILIARIO : [],
            svgPlano: (proy.svgPlano && proy.svgPlano.length < 800000) ? proy.svgPlano : "",
            fondoPc: ((urlsLocalesPlanos.pc || proy.fondoPc || "").length < 900000) ? (urlsLocalesPlanos.pc || proy.fondoPc || "") : "",
            fondoMovil: ((urlsLocalesPlanos.movil || proy.fondoMovil || "").length < 900000) ? (urlsLocalesPlanos.movil || proy.fondoMovil || "") : "",
            calibracionPc: (document.getElementById("cfg-cal-pc")?.value || (proy.estilos && proy.estilos.calibracionPc) || "").trim(),
            calibracionMovil: (document.getElementById("cfg-cal-movil")?.value || (proy.estilos && proy.estilos.calibracionMovil) || "").trim(),
            actualizado: Date.now()
          }, proy.urlFirebase);
        }
      } catch (_) {}
      return res;
    };
  }

  window.addEventListener("load", () => {
    setTimeout(async () => {
      try {
        const proy = (typeof listaProyectos !== "undefined" && typeof idActivo !== "undefined") ? listaProyectos[idActivo] : null;
        const fbUrl = (document.getElementById("inp-fb-url") && document.getElementById("inp-fb-url").value.trim())
          || (proy && proy.urlFirebase)
          || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
        if (!fbUrl || !fbUrl.startsWith("http")) return;
        const slug = (typeof idActivo !== "undefined" && idActivo) ? idActivo : "proyecto-ejemplo-1";
        const r = await fetch(fbUrl.replace(/\/+$/, "") + "/inmobiliaria/" + encodeURIComponent(slug) + "/estudio_plano.json?t=" + Date.now());
        if (!r.ok) return;
        const d = await r.json();
        if (slug !== idActivo) return;
        if (d && Array.isArray(d.poligonos) && d.poligonos.length > 0) {
          if (typeof ESTUDIO_POLIGONOS !== "undefined" && (!ESTUDIO_POLIGONOS.length || ESTUDIO_POLIGONOS.length < d.poligonos.length)) {
            ESTUDIO_POLIGONOS.splice(0, ESTUDIO_POLIGONOS.length, ...d.poligonos);
            if (Array.isArray(d.lineas) && typeof ESTUDIO_LINEAS !== "undefined") ESTUDIO_LINEAS.splice(0, ESTUDIO_LINEAS.length, ...d.lineas);
            if (Array.isArray(d.calles) && d.calles.length > 0 && typeof ESTUDIO_CALLES !== "undefined" && ESTUDIO_CALLES.length === 0 && !localStorage.getItem(claveBorradorPlano())) ESTUDIO_CALLES.splice(0, ESTUDIO_CALLES.length, ...d.calles);
            if (Array.isArray(d.pistas) && typeof ESTUDIO_PISTAS !== "undefined") ESTUDIO_PISTAS.splice(0, ESTUDIO_PISTAS.length, ...d.pistas);
            if (Array.isArray(d.mobiliario) && typeof ESTUDIO_MOBILIARIO !== "undefined") ESTUDIO_MOBILIARIO.splice(0, ESTUDIO_MOBILIARIO.length, ...d.mobiliario);
            if (proy && d.fondoPc) { proy.fondoPc = d.fondoPc; try { localStorage.setItem("arcocasas_fondo_pc_" + slug, d.fondoPc); } catch(_) {} }
            if (proy && d.fondoMovil) { proy.fondoMovil = d.fondoMovil; try { localStorage.setItem("arcocasas_fondo_movil_" + slug, d.fondoMovil); } catch(_) {} }
            if (proy && d.svgPlano) {
              proy.svgPlano = d.svgPlano;
              try { localStorage.setItem("arcocasas_svg_local_" + slug, d.svgPlano); } catch(_) {}
            }
            if (slug === idActivo) {
              if (proy && d.fondoPc) urlsLocalesPlanos.pc = d.fondoPc;
              if (proy && d.fondoMovil) urlsLocalesPlanos.movil = d.fondoMovil;
              if (proy && d.svgPlano) urlsLocalesPlanos.svg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(d.svgPlano);
              if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
              if (typeof activarCalibradorCfg === "function") activarCalibradorCfg(typeof modoCalibradorActual !== "undefined" ? modoCalibradorActual : "pc");
            }
          }
        }
      } catch (_) {}
    }, 900);
  });
})();


// === SEGURO MAESTRO DE CAPAS: CALLES, LINEAS Y BORDES SIEMPRE VISIBLES ===
(function() {
  function pintarCapasSuperioresCanvas() {
    const canvas = document.getElementById("canvas-estudio-plano");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (typeof ESTUDIO_LINEAS !== "undefined" && Array.isArray(ESTUDIO_LINEAS)) {
      ESTUDIO_LINEAS.forEach(lin => {
        if (!Array.isArray(lin) || lin.length < 2) return;
        ctx.save();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(lin[0].x, lin[0].y);
        lin.slice(1).forEach(pt => ctx.lineTo(pt.x, pt.y));
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.restore();
      });
    }

    if (typeof ESTUDIO_CALLES !== "undefined" && Array.isArray(ESTUDIO_CALLES)) {
      ESTUDIO_CALLES.forEach((c, idx) => {
        if (!c) return;
        try {
          if (typeof dibujarCalleProCanvas === "function") {
            dibujarCalleProCanvas(ctx, c, idx === (typeof ESTUDIO_CALLE_SEL_IDX !== "undefined" ? ESTUDIO_CALLE_SEL_IDX : -1));
          } else {
            ctx.save();
            ctx.translate(Number(c.x || 0), Number(c.y || 0));
            ctx.rotate(((Number(c.angulo || 0)) * Math.PI) / 180);
            const txt = String(c.texto || "");
            const tam = Number(c.tamano || 16);
            ctx.font = "bold " + tam + "px " + (c.fuente || "sans-serif");
            const w = ctx.measureText(txt).width + 18, h = tam + 10;
            ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
            ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 6); ctx.fill();
            ctx.fillStyle = c.color || "#38bdf8";
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillText(txt, 0, 0);
            ctx.restore();
          }
        } catch (_) {}
      });
    }

    if (typeof ESTUDIO_MOBILIARIO !== "undefined" && Array.isArray(ESTUDIO_MOBILIARIO) && typeof dibujarItemMobiliarioCanvas === "function") {
      ESTUDIO_MOBILIARIO.forEach((m, idx) => {
        try { dibujarItemMobiliarioCanvas(ctx, m, idx === (typeof ESTUDIO_MOB_SEL_IDX !== "undefined" ? ESTUDIO_MOB_SEL_IDX : -1)); } catch (_) {}
      });
    }
    if (typeof dibujarNorteYEscalaCanvas === "function") {
      try { dibujarNorteYEscalaCanvas(ctx, canvas); } catch (_) {}
    }
  }

  if (typeof window.redibujarEstudioPlano === "function" && !window._seguroCapasInstalado) {
    window._seguroCapasInstalado = true;
    const _fnActual = window.redibujarEstudioPlano;
    window.redibujarEstudioPlano = function() {
      const r = _fnActual.apply(this, arguments);
      pintarCapasSuperioresCanvas();
      return r;
    };
    redibujarEstudioPlano = window.redibujarEstudioPlano;
  }

  document.addEventListener("mousemove", function(e) {
    if (e.target && e.target.id === "canvas-estudio-plano") {
      requestAnimationFrame(pintarCapasSuperioresCanvas);
    }
  }, false);
})();
(function(){if(typeof document==="undefined"||window._btnGlowLock)return;window._btnGlowLock=true;const st=document.createElement("style");st.id="lock-btn-glow";st.textContent="button,.btn,.btn-top,[role='button']{transition:transform .12s ease,filter .18s ease,box-shadow .22s ease!important}button:active,.btn:active,.btn-top:active,.btn-clic-activo{filter:brightness(1.28) saturate(.75)!important;box-shadow:0 0 18px rgba(56,189,248,.92),inset 0 0 12px rgba(255,255,255,.45)!important;transform:scale(.965)!important}";(document.head||document.documentElement).appendChild(st);const fn=e=>{const b=e.target&&e.target.closest("button,.btn,.btn-top,[role='button']");if(!b||b.disabled)return;b.classList.remove("btn-clic-activo");void b.offsetWidth;b.classList.add("btn-clic-activo");clearTimeout(b._tGlow);b._tGlow=setTimeout(()=>b.classList.remove("btn-clic-activo"),280);};document.addEventListener("pointerdown",fn,true);document.addEventListener("click",fn,true);})();

async function limpiarPlanoYFondosTotal() {
  if (!confirm("¿Borrar el plano SVG, lotes dibujados y fondos actuales para empezar en blanco?")) return;
  const pid = (typeof idActivo !== "undefined" && idActivo) ? idActivo : "proyecto-ejemplo-1";
  ESTUDIO_POLIGONOS.splice(0, ESTUDIO_POLIGONOS.length);
  ESTUDIO_LINEAS.splice(0, ESTUDIO_LINEAS.length);
  ESTUDIO_CALLES.splice(0, ESTUDIO_CALLES.length);
  if (typeof ESTUDIO_PISTAS !== "undefined") ESTUDIO_PISTAS.splice(0, ESTUDIO_PISTAS.length);
  if (typeof ESTUDIO_MOBILIARIO !== "undefined") ESTUDIO_MOBILIARIO.splice(0, ESTUDIO_MOBILIARIO.length);
  window._BACKUP_CALLES_ESTUDIO = [];
  ESTUDIO_BG_DATAURL = ""; ESTUDIO_BG_IMG = null;
  urlsLocalesPlanos.svg = ""; urlsLocalesPlanos.pc = ""; urlsLocalesPlanos.movil = "";
  ["cfg-arch-svg","cfg-arch-pc","cfg-arch-movil"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
  ["cfg-cal-pc","cfg-cal-movil"].forEach(id => { const el = document.getElementById(id); if (el) el.value = "translate(0px, 0px) rotate(0deg) scale(1)"; });
  if (typeof listaProyectos !== "undefined" && listaProyectos[pid]) {
    listaProyectos[pid].svgPlano = ""; listaProyectos[pid].archivoPlanoSvg = "";
    listaProyectos[pid].fondoPc = ""; listaProyectos[pid].fondoMovil = "";
    if (listaProyectos[pid].estilos) {
      listaProyectos[pid].estilos.archivoPlanoSvg = "";
      listaProyectos[pid].estilos.archivoTerrenoPc = "";
      listaProyectos[pid].estilos.archivoTerrenoMovil = "";
    }
  }
  ["arcocasas_svg_local_","arcocasas_bg_local_","arcocasas_fondo_pc_","arcocasas_fondo_movil_","arcocasas_borrador_plano_","arcocasas_borrador_cfg_"].forEach(k => { try { localStorage.removeItem(k + pid); } catch(_) {} });
  try {
    const _fbClean = (typeof window.obtenerUrlFirebaseSegura === "function" && window.obtenerUrlFirebaseSegura()) || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
    await fetch(_fbClean + "/inmobiliaria/" + encodeURIComponent(pid) + "/config.json", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ svgPlano: "", archivoPlanoSvg: "", fondoPc: "", fondoMovil: "" })
    }).catch(() => {});
  } catch(_) {}
  if (typeof redibujarEstudioPlano === "function") redibujarEstudioPlano();
  const _fmGuardado = localStorage.getItem("arcocasas_fondo_movil_" + (typeof idActivo !== "undefined" ? idActivo : "proyecto-ejemplo-1"));
  if (_fmGuardado && _fmGuardado.startsWith("data:")) urlsLocalesPlanos.movil = _fmGuardado;
  if (typeof activarCalibradorCfg === "function") activarCalibradorCfg(typeof modoCalibradorActual !== "undefined" ? modoCalibradorActual : "pc");
  await guardarTodoSistema(true);
  alert("✅ Plano y fondos limpiados por completo. Ya puedes subir tus imágenes nuevas.");
}

(function syncLinksProyectoNav() {
  const act = () => {
    const pid = (typeof idActivo !== "undefined" && idActivo) ? idActivo : (document.getElementById("sel-proyecto-cfg")?.value || "proyecto-ejemplo-1");
    document.querySelectorAll(".nav-btns a[href^=\"catalogo.html\"]").forEach(a => a.href = "catalogo.html?proyecto=" + encodeURIComponent(pid));
    document.querySelectorAll(".nav-btns a[href^=\"catalogo-asesor.html\"]").forEach(a => { a.href = "catalogo-asesor.html?proyecto=" + encodeURIComponent(pid) + "&invitado=1"; });
    document.querySelectorAll(".nav-btns a[href^=\"asesor.html\"]").forEach(a => {
      const esCli = a.href.includes("modo=cliente");
      a.href = "asesor.html?proyecto=" + encodeURIComponent(pid) + (esCli ? "&modo=cliente&preview=1" : "&modo=preview");
    });
    if (false) document.querySelectorAll(".nav-btns a[href^=\"asesor.html\"]").forEach(a => { if (!a.href.includes("modo=cliente")) a.href = "catalogo-asesor.html"; });
    document.querySelectorAll(".nav-btns a[href^=\"gerente.html\"]").forEach(a => a.href = "gerente.html?proyecto=" + encodeURIComponent(pid));
  };
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", act);
  else act();
  setInterval(act, 1000);
})();


function actualizarDemoMarcaAsesor() {
  const nom = (document.getElementById("cfg-marca-nombre")?.value || "").trim() || "Asesor Titular";
  const sub = (document.getElementById("cfg-marca-sub")?.value || document.getElementById("cfg-marca-cargo")?.value || "").trim() || "Asesor Inmobiliario — Portafolio Oficial";
  const slo = (document.getElementById("cfg-marca-slogan")?.value || "").trim() || "Construye hoy tu mejor inversión.";
  const elN = document.getElementById("demo-marca-asesor-nom"); if (elN) elN.innerText = nom;
  const elS = document.getElementById("demo-marca-asesor-sub"); if (elS) elS.innerText = sub;
  const elSl = document.getElementById("demo-marca-asesor-slogan"); if (elSl) elSl.innerText = "✨ " + slo;
  const b64 = window.__MARCA_WL_B64 || localStorage.getItem("arcocasas_marca_logo_b64") || "";
  const img = document.getElementById("demo-marca-asesor-img");
  if (img && b64.startsWith("data:image")) { img.src = b64; img.style.opacity = "1"; }
}
function subirFotoDemoAsesor(input) {
  const file = input?.files?.[0];
  if (!file) return;
  const inp = document.getElementById("cfg-marca-logo"); if (inp) inp.value = file.name;
  const inpWl = document.getElementById("wl-logo"); if (inpWl) inpWl.value = file.name;
  const reader = new FileReader();
  reader.onload = (e) => {
    comprimirImagenLogoAuto(e.target.result, 360, (b64Ok) => {
      window.__MARCA_WL_B64 = b64Ok;
      try { localStorage.setItem("arcocasas_marca_logo_b64", b64Ok); } catch (_) {}
      actualizarDemoMarcaAsesor();
      if (typeof actualizarVistaPreviaMarcaWL === "function") actualizarVistaPreviaMarcaWL();
    });
  };
  reader.readAsDataURL(file);
}
async function guardarDemoMarcaAsesor() {
  const b64 = window.__MARCA_WL_B64 || localStorage.getItem("arcocasas_marca_logo_b64") || "";
  const nomFile = (document.getElementById("cfg-marca-logo")?.value || "logo.png").trim();
  const data = {
    nombreAsesor: (document.getElementById("cfg-marca-nombre")?.value || "").trim(),
    cargoCorto: (document.getElementById("cfg-marca-cargo")?.value || "").trim(),
    subtituloAsesor: (document.getElementById("cfg-marca-sub")?.value || "").trim(),
    sloganCatalogo: (document.getElementById("cfg-marca-slogan")?.value || "").trim(),
    logoNombre: nomFile,
    logoAsesor: b64.startsWith("data:image") ? b64 : nomFile
  };
  try { localStorage.setItem("arcocasas_marca_personal", JSON.stringify(data)); } catch (_) {}
  actualizarDemoMarcaAsesor();
  if (typeof guardarMarcaWhiteLabel === "function") {
    ["nombre","subtitulo","cargo","slogan"].forEach(k => {
      const srcEl = document.getElementById("cfg-marca-" + (k === "subtitulo" ? "sub" : k));
      const dstEl = document.getElementById("wl-" + k);
      if (srcEl && dstEl && srcEl.value) dstEl.value = srcEl.value;
    });
  }
  const fbBase = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (localStorage.getItem("arcocasas_firebase_url") || "")).replace(/\/+$/, "");
  if (fbBase && fbBase.includes(".firebaseio.com")) {
    try { await fetch(`${fbBase}/inmobiliaria/marca_personal.json`, { method: "PUT", body: JSON.stringify(data) }); } catch (_) {}
  }
  if (typeof setEstado === "function") setEstado("✅ Marca del Asesor guardada y sincronizada.");
  alert("✅ ¡Marca Personal del Asesor guardada! Ya se muestra en tu Catálogo y Vitrina.");
}
window.addEventListener("DOMContentLoaded", () => setTimeout(actualizarDemoMarcaAsesor, 250));


(function limpiarProyectosBasuraUnaVez(){
  const FB = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
  const esBasura = (k, obj) => {
    const nom = String((obj && obj.nombreProyecto) || k || "").toLowerCase();
    const emp = String((obj && obj.nombreEmpresa) || "").toLowerCase();
    return /eucapiltos_demo_v1/.test(nom) || /eucapiltos_demo_v1/.test(String(k).toLowerCase()) || /arcocasas/.test(emp);
  };
  try {
    const lp = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
    let cambio = false;
    Object.keys(lp).forEach(k => {
      if (esBasura(k, lp[k]) || (k !== "hualianta-1" && k !== "proyecto-principal" && String(lp[k]?.nombreProyecto || "").trim().toLowerCase() === "hualianta 1" && !(lp[k]?.inventarioLotes?.length))) {
        delete lp[k];
        cambio = true;
        fetch(FB + "/inmobiliaria/" + k + ".json", { method: "DELETE" }).catch(()=>{});
      }
    });
    if (cambio) localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(lp));
  } catch(_) {}
  fetch(FB + "/inmobiliaria.json?shallow=true&t=" + Date.now()).then(r => r.ok ? r.json() : null).then(keys => {
    if (!keys || typeof keys !== "object") return;
    Object.keys(keys).forEach(k => {
      if (/eucapiltos_demo_v1/.test(k.toLowerCase()) || (k !== "hualianta-1" && k.toLowerCase().startsWith("hualianta-1-"))) {
        fetch(FB + "/inmobiliaria/" + k + ".json", { method: "DELETE" }).catch(()=>{});
      }
    });
    const sel = document.getElementById("sel-proyecto-cfg");
    if (sel) {
      Array.from(sel.options).forEach(opt => {
        if (opt.value !== "proyecto-principal" && /eucapiltos_demo_v1/.test(opt.textContent.toLowerCase())) {
          opt.remove();
        }
      });
      if (sel.options.length > 0 && typeof cargarFormulario === "function") {
        idActivo = sel.value;
        cargarFormulario(idActivo);
        (async () => {
          try {
            let rCfg = await fetch("https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com/inmobiliaria/" + idActivo + "/config.json?t=" + Date.now());
            let cfgNube = rCfg.ok ? await rCfg.json() : null;
            if ((!cfgNube || !cfgNube.nombreEmpresa) && idActivo !== "proyecto-principal") {
              const rPrin = await fetch("https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com/inmobiliaria/proyecto-principal/config.json?t=" + Date.now());
              const cfgPrin = rPrin.ok ? await rPrin.json() : null;
              if (cfgPrin && typeof cfgPrin === "object") {
                cfgNube = cfgPrin;
                if (Array.from(sel.options).some(o => o.value === "proyecto-principal")) {
                  idActivo = "proyecto-principal";
                  sel.value = "proyecto-principal";
                }
              }
            }
            if (cfgNube && typeof cfgNube === "object" && typeof listaProyectos === "object") {
              const rEst = await fetch("https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com/inmobiliaria/proyecto-principal/estudio_plano.json?t=" + Date.now());
              const estNube = rEst.ok ? await rEst.json() : null;
              if ((!Array.isArray(cfgNube.inventarioLotes) || !cfgNube.inventarioLotes.length) && estNube && Array.isArray(estNube.poligonos) && estNube.poligonos.length) {
                cfgNube.inventarioLotes = estNube.poligonos.map((p, idx) => ({
                  id: p.id || ("LOTE_" + (idx + 1)),
                  lote: p.lote || p.numero || String(idx + 1),
                  manzana: p.manzana || p.mz || "",
                  area: p.area || p.areaM2 || "-",
                  precio: Number(p.precio ?? p.precioNum ?? 0) || 0,
                  estado: p.estado || "DISPONIBLE",
                  medidas: p.medidas || "Consultar"
                }));
              }
              listaProyectos[idActivo] = Object.assign({}, listaProyectos[idActivo] || {}, cfgNube);
              listaProyectos["proyecto-principal"] = Object.assign({}, listaProyectos["proyecto-principal"] || {}, cfgNube);
              localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(listaProyectos));
              cargarFormulario(idActivo);
              if (typeof setEstado === "function") setEstado("✅ Datos cargados desde Firebase Realtime Database", "#4ade80");
            }
          } catch (_) {}
        })();
      }
    }
  }).catch(()=>{});
})();

document.addEventListener("input", function(e) {
  if (e.target && e.target.id === "cfg-proyecto") {
    const s = document.getElementById("sel-proyecto-cfg");
    const v = e.target.value.trim();
    if (s && s.selectedOptions[0] && v) s.selectedOptions[0].textContent = v;
  }
});


(async function hidratarDesdeFirebaseDirecto() {
  try {
    const fbBase = "https://proyectos-inmobiliarios-danilo-default-rtdb" + ".firebaseio.com";
    const savedId = localStorage.getItem("arcocasas_proyecto_activo_cfg");
    const targetId = (savedId && savedId.trim()) ? savedId.trim() : ((typeof idActivo !== "undefined" && idActivo) ? idActivo : "proyecto-principal");
    const rShallow = await fetch(fbBase + "/inmobiliaria.json?shallow=true&t=" + Date.now());
    const keysNube = rShallow.ok ? await rShallow.json() : null;
    if (keysNube && typeof keysNube === "object" && typeof listaProyectos === "object") {
      await Promise.all(Object.keys(keysNube).map(async (k) => {
        if (!k || k === "matriz_saas") return;
        try {
          const rNom = await fetch(fbBase + "/inmobiliaria/" + encodeURIComponent(k) + "/config/nombreProyecto.json?t=" + Date.now());
          const nom = rNom.ok ? await rNom.json() : null;
          if (!listaProyectos[k]) listaProyectos[k] = Object.assign({}, typeof BASE_DEFAULT === "object" ? BASE_DEFAULT : {}, { id: k });
          if (nom && typeof nom === "string") listaProyectos[k].nombreProyecto = nom;
        } catch (_) {}
      }));
      try {
        const lpLoc = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
        Object.keys(lpLoc).forEach(lk => {
          if (lk && lpLoc[lk] && typeof lpLoc[lk] === "object" && !listaProyectos[lk]) {
            listaProyectos[lk] = lpLoc[lk];
          }
          if (lk && listaProyectos[lk] && !keysNube[lk]) {
            const pSub = listaProyectos[lk];
            fetch(fbBase + "/inmobiliaria/" + encodeURIComponent(lk) + "/config.json", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id: lk,
                nombreProyecto: pSub.nombreProyecto || lk,
                nombreEmpresa: pSub.nombreEmpresa || pSub.empresa || "Inmobiliaria",
                tipoInmueble: pSub.tipoInmueble || "Lote"
              })
            }).catch(() => {});
          }
        });
      } catch (_) {}
      if (typeof poblarSelectorProyectos === "function") { try { poblarSelectorProyectos(); } catch (_) {} }
    }
    const rCfg = await fetch(fbBase + "/inmobiliaria/" + encodeURIComponent(targetId) + "/config.json?t=" + Date.now());
    const cfgNube = (rCfg.ok ? await rCfg.json() : null);
    if (!cfgNube || typeof cfgNube !== "object") return;
    const rEst = await fetch(fbBase + "/inmobiliaria/" + encodeURIComponent(targetId) + "/estudio_plano.json?t=" + Date.now());
    const estNube = rEst.ok ? await rEst.json() : null;
    const polRaw = estNube && estNube.poligonos ? (Array.isArray(estNube.poligonos) ? estNube.poligonos : Object.entries(estNube.poligonos).map(([k, v]) => Object.assign({ id: k }, v || {}))) : [];
    if ((!Array.isArray(cfgNube.inventarioLotes) || !cfgNube.inventarioLotes.length) && polRaw.length) {
      cfgNube.inventarioLotes = polRaw.map((p, idx) => ({
        id: p.id || ("LOTE_" + (idx + 1)),
        lote: p.lote || p.numero || String(idx + 1),
        manzana: p.manzana || p.mz || "",
        area: p.area || p.areaM2 || "-",
        precio: Number(p.precio ?? p.precioNum ?? 0) || 0,
        estado: p.estado || "DISPONIBLE",
        medidas: p.medidas || "Consultar"
      }));
    }
    ["arcocasas_borrador_cfg_" + targetId, "arcocasas_dom_avanzada_" + targetId].forEach(k => localStorage.removeItem(k));
    if (typeof listaProyectos === "object") {
      listaProyectos[targetId] = Object.assign({}, listaProyectos[targetId] || {}, cfgNube);
      localStorage.setItem("arcocasas_proyectos_local", JSON.stringify(listaProyectos));
    }
    localStorage.setItem("arcocasas_proyecto_activo_cfg", targetId);
    localStorage.setItem("arcocasas_firebase_url", fbBase);
    const estN = cfgNube.estilos || {};
    const aplicarCamposDirectos = () => {
      const sel = document.getElementById("sel-proyecto-cfg");
      if (sel) {
        if (!Array.from(sel.options).some(o => o.value === targetId)) {
          const opt = document.createElement("option");
          opt.value = targetId;
          opt.textContent = cfgNube.nombreProyecto || targetId;
          sel.appendChild(opt);
        }
        sel.value = targetId;
      }
      if (typeof window.actualizarVistaLogoEmpresa === "function") window.actualizarVistaLogoEmpresa(cfgNube.logoEmpresa || "");
      if (typeof idActivo !== "undefined") idActivo = targetId;
      window.RUTA_PROYECTO = "proyectos/" + targetId + "/";
      const setV = (idEl, val) => { const el = document.getElementById(idEl); if (el && val !== undefined && val !== null && val !== "") el.value = val; };
      setV("cfg-empresa", cfgNube.nombreEmpresa);
      setV("cfg-proyecto", cfgNube.nombreProyecto);
      setV("cfg-tipo-inmueble", cfgNube.tipoInmueble);
      setV("cfg-wsp", cfgNube.numeroWhatsapp);
      setV("cfg-maps", cfgNube.enlaceGoogleMaps);
      setV("cfg-firebase-url", fbBase);
      setV("cfg-promo-sep", cfgNube.montoSeparacionPromo);
      setV("cfg-promo-desc", cfgNube.bonoDescuentoPromo);
      setV("cfg-tiempo-fin", cfgNube.tiempoFinanciamientoMeses);
      setV("cfg-modo-interes", cfgNube.modoInteres || estN.modoInteres);
      setV("cfg-tasa-tea", cfgNube.tasaTea);
      setV("cfg-badge-1", estN.garantia1 ?? cfgNube.garantia1);
      setV("cfg-badge-2", estN.garantia2 ?? cfgNube.garantia2);
      setV("cfg-badge-3", estN.garantia3 ?? cfgNube.garantia3);
      setV("cfg-col-primario", estN.colorPrimario);
      setV("cfg-col-secundario", estN.colorSecundario);
      setV("cfg-col-fondo", estN.colorFondo);
      setV("cfg-col-disp", estN.colorDisponible);
      setV("cfg-col-sep", estN.colorSeparado);
      setV("cfg-col-vend", estN.colorVendido);
      setV("cfg-fuente", estN.fuente);
      setV("cfg-tamano-letra", estN.tamanoLetra);
      setV("cfg-arch-svg", estN.archivoPlanoSvg);
      setV("cfg-arch-pc", estN.archivoTerrenoPc);
      setV("cfg-arch-movil", estN.archivoTerrenoMovil);
      setV("cfg-cal-pc", estN.calibracionPc);
      setV("cfg-cal-movil", estN.calibracionMovil);
      setV("cfg-ubicacion", cfgNube.ubicacion);
      setV("cfg-coords-maps", cfgNube.coordenadasMaps);
      setV("cfg-video-tour", cfgNube.urlVideoTour || cfgNube.enlaceVideo);
      setV("cfg-logo-ruta", cfgNube.logoEmpresa);
      setV("cfg-titular", cfgNube.titularCuenta);
      setV("cfg-ruc", cfgNube.rucEmpresa);
      setV("cfg-bcp", cfgNube.cuentaBCP);
      const _dl = cfgNube.documentosLegales || {};
      setV("cfg-doc-sunarp", _dl.sunarp || cfgNube.docSunarp || cfgNube.partidaSunarp || cfgNube.docPartidaSunarp);
      setV("cfg-doc-hab", _dl.habilitacion || cfgNube.docHabilitacion || cfgNube.habilitacionUrbana || cfgNube.docHabilitacionUrbana);
      setV("cfg-doc-plano", _dl.planoPerimetrico || cfgNube.docPlanoPerimetrico || cfgNube.planoPerimetrico);
      setV("cfg-doc-contrato", _dl.contratoSeparacion || cfgNube.docContrato || cfgNube.contratoSeparacion || cfgNube.docContratoSeparacion);
      setV("cfg-interbank", cfgNube.cuentaInterbank);
      setV("cfg-caja", cfgNube.cuentaCajaHuancayo);
      setV("cfg-yape", cfgNube.numeroYapePlin);
      if (typeof aplicarEstadoBancoUI === "function") {
        aplicarEstadoBancoUI("bcp", cfgNube.activoBCP !== false);
        aplicarEstadoBancoUI("interbank", cfgNube.activoInterbank !== false);
        aplicarEstadoBancoUI("caja", cfgNube.activoCaja !== false);
        aplicarEstadoBancoUI("yape", cfgNube.activoYape !== false);
      }
      setV("cfg-meses-sin-interes", cfgNube.mesesSinInteres);
      if (typeof aplicarEstadoReglaUI === "function") {
        aplicarEstadoReglaUI("promo-sep", cfgNube.activoSeparacionPromo !== false);
        aplicarEstadoReglaUI("promo-desc", cfgNube.activoBonoDescuento !== false);
        aplicarEstadoReglaUI("tiempo-fin", cfgNube.activoTiempoFinanciamiento !== false);
      }
      if (typeof actualizarCamposInteresCfg === "function") actualizarCamposInteresCfg();
      const _gfNube = Array.isArray(cfgNube.galeriaFotos) ? cfgNube.galeriaFotos : (cfgNube.galeriaFotos && typeof cfgNube.galeriaFotos === "object" ? Object.values(cfgNube.galeriaFotos).filter(Boolean) : null);
      if (_gfNube) {
        window.GALERIA_ACTUAL_CFG = [..._gfNube];
        if (typeof renderizarMiniaturasGaleria === "function") renderizarMiniaturasGaleria();
      }
      if (typeof renderizarTablaLotes === "function") { try { renderizarTablaLotes(); } catch (_) {} }
    };
    if (typeof cargarFormulario === "function") { try { cargarFormulario(targetId); } catch (_) {} }
    aplicarCamposDirectos();
    setTimeout(aplicarCamposDirectos, 150);
    setTimeout(aplicarCamposDirectos, 650);
    if (typeof setEstado === "function") setEstado("✅ Proyecto activo sincronizado (" + (cfgNube.nombreProyecto || targetId) + ")", "#4ade80");
  } catch (_) {}
})();


/* === BLINDAJE INMUTABLE ANTI-BORRADO DE CONFIGURACION Y LOTES === */
(function blindarGuardadoNoDestructivo() {
  if (window.__BLINDAJE_CFG_ACTIVO) return;
  window.__BLINDAJE_CFG_ACTIVO = true;
  const origFetch = window.fetch;
  window.fetch = async function(input, init) {
    try {
      const urlStr = (typeof input === "string") ? input : (input && input.url ? input.url : "");
      const method = (init && init.method ? init.method : "GET").toUpperCase();
      if (urlStr.includes("https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com") && (method === "PUT" || method === "PATCH") && init && typeof init.body === "string") {
        const payload = JSON.parse(init.body);
        if (payload && typeof payload === "object" && !Array.isArray(payload)) {
          // Nunca permitir que un PUT sobre /config.json o /estudio_plano.json borre campos existentes con vacios
          if (urlStr.includes("/config.json") || urlStr.includes("/estudio_plano.json")) {
            Object.keys(payload).forEach(k => {
              if (payload[k] === "" || payload[k] === null || payload[k] === undefined) delete payload[k];
              if (urlStr.includes("/config.json") && ["montoSeparacion","montoSeparacionPromo","activoSeparacionPromo","bonoDescuento","bonoDescuentoPromo","activoBonoDescuento","modoInteres","soloContado","mesesSinInteres","tasaTea","interesMas12"].includes(k)) delete payload[k];
              if (Array.isArray(payload[k]) && payload[k].length === 0 && (k === "inventarioLotes" || k === "poligonos")) delete payload[k];
            });
            init = Object.assign({}, init, { method: "PATCH", body: JSON.stringify(payload) });
            // Guardar copia de seguridad silenciosa en respaldo_seguridad_config.json
            if (urlStr.includes("/config.json") && Object.keys(payload).length >= 3) {
              const backupUrl = urlStr.replace("/config.json", "/respaldo_seguridad_config.json");
              origFetch(backupUrl, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).catch(() => {});
            }
          }
        }
      }
    } catch (_) {}
    const dom_roto_auto = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
    if (typeof input === "string" && input.startsWith(dom_roto_auto)) input = input.replace(dom_roto_auto, "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com");
    return origFetch.call(this, input, init);
  };
})();

window.agregarUrlVideoGaleria=function(){const inp=document.getElementById("cfg-video-tour"),u=(inp?.value||"").trim();if(!u)return alert("Pega primero la URL del video (YouTube/TikTok/MP4).");if(!window.galeriaVideosProyecto)window.galeriaVideosProyecto=[];window.galeriaVideosProyecto.push(u);inp.value="";if(typeof renderizarGaleriaVideosCfg==="function")renderizarGaleriaVideosCfg();else if(typeof guardarConfiguracion==="function")guardarConfiguracion();alert("✅ Video agregado a la galería.");};


// === SELECTOR DESPLEGABLE PRIVATE WEALTH (FLOTANTE SOBRE TODO CON SCROLL Y FLECHAS) ===
(function() {
  function montarDropdownProyPW() {
    const sel = document.getElementById("sel-proyecto-cfg");
    if (!sel || sel.dataset.pwDropdownInit) return;
    sel.dataset.pwDropdownInit = "1";

    const oldM = document.getElementById("pw-sel-proy-menu");
    if (oldM) oldM.remove();

    const wrap = document.createElement("div");
    wrap.id = "pw-sel-proy-wrap";
    wrap.style.cssText = "position:relative; display:inline-block; flex:0 1 275px; min-width:210px; max-width:100%;";
    if (sel.parentElement) { sel.parentElement.style.flex = "1 1 auto"; sel.parentElement.style.gap = "8px"; }
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.style.cssText = "position:absolute; opacity:0; pointer-events:none; width:1px; height:1px;";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "pw-sel-proy-btn";
    btn.style.cssText = "width:100%; display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 14px; border-radius:11px; border:1.5px solid #D4AF37; background:#FFFFFF; color:#0B1F3A; font-weight:800; font-size:0.88rem; cursor:pointer; box-shadow:0 3px 10px rgba(11,31,58,0.08); text-align:left;";
    btn.innerHTML = '<span id="pw-sel-proy-lbl" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Cargando...</span><span style="color:#B48A1E;font-size:0.75rem;flex-shrink:0;">▼</span>';

    const menu = document.createElement("div");
    menu.id = "pw-sel-proy-menu";
    menu.style.cssText = "display:none; position:fixed; z-index:999999; background:#FFFFFF; border:2px solid #D4AF37; border-radius:13px; box-shadow:0 18px 42px rgba(11,31,58,0.28); padding:6px; max-height:280px; overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin;";

    wrap.appendChild(btn);
    document.body.appendChild(menu);

    const posicionarMenu = () => {
      const r = btn.getBoundingClientRect();
      menu.style.left = Math.max(8, r.left) + "px";
      menu.style.width = Math.max(220, r.width) + "px";
      menu.style.top = (r.bottom + 6) + "px";
    };

    const sincronizarVisual = () => {
      const optSel = sel.options[sel.selectedIndex];
      const lbl = document.getElementById("pw-sel-proy-lbl");
      if (lbl) lbl.textContent = optSel ? optSel.textContent : "Seleccionar proyecto";
      menu.innerHTML = "";
      Array.from(sel.options).forEach(opt => {
        const item = document.createElement("div");
        const activo = opt.value === sel.value;
        item.dataset.val = opt.value;
        item.style.cssText = "display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 12px; border-radius:9px; font-size:0.86rem; font-weight:" + (activo ? "800" : "600") + "; cursor:pointer; margin-bottom:3px; transition:background 0.12s; background:" + (activo ? "#0B1F3A" : "#FFFFFF") + "; color:" + (activo ? "#FFFFFF" : "#0F172A") + "; border:1px solid " + (activo ? "#D4AF37" : "transparent") + ";";
        item.innerHTML = '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + opt.textContent + '</span>' + (activo ? '<span style="color:#E6C766;font-weight:900;">✓</span>' : '');
        item.onmouseenter = () => { if (!activo) item.style.background = "#F1EBD9"; };
        item.onmouseleave = () => { if (!activo) item.style.background = "#FFFFFF"; };
        item.onclick = (e) => {
          e.stopPropagation();
          menu.style.display = "none";
          if (sel.value !== opt.value) {
            sel.value = opt.value;
            sel.dispatchEvent(new Event("change", { bubbles: true }));
          }
          sincronizarVisual();
        };
        menu.appendChild(item);
      });
    };

    btn.onclick = (e) => {
      e.stopPropagation();
      sincronizarVisual();
      if (menu.style.display === "block") {
        menu.style.display = "none";
      } else {
        posicionarMenu();
        menu.style.display = "block";
        const actEl = menu.querySelector('[data-val="' + sel.value + '"]');
        if (actEl) actEl.scrollIntoView({ block: "nearest" });
      }
    };

    btn.onkeydown = (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const dir = e.key === "ArrowDown" ? 1 : -1;
        const nextIdx = Math.max(0, Math.min(sel.options.length - 1, sel.selectedIndex + dir));
        if (nextIdx !== sel.selectedIndex) {
          sel.selectedIndex = nextIdx;
          sel.dispatchEvent(new Event("change", { bubbles: true }));
          sincronizarVisual();
        }
      }
    };

    window.addEventListener("resize", () => { if (menu.style.display === "block") posicionarMenu(); });
    window.addEventListener("scroll", () => { if (menu.style.display === "block") posicionarMenu(); }, true);
    document.addEventListener("click", (e) => { if (!menu.contains(e.target) && e.target !== btn) menu.style.display = "none"; });

    const obs = new MutationObserver(sincronizarVisual);
    obs.observe(sel, { childList: true, subtree: true, characterData: true, attributes: true });
    setInterval(sincronizarVisual, 700);
    sincronizarVisual();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montarDropdownProyPW);
  else montarDropdownProyPW();
})();


// === SINCRONIZADOR MEDIDORES PX Y GRADOS DE ETIQUETA LOTE ===
setInterval(() => {
  [["lote-edit-tam","lote-edit-tam-val","px"],["lote-edit-ang","lote-edit-ang-val","°"],["lote-lbl-tam","lote-lbl-tam-val","px"],["lote-lbl-ang","lote-lbl-ang-val","°"]].forEach(([inpId, spId, suf]) => {
    const inp = document.getElementById(inpId), sp = document.getElementById(spId);
    if (inp && sp && sp.textContent !== inp.value + suf) sp.textContent = inp.value + suf;
  });
}, 180);

window.hidratarCamposDesdeNubeSeguro = async function(pidForzado) {
  const sel = document.getElementById("sel-proyecto-cfg");
  const pid = pidForzado || (sel && sel.value) || (typeof idActivo !== "undefined" ? idActivo : "proyecto-principal");
  if (!pid) return;
  const fb = (typeof window.obtenerUrlFirebaseSegura === "function" && window.obtenerUrlFirebaseSegura()) || "";
  if (!fb || !fb.includes("firebaseio.com")) return;
  try {
    const r = await fetch(fb + "/inmobiliaria/" + encodeURIComponent(pid) + "/config.json?t=" + Date.now());
    if (!r.ok) return;
    const c = await r.json();
    if (!c || typeof c !== "object") return;
    if (typeof listaProyectos === "object") listaProyectos[pid] = Object.assign(listaProyectos[pid] || {}, c);
    const put = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined && v !== null && String(v).trim() !== "") el.value = v; };
    put("cfg-empresa", c.nombreEmpresa); put("cfg-proyecto", c.nombreProyecto); put("cfg-tipo-inmueble", c.tipoInmueble);
    put("cfg-whatsapp", c.numeroWhatsapp); put("cfg-maps", c.enlaceGoogleMaps); put("cfg-coords", c.coordenadasSatelite);
    put("cfg-pin-asesor", c.pinAsesor || c.claveAsesor); put("cfg-pin-gerente", c.pinGerente || c.claveGerente);
    put("cfg-titular", c.titularCuentas); put("cfg-ruc", c.rucEmpresa); put("cfg-bcp", c.cuentaBcp);
    put("cfg-interbank", c.cuentaInterbank); put("cfg-caja", c.cuentaCajaHuancayo); put("cfg-yape", c.numeroYapePlin);
    put("cfg-doc-sunarp", c.docSunarp); put("cfg-doc-habilitacion", c.docHabilitacion);
    put("cfg-doc-perimetrico", c.docPerimetrico); put("cfg-doc-contrato", c.docContrato);
    if (typeof window.actualizarVistaLogoEmpresa === "function") window.actualizarVistaLogoEmpresa(c.logoEmpresa || "");
    if (Array.isArray(c.galeriaFotos) && typeof renderizarGaleriaFotos === "function") { window._fotosProyecto = c.galeriaFotos; renderizarGaleriaFotos(); }
  } catch (_) {}
};
document.addEventListener("DOMContentLoaded", () => {
  const s = document.getElementById("sel-proyecto-cfg");
  if (s) s.addEventListener("change", () => window.hidratarCamposDesdeNubeSeguro(s.value));
  setTimeout(() => window.hidratarCamposDesdeNubeSeguro(), 500);
  setTimeout(() => window.hidratarCamposDesdeNubeSeguro(), 1400);
});
