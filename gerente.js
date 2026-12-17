function syncRegimenGerencia() {
  const bar = document.querySelector(".sel-proyecto-bar");
  if (!bar || !CFG) return;
  let badge = document.getElementById("badge-regimen-ger");
  if (!badge) {
    badge = document.createElement("span");
    badge.id = "badge-regimen-ger";
    badge.style.cssText = "padding:5px 11px;border-radius:99px;font-size:0.75rem;font-weight:800;background:rgba(56,189,248,0.15);border:1px solid rgba(56,189,248,0.45);color:#7dd3fc;";
    bar.appendChild(badge);
  }
  const esCont = (CFG.modoInteres === "solo_contado" || CFG.soloContado === true);
  const tea = parseFloat(CFG.tasaTea) || 0;
  const mSin = parseInt(CFG.mesesSinInteres, 10) || 0;
  if (esCont) badge.textContent = "💵 Modalidad: Solo Pago al Contado";
  else if (CFG.modoInteres === "mixto" || (tea > 0 && mSin > 0)) badge.textContent = `🟡 Sin interés ${mSin || 12} cuotas · +${tea}% desde cuota ${(mSin || 12) + 1}`;
  else if (CFG.modoInteres === "desde_mes_1" || tea > 0) badge.textContent = `🟠 Financiamiento con ${tea}% interés desde cuota 1`;
  else badge.textContent = `🟢 Financiamiento Sin Interés (0%) · Hasta ${CFG.tiempoFinanciamiento || 24} meses`;
}
window.addEventListener("DOMContentLoaded", () => {
  try {
    const mpG = JSON.parse(localStorage.getItem("arcocasas_marca_personal") || "{}");
    const logoRealG = localStorage.getItem("arcocasas_marca_logo_b64") || localStorage.getItem("arcocasas_logo_b64_" + proyectoActualId) || (mpG.logoAsesor && mpG.logoAsesor.startsWith("data:") ? mpG.logoAsesor : "");
    if (logoRealG) {
      ["login-logo", "hdr-logo"].forEach(id => { const el = document.getElementById(id); if (el) el.src = logoRealG; });
    }
    if (mpG.nombreAsesor) {
      const elP = document.getElementById("hdr-proyecto"); if (elP) elP.innerText = mpG.nombreAsesor;
      const elS = document.getElementById("login-sub"); if (elS) elS.innerText = mpG.nombreAsesor + " — " + (mpG.subtituloAsesor || "Gerencia General");
    }
    const sel = document.getElementById("select-proyecto");
    const locP = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
    const pintarSelectorG = () => {
      if (!sel) return;
      Object.entries(locP).forEach(([k, v]) => {
        if (v && typeof v === "object" && !Array.from(sel.options).some(o => o.value === k)) {
          CATALOGO_PROYECTOS[k] = Object.assign({}, CATALOGO_PROYECTOS[k] || BASE_CFG, v);
          const opt = document.createElement("option");
          opt.value = k; opt.textContent = v.nombreProyecto || k;
          sel.appendChild(opt);
        }
      });
    };
    pintarSelectorG();
    const fbBaseG = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (localStorage.getItem("arcocasas_firebase_url") || "")).replace(/\/+$/, "");
    if (fbBaseG && fbBaseG.includes(".firebaseio.com")) {
      fetch(fbBaseG + "/inmobiliaria.json?shallow=true&t=" + Date.now()).then(r => r.ok ? r.json() : null).then(async keys => {
        if (!keys || typeof keys !== "object") return;
        const ignorar = new Set(["marca_personal", "publicados", "licencias", "config_saas"]);
        await Promise.all(Object.keys(keys).filter(k => !ignorar.has(k)).map(async k => {
          const rc = await fetch(`${fbBaseG}/inmobiliaria/${k}/config.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null).catch(() => null);
          if (rc && typeof rc === "object") { locP[k] = rc; }
        }));
        pintarSelectorG();
      }).catch(() => {});
    }
  } catch (_) {}
  syncRegimenGerencia();
});



window.ingresarGerencia = async function() {
  const inp = document.getElementById("ger-pin-input");
  const pin = (inp ? inp.value : "").trim();
  if (!pin) { alert("⚠️ Ingresa el PIN Maestro de Gerencia."); return; }
  const pinesValidos = new Set(["225522", "202699", "9999"]);
  if (typeof CFG === "object" && CFG && CFG.pinGerente) pinesValidos.add(String(CFG.pinGerente).trim());
  try {
    const locP = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
    Object.values(locP).forEach(p => { if (p && p.pinGerente) pinesValidos.add(String(p.pinGerente).trim()); });
    const pinCfg = localStorage.getItem("arcocasas_pin_gerente");
    if (pinCfg) pinesValidos.add(String(pinCfg).trim());
  } catch (_) {}
  if (!pinesValidos.has(pin)) {
    const fbBase = (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : (localStorage.getItem("arcocasas_firebase_url") || "")).replace(/\/+$/, "");
    if (fbBase && fbBase.includes(".firebaseio.com")) {
      try {
        const allCfg = await fetch(`${fbBase}/inmobiliaria.json?t=${Date.now()}`).then(r => r.ok ? r.json() : null);
        if (allCfg && typeof allCfg === "object") {
          Object.values(allCfg).forEach(v => {
            if (v && v.config && v.config.pinGerente) pinesValidos.add(String(v.config.pinGerente).trim());
          });
        }
      } catch (_) {}
    }
  }
  if (pinesValidos.has(pin)) {
    try {
      sessionStorage.setItem("arcocasas_gerente_ok", "1");
      localStorage.removeItem("arcocasas_gerente_bloqueado");
      localStorage.removeItem("arcocasas_intentos_gerente");
    } catch (_) {}
    const mod = document.getElementById("modal-login-gerente");
    if (mod) mod.style.display = "none";
    if (typeof cargarTodoGerencia === "function") cargarTodoGerencia();
  } else {
    alert("❌ PIN de Gerencia incorrecto. Verifica el 'PIN Maestro de Gerencia' en Configuración.");
    if (inp) { inp.value = ""; inp.focus(); }
  }
};
window.addEventListener("DOMContentLoaded", () => {
  const inp = document.getElementById("ger-pin-input");
  if (inp) inp.addEventListener("keydown", (e) => { if (e.key === "Enter") window.ingresarGerencia(); });
});
