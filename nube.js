
window.obtenerUrlFirebaseSegura = function() {
  try {
    const cands = [
      (typeof CFG !== "undefined" && CFG && CFG.urlFirebase) || "",
      (typeof PROYECTO !== "undefined" && PROYECTO && PROYECTO.urlFirebase) || "",
      localStorage.getItem("arcocasas_firebase_url") || ""
    ];
    try {
      const loc = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
      Object.values(loc).forEach(v => { if (v && v.urlFirebase) cands.push(v.urlFirebase); });
    } catch (_) {}
    for (const u of cands) {
      const lim = String(u || "").trim().replace(/\/+$/, "");
      if (lim.startsWith("https://") && lim.includes(".firebaseio.com") && lim .includes("-default-rtdb.")) {
        try { localStorage.setItem("arcocasas_firebase_url", lim); } catch (_) {}
        return lim;
      }
    }
  } catch (_) {}
  return "";
};

const NubeInmobiliaria = (function() {
  function obtenerConfig() {
    const cfg = typeof PROYECTO !== "undefined" ? PROYECTO : {};
    let urlBase = (cfg.urlFirebase || (typeof window.obtenerUrlFirebaseSegura === "function" ? window.obtenerUrlFirebaseSegura() : "") || "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com").trim().replace(new RegExp("/+$"), "");
    if (!urlBase || /^https?:\/\/firebaseio\.com$/i.test(urlBase) || !urlBase.includes("-default-rtdb.")) urlBase = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";
    const _domSel = (typeof document !== "undefined" && document.getElementById("sel-proyecto-cfg")) ? document.getElementById("sel-proyecto-cfg").value : "";
    const slug = (_domSel && _domSel.trim()) ||
                 (typeof window !== "undefined" && window.idActivo) ||
                 (typeof idActivo !== "undefined" && idActivo) ||
                 (cfg && cfg.id) ||
                 (typeof PROYECTO_ACTUAL_ID !== "undefined" && PROYECTO_ACTUAL_ID) ||
                 (cfg.nombreProyecto || "proyecto-principal").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") ||
                 "proyecto-principal";
    return { urlBase, slug, activa: urlBase.startsWith("http") };
  }

  function endpoint(ruta, urlOverride) {
    const { urlBase, slug } = obtenerConfig();
    const base = (urlOverride || urlBase || "").trim().replace(new RegExp("/+$"), "");
    if (!base) return "";
    return base + "/inmobiliaria/" + slug + "/" + ruta + ".json";
  }

  const KEY_COLA_OFFLINE = "arcocasas_cola_nube_offline";
  let _procesandoCola = false;

  function leerColaOffline() {
    try {
      const arr = JSON.parse(localStorage.getItem(KEY_COLA_OFFLINE) || "[]");
      if (!Array.isArray(arr)) return [];
      const ok = arr.filter(it => it && typeof it.url === "string" && it.url.includes("-default-rtdb.") && it.ts && (Date.now() - it.ts) < 600000);
      if (ok.length !== arr.length) localStorage.setItem(KEY_COLA_OFFLINE, JSON.stringify(ok));
      return ok;
    } catch (e) { return []; }
  }

  function guardarColaOffline(cola) {
    try {
      localStorage.setItem(KEY_COLA_OFFLINE, JSON.stringify(cola.slice(-150)));
    } catch (e) {}
    actualizarIndicadorOffline(cola.length, false);
  }

  function actualizarIndicadorOffline(pendientes, recienSincronizado) {
    if (typeof document === "undefined" || !document.body) return;
    let badge = document.getElementById("badge-resiliencia-nube");
    if (pendientes <= 0 && !recienSincronizado) {
      if (badge) badge.style.display = "none";
      return;
    }
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "badge-resiliencia-nube";
      badge.style.cssText = "position:fixed;bottom:14px;left:14px;z-index:10080;padding:8px 13px;border-radius:999px;font-family:system-ui,-apple-system,sans-serif;font-size:13px;font-weight:800;box-shadow:0 8px 22px rgba(0,0,0,0.35);pointer-events:auto;transition:opacity 0.25s;";
      document.body.appendChild(badge);
    }
    badge.style.display = "block";
    if (recienSincronizado && pendientes <= 0) {
      badge.style.background = "#065f46";
      badge.style.color = "#ecfdf5";
      badge.style.border = "1px solid #10b981";
      badge.innerText = "✅ Cambios sincronizados con la nube";
      setTimeout(() => { if (badge && leerColaOffline().length === 0) badge.style.display = "none"; }, 2800);
    } else {
      badge.style.background = "#78350f";
      badge.style.color = "#fef3c7";
      badge.style.border = "1px solid #f59e0b";
      badge.style.fontSize = "11px"; badge.style.padding = "4px 9px"; badge.style.opacity = "0.88"; badge.innerHTML = "☁️ " + pendientes + " pend. <span onclick=\"localStorage.removeItem('arcocasas_cola_nube_offline');this.parentElement.style.display='none';\" style=\"margin-left:6px;cursor:pointer;font-weight:900;\">✕</span>";
    }
  }

  function encolarOffline(url, metodo, payload) {
    if (!url || !url.includes(".firebaseio.com")) return;
    const cola = leerColaOffline();
    const idx = cola.findIndex(item => item && item.url === url);
    if (idx >= 0 && metodo === "PATCH" && cola[idx].metodo === "PATCH" && payload && typeof payload === "object" && !Array.isArray(payload)) {
      cola[idx].payload = Object.assign({}, cola[idx].payload || {}, payload);
      cola[idx].ts = Date.now();
    } else if (idx >= 0 && metodo === "PUT") {
      cola[idx] = { url, metodo, payload, ts: Date.now() };
    } else {
      cola.push({ url, metodo, payload, ts: Date.now() });
    }
    guardarColaOffline(cola);
  }

  async function enviarDirecto(url, metodo, payload) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
    try {
      const res = await fetch(url, {
        method: metodo,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.status >= 400 && res.status < 500) return true;
      return res.ok;
    } catch (e) { return false; }
  }

  async function procesarColaOffline() {
    if (_procesandoCola) return 0;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      actualizarIndicadorOffline(leerColaOffline().length, false);
      return 0;
    }
    const cola = leerColaOffline();
    if (!cola.length) return 0;
    _procesandoCola = true;
    let sincronizados = 0;
    try {
      const restantes = [];
      for (let i = 0; i < cola.length; i++) {
        const op = cola[i];
        if (!op || !op.url || !op.url.includes(".firebaseio.com") || (op.ts && (Date.now() - op.ts) > 86400000)) continue;
        const ok = await enviarDirecto(op.url, op.metodo || "PUT", op.payload);
        if (ok) sincronizados++;
        else restantes.push(op);
      }
      guardarColaOffline(restantes);
      if (sincronizados > 0 && restantes.length === 0) {
        actualizarIndicadorOffline(0, true);
      }
    } finally {
      _procesandoCola = false;
    }
    return sincronizados;
  }

  async function subirDatos(ruta, datos, urlOverride) {
    const url = endpoint(ruta, urlOverride);
    if (!url) return false;
    const ok = await enviarDirecto(url, "PUT", datos);
    if (!ok) {
      encolarOffline(url, "PUT", datos);
      return false;
    }
    if (leerColaOffline().length > 0) procesarColaOffline();
    return true;
  }

  async function actualizarNodo(ruta, parcial, urlOverride) {
    const url = endpoint(ruta, urlOverride);
    if (!url) return false;
    const ok = await enviarDirecto(url, "PATCH", parcial);
    if (!ok) {
      encolarOffline(url, "PATCH", parcial);
      return false;
    }
    if (leerColaOffline().length > 0) procesarColaOffline();
    return true;
  }

  if (typeof window !== "undefined") {
    window.addEventListener("online", () => { setTimeout(procesarColaOffline, 400); });
    window.addEventListener("DOMContentLoaded", () => {
      const pend = leerColaOffline().length;
      if (pend > 0) {
        actualizarIndicadorOffline(pend, false);
        setTimeout(procesarColaOffline, 1200);
      }
    });
    setInterval(() => {
      if (leerColaOffline().length > 0 && (!document.hidden)) procesarColaOffline();
    }, 15000);
  }

  async function leerDatos(ruta, urlOverride) {
    const url = endpoint(ruta, urlOverride);
    if (!url) return null;
    try {
      const res = await fetch(url + "?t=" + Date.now());
      if (!res.ok) return null;
      return await res.json();
    } catch (e) { return null; }
  }

  function escucharTiempoReal(ruta, callback) {
    const url = endpoint(ruta);
    if (!url) return null;
    let ultimoHash = "";
    const refrescar = async () => {
      const data = await leerDatos(ruta);
      if (!data) return;
      const hash = JSON.stringify(data);
      if (hash !== ultimoHash) {
        ultimoHash = hash;
        callback(data);
      }
    };
    refrescar();
    const timer = setInterval(refrescar, 15000);
    if (typeof EventSource !== "undefined") {
      try {
        const es = new EventSource(url);
        es.addEventListener("put", refrescar);
        es.addEventListener("patch", refrescar);
      } catch (e) {}
    }
    return timer;
  }


  async function registrarEventoAnalitica(loteId, tipoEvento, asesorNombre) {
    const { activo } = (() => ({ activo: obtenerConfig().activa }))();
    if (!activo) return;
    try {
      if (loteId) {
        const actual = (await leerDatos("analitica/lotes/" + loteId)) || { vistas: 0, clicsWsp: 0 };
        const patch = {
          vistas: (Number(actual.vistas) || 0) + (tipoEvento === "vista" ? 1 : 0),
          clicsWsp: (Number(actual.clicsWsp) || 0) + (tipoEvento === "wsp" ? 1 : 0),
          ultimaActividad: new Date().toLocaleString("es-PE")
        };
        await actualizarNodo("analitica/lotes/" + loteId, patch);
      }
      if (asesorNombre) {
        const slugAse = asesorNombre.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        if (slugAse) {
          const actAse = (await leerDatos("analitica/asesores/" + slugAse)) || { nombre: asesorNombre, vistas: 0, clicsWsp: 0 };
          await actualizarNodo("analitica/asesores/" + slugAse, {
            nombre: asesorNombre,
            vistas: (Number(actAse.vistas) || 0) + (tipoEvento === "vista" ? 1 : 0),
            clicsWsp: (Number(actAse.clicsWsp) || 0) + (tipoEvento === "wsp" ? 1 : 0)
          });
        }
      }
    } catch (e) {}
  }

  
  function aplicarIdentidadClienteDOM() {
    const cfg = window.PROYECTO || {};
    const slugAct = (typeof PROYECTO_ACTUAL_ID !== "undefined") ? PROYECTO_ACTUAL_ID : (cfg.id || "");
    if (cfg.esDinamicoNube && cfg.nombreProyecto) {
      const nom = String(cfg.nombreProyecto).trim();
      ["hdr-empresa", "login-sub"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = nom;
      });
      const elProy = document.getElementById("hdr-proyecto");
      if (elProy) elProy.textContent = "Panel Administrativo · " + slugAct;
      const selP = document.getElementById("select-proyecto");
      if (selP && selP.options.length > 0) {
        Array.from(selP.options).forEach(o => { if (o.value === slugAct) o.textContent = nom; });
      }
      if (typeof poblarSelectorProyectos === "function") {
        poblarSelectorProyectos();
        if (typeof cargarFormularioDesdeMemoria === "function") cargarFormularioDesdeMemoria();
      }
      document.title = nom + " — Gestión";
    }
    if (slugAct) {
      document.querySelectorAll('a[href^="asesor.html"], a[href^="index.html"], a[href^="catalogo.html"]').forEach(a => {
        const base = a.getAttribute("href").split("?")[0];
        a.setAttribute("href", base + "?proyecto=" + encodeURIComponent(slugAct));
      });
    }
    const planInfo = window.SAAS_PLAN_ACTUAL || { plan: "full" };
    if (planInfo.plan !== "full") {
      document.querySelectorAll('a[href*="configurar.html"]').forEach(a => {
        a.style.display = "none";
      });
    }
  }

  async function hidratarProyectoDinamico() {
    if (typeof window.PROYECTO === "object" && window.PROYECTO.esDinamicoNube) {
      const rem = await leerDatos("config_proyecto");
      if (rem && typeof rem === "object") {
        Object.assign(window.PROYECTO, rem);
        window.CFG = window.PROYECTO;
      }
    }
  }

  async function validarLicenciaSaaS() {
    await hidratarProyectoDinamico();
    const { slug, activa } = obtenerConfig();
    const host = (window.location.hostname || "").toLowerCase();
    const esLocal = !host || host === "localhost" || host === "127.0.0.1" || window.location.protocol === "file:";
    const keyCache = "arcocasas_lic_saas_" + slug;

    const wspSoporteDefecto = "51900000000";
    function abrirModalRenovacionSaaS(asunto, wspCustom) {
      const viejo = document.getElementById("modal-renovacion-saas");
      if (viejo) viejo.remove();

      const planes = [
        { id: "basico", nombre: "Plan Básico", meses: 1, regular: 89, intro: 50, asesores: "Hasta 10 asesores", extra: 10 },
        { id: "oro", nombre: "Plan Oro", meses: 3, regular: 239, intro: 130, asesores: "Hasta 15 asesores", extra: 30 },
        { id: "platinum", nombre: "Plan Platinum", meses: 6, regular: 449, intro: 240, asesores: "Hasta 25 asesores", extra: 60 },
        { id: "diamante", nombre: "Plan Diamante", meses: 12, regular: 790, intro: 400, asesores: "Asesores ilimitados", extra: 120 },
        { id: "full", nombre: "Licencia Full Mano (Pago Único)", meses: 0, regular: 5500, intro: 3500, asesores: "Proyectos y Asesores Ilimitados", extra: 0 }
      ];

      let planSel = planes[0];
      let cantProy = Math.max(1, (typeof LISTA_PROY !== "undefined" && Array.isArray(LISTA_PROY)) ? LISTA_PROY.length : 1);

      const ov = document.createElement("div");
      ov.id = "modal-renovacion-saas";
      ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(2,6,23,.88);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;overflow-y:auto;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc;";
      ov.innerHTML = '<style>'
        + '#modal-renovacion-saas .box-saas{width:100%;max-width:760px;background:#0f172a;border:1px solid #334155;border-radius:18px;padding:20px;box-shadow:0 25px 50px rgba(0,0,0,.65);max-height:92dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;}'
        + '@media(max-width:640px){'
        + '#modal-renovacion-saas{padding:8px !important;align-items:flex-start !important;}'
        + '#modal-renovacion-saas .box-saas{padding:14px !important;border-radius:14px !important;margin:auto 0;}'
        + '#cuentas-pago-saas > div > div:last-child{grid-template-columns:1fr !important;gap:8px !important;}'
        + '#cuentas-pago-saas > div > div:last-child > div{min-height:auto !important;padding:12px !important;}'
        + '#cuentas-pago-saas .btn-copy-saas{min-height:38px !important;flex:1 !important;font-size:12px !important;padding:8px 10px !important;}'
        + '#inp-op-saas,#btn-confirmar-pago-saas{width:100% !important;min-height:42px !important;font-size:14px !important;}'
        + '}'
        + '</style><div class="box-saas">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid #1e293b;padding-bottom:12px;margin-bottom:14px;">'
        + '<div><span style="background:#f59e0b;color:#111827;font-size:11px;font-weight:800;padding:3px 8px;border-radius:999px;text-transform:uppercase;">🔥 Oferta de Introducción</span>'
        + '<h3 style="margin:6px 0 2px;font-size:19px;color:#fff;">Renovación y Planes del Sistema</h3>'
        + '<p style="margin:0;font-size:12px;color:#94a3b8;">Proyecto: <b>' + String(slug).replace(/[<>&"']/g, '') + '</b> · Precios regulares tachados por lanzamiento</p></div>'
        + '<button id="cerrar-modal-saas" type="button" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:10px;padding:8px 12px;font-size:14px;font-weight:700;cursor:pointer;">✕</button></div>'
        + '<div id="grid-planes-saas" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px;margin-bottom:12px;"></div>'
        + '<div id="card-full-saas" style="border:2px solid #334155;background:linear-gradient(135deg,#1e1b4b,#0f172a);border-radius:12px;padding:12px 14px;margin-bottom:14px;cursor:pointer;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">'
        + '<div style="flex:1;min-width:220px;"><div style="font-size:13px;font-weight:800;color:#fbbf24;">👑 ¿Prefieres ser dueño total del sistema sin pagar mensualidades?</div>'
        + '<div style="font-size:12px;color:#e2e8f0;margin-top:3px;"><b>Licencia Full Mano (Pago Único):</b> Código Fuente + Marca Blanca + Proyectos y Asesores Ilimitados.</div></div>'
        + '<div style="text-align:right;"><div style="font-size:12px;color:#94a3b8;text-decoration:line-through;">S/ 5,500</div><div style="font-size:20px;font-weight:900;color:#34d399;">S/ 3,500</div></div></div>'
        + '<div id="fila-proyectos-saas" style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 14px;margin-bottom:14px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">'
        + '<div><div style="font-size:13px;font-weight:700;color:#fff;">Cantidad de Proyectos a gestionar</div><div style="font-size:11px;color:#94a3b8;">Incluye 1 proyecto base. Cada proyecto extra suma S/ 10/mes.</div></div>'
        + '<div style="display:flex;align-items:center;gap:10px;"><button id="menos-proy-saas" type="button" style="width:34px;height:34px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;font-size:18px;font-weight:700;cursor:pointer;">-</button>'
        + '<span id="num-proy-saas" style="font-size:16px;font-weight:800;min-width:24px;text-align:center;">' + cantProy + '</span>'
        + '<button id="mas-proy-saas" type="button" style="width:34px;height:34px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;font-size:18px;font-weight:700;cursor:pointer;">+</button></div></div>'
        + '<div style="background:#020617;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">'
        + '<div><div id="resumen-plan-saas" style="font-size:13px;font-weight:700;color:#e2e8f0;">Plan Básico (1 Mes)</div><div id="resumen-asesores-saas" style="font-size:12px;color:#38bdf8;">Hasta 10 asesores</div></div>'
        + '<div style="text-align:right;"><div style="font-size:11px;color:#94a3b8;">TOTAL A PAGAR</div><div id="total-pagar-saas" style="font-size:24px;font-weight:900;color:#22c55e;">S/ 50</div></div></div>'
        + '<div id="cuentas-pago-saas"></div>'
        + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px;"><input id="inp-op-saas" type="text" placeholder="N° de operación o nombre del titular (opcional)" style="flex:1;min-width:210px;background:#020617;border:1px solid #475569;color:#fff;border-radius:10px;padding:10px 12px;font-size:14px;" />'
        + '<button id="btn-confirmar-pago-saas" type="button" style="background:#22c55e;color:#052e16;border:none;border-radius:10px;padding:11px 18px;font-size:14px;font-weight:800;cursor:pointer;">✅ Ya realicé el pago</button></div>'
        + '<div id="estado-pago-saas" style="margin-top:10px;font-size:13px;color:#34d399;display:none;"></div></div>';
      document.body.appendChild(ov);
      const cardStyle = "background:#0f172a;border:1px solid #334155;border-radius:10px;padding:12px 10px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;min-height:175px;";
      const btnStyle = "background:#334155;color:#fff;border:none;border-radius:6px;padding:5px 10px;font-size:11px;font-weight:600;cursor:pointer;transition:background .2s;";
      document.getElementById("cuentas-pago-saas").innerHTML = '<div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:12px 14px;">'
        + '<div style="font-size:13px;font-weight:800;color:#fff;margin-bottom:10px;text-align:center;">💳 Cuentas Oficiales — Titular: DANILO JIMY MATEO PAREDES</div>'
        + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:10px;font-size:12px;">'
        + '<div style="' + cardStyle + '"><div style="font-weight:800;color:#c084fc;font-size:13px;">📱 YAPE (Inmediato)</div>'
        + '<div style="margin:6px 0;"><img src="qr-yape.png" alt="QR Yape" title="Toca para ampliar" onclick="this.style.width=this.style.width===\'170px\'?\'94px\':\'170px\';this.style.height=this.style.width;" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\';" style="width:94px;height:94px;object-fit:contain;border-radius:8px;background:#fff;padding:4px;margin:0 auto 4px;display:block;" /><div style="display:none;width:94px;height:94px;border-radius:8px;background:#1e293b;border:1px dashed #64748b;color:#94a3b8;font-size:10px;align-items:center;justify-content:center;padding:6px;margin:0 auto 4px;">Falta archivo qr-yape.png</div><div style="color:#f8fafc;font-weight:800;font-size:14px;font-family:monospace;letter-spacing:0.5px;">+51 964 910 011</div></div>'
        + '<button type="button" data-copy="964910011" class="btn-copy-saas" style="' + btnStyle + '">📋 Copiar Yape</button></div>'
        + '<div style="' + cardStyle + '"><div style="font-weight:800;color:#60a5fa;font-size:13px;">🏦 BCP Soles</div>'
        + '<div style="margin:auto 0;width:100%;"><div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;">Cuenta Corriente / Ahorros</div><div style="color:#fff;font-weight:800;font-size:14px;font-family:monospace;letter-spacing:0.5px;margin:2px 0 6px;">355-9646739-0-43</div><div style="font-size:10px;color:#94a3b8;">CCI Interbancario</div><div style="color:#cbd5e1;font-size:11px;font-family:monospace;">002-355-196467390043-63</div></div>'
        + '<div style="display:flex;gap:6px;justify-content:center;width:100%;"><button type="button" data-copy="35596467390043" class="btn-copy-saas" style="' + btnStyle + '">📋 Cta</button><button type="button" data-copy="00235519646739004363" class="btn-copy-saas" style="' + btnStyle + '">📋 CCI</button></div></div>'
        + '<div style="' + cardStyle + '"><div style="font-weight:800;color:#34d399;font-size:13px;">🏦 INTERBANK Soles</div>'
        + '<div style="margin:auto 0;width:100%;"><div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;">Cuenta Ahorros</div><div style="color:#fff;font-weight:800;font-size:14px;font-family:monospace;letter-spacing:0.5px;margin:2px 0 6px;">898-3300797026</div><div style="font-size:10px;color:#94a3b8;">CCI Interbancario</div><div style="color:#cbd5e1;font-size:11px;font-family:monospace;">003-898-013300797026-41</div></div>'
        + '<div style="display:flex;gap:6px;justify-content:center;width:100%;"><button type="button" data-copy="8983300797026" class="btn-copy-saas" style="' + btnStyle + '">📋 Cta</button><button type="button" data-copy="00389801330079702641" class="btn-copy-saas" style="' + btnStyle + '">📋 CCI</button></div></div>'
        + '</div></div>';

      function recalcular() {
        const grid = document.getElementById("grid-planes-saas");
        grid.innerHTML = "";
        planes.slice(0, 4).forEach(p => {
          const activo = planSel.id === p.id;
          const card = document.createElement("div");
          card.style.cssText = "border:2px solid " + (activo ? "#22c55e" : "#334155") + ";background:" + (activo ? "#052e16" : "#1e293b") + ";border-radius:12px;padding:10px;cursor:pointer;text-align:center;";
          card.innerHTML = '<div style="font-size:13px;font-weight:800;color:#fff;">' + p.nombre + '</div>'
            + '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">' + p.meses + (p.meses === 1 ? ' Mes' : ' Meses') + '</div>'
            + '<div style="font-size:12px;color:#94a3b8;text-decoration:line-through;">S/ ' + p.regular + '</div>'
            + '<div style="font-size:21px;font-weight:900;color:#22c55e;">S/ ' + p.intro + '</div>'
            + '<div style="font-size:11px;color:#38bdf8;margin-top:4px;">' + p.asesores + '</div>'
            + '<div style="font-size:10px;color:#cbd5e1;margin-top:2px;">+S/ ' + p.extra + ' por proyecto extra</div>';
          card.onclick = () => { planSel = p; recalcular(); };
          grid.appendChild(card);
        });
        document.getElementById("card-full-saas").style.borderColor = planSel.id === "full" ? "#22c55e" : "#334155";
        const filaProy = document.getElementById("fila-proyectos-saas");
        filaProy.style.opacity = planSel.id === "full" ? "0.45" : "1";
        filaProy.style.pointerEvents = planSel.id === "full" ? "none" : "auto";
        const extras = planSel.id === "full" ? 0 : Math.max(0, cantProy - 1);
        const total = planSel.intro + (extras * planSel.extra);
        document.getElementById("num-proy-saas").textContent = planSel.id === "full" ? "∞" : String(cantProy);
        document.getElementById("resumen-plan-saas").textContent = planSel.id === "full"
          ? "Licencia Full Mano (Pago Único) · Proyectos Ilimitados"
          : planSel.nombre + " (" + planSel.meses + (planSel.meses === 1 ? " Mes" : " Meses") + ") · " + cantProy + (cantProy === 1 ? " proyecto" : " proyectos");
        document.getElementById("resumen-asesores-saas").textContent = planSel.asesores + " incluidos";
        document.getElementById("total-pagar-saas").textContent = "S/ " + total;
      }
      recalcular();
      document.getElementById("cerrar-modal-saas").onclick = () => ov.remove();
      document.getElementById("card-full-saas").onclick = () => { planSel = planes[4]; recalcular(); };
      document.getElementById("menos-proy-saas").onclick = () => { if (cantProy > 1) { cantProy--; recalcular(); } };
      document.getElementById("mas-proy-saas").onclick = () => { if (cantProy < 30) { cantProy++; recalcular(); } };

      ov.querySelectorAll(".btn-copy-saas").forEach(btn => {
        btn.onclick = () => {
          const val = btn.getAttribute("data-copy");
          if (navigator.clipboard) navigator.clipboard.writeText(val).catch(() => {});
          const orig = btn.textContent;
          btn.textContent = "✓ Copiado";
          setTimeout(() => { btn.textContent = orig; }, 1400);
        };
      });

      document.getElementById("btn-confirmar-pago-saas").onclick = async () => {
        const op = (document.getElementById("inp-op-saas").value || "").trim();
        const extras = planSel.id === "full" ? 0 : Math.max(0, cantProy - 1);
        const total = planSel.intro + (extras * planSel.extra);
        const idSol = "ren_" + Date.now();
        const payload = {
          proyecto: slug,
          plan: planSel.nombre,
          proyectos: planSel.id === "full" ? "Ilimitados" : cantProy,
          totalSoles: total,
          operacion: op || "Sin especificar",
          fecha: new Date().toLocaleString("es-PE"),
          asunto: asunto || "Renovación"
        };
        try { await actualizarNodo("solicitudes_renovacion/" + idSol, payload); } catch (e) {}
        const msgWsp = "Hola Soporte (+51 964 910 011), ya realicé el pago de S/ " + total + " por " + payload.plan + " (" + payload.proyectos + " proy.) para el proyecto " + slug + (op ? ". Op/Titular: " + op : "");
        const box = document.getElementById("estado-pago-saas");
        box.style.display = "block";
        box.innerHTML = '✅ <b>Solicitud registrada.</b> Envía tu captura al WhatsApp <b>+51 964 910 011</b> para activar al instante. <button type="button" id="copiar-resumen-saas" style="margin-left:6px;background:#334155;color:#fff;border:none;border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer;">📋 Copiar mensaje</button>';
        const btnCop = document.getElementById("copiar-resumen-saas");
        if (btnCop) btnCop.onclick = () => { if (navigator.clipboard) navigator.clipboard.writeText(msgWsp).catch(() => {}); btnCop.textContent = "✓ Copiado"; };
      };
    }

    function bloquearPantalla(titulo, detalle, wspCustom) {
      const render = () => {
        if (document.getElementById("bloqueo-licencia-saas")) return;
        const ov = document.createElement("div");
        ov.id = "bloqueo-licencia-saas";
        ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#0f172a;color:#f8fafc;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,-apple-system,sans-serif;text-align:center;";
        ov.innerHTML = '<div style="max-width:440px;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:28px;box-shadow:0 20px 40px rgba(0,0,0,.5);"><div style="font-size:40px;margin-bottom:12px;">🔒</div><h2 style="margin:0 0 10px;font-size:20px;color:#fff;">' + titulo + '</h2><p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#cbd5e1;">' + detalle + '</p><button id="btn-abrir-planes-bloq" type="button" style="display:inline-flex;align-items:center;gap:8px;background:#22c55e;color:#052e16;border:none;font-weight:800;font-size:15px;padding:12px 20px;border-radius:10px;cursor:pointer;">💳 Ver Planes y Renovar</button></div>';
        document.body.innerHTML = "";
        document.body.appendChild(ov);
        const btn = document.getElementById("btn-abrir-planes-bloq");
        if (btn) btn.onclick = () => abrirModalRenovacionSaaS(titulo, wspCustom);
      };
      if (document.body) render();
      else document.addEventListener("DOMContentLoaded", render);
    }

    function avisarProximoVencimiento(diasRestantes, fechaVence, wspCustom, esPrueba) {
      const pag = (window.location.pathname || "").toLowerCase();
      if (!pag.includes("gerente")) return;
      const mostrar = () => {
        if (document.getElementById("aviso-vence-saas")) return;
        const bar = document.createElement("div");
        bar.id = "aviso-vence-saas";
        bar.style.cssText = "background:#f59e0b;color:#111827;padding:10px 14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;text-align:center;gap:10px;font-weight:700;font-size:clamp(12px,3.4vw,14px);line-height:1.35;position:sticky;top:0;z-index:99999;box-shadow:0 4px 12px rgba(0,0,0,.35);";
        bar.style.background = esPrueba ? "#4f46e5" : "#f59e0b"; bar.style.color = esPrueba ? "#ffffff" : "#111827"; bar.innerHTML = esPrueba ? ('<span>🎁 Versión Prueba Gratuita (Máx. 2 asesores): te quedan ' + diasRestantes + ' día(s) (' + fechaVence + ').</span><button id="btn-abrir-planes-bar" type="button" style="background:#22c55e;color:#052e16;border:none;padding:6px 14px;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap;">💳 Activar Plan Completo</button>') : ('<span>⚠️ Suscripción PREMIUM vence en ' + diasRestantes + ' día(s) (' + fechaVence + '). Contacta a soporte para renovar.</span><button id="btn-abrir-planes-bar" type="button" style="background:#111827;color:#fbbf24;border:none;padding:6px 14px;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap;">💳 Renovar Suscripción</button>');
        document.body.prepend(bar);
        const btn = document.getElementById("btn-abrir-planes-bar");
        if (btn) btn.onclick = () => abrirModalRenovacionSaaS("Vence " + fechaVence, wspCustom);
      };
      if (document.body) mostrar();
      else document.addEventListener("DOMContentLoaded", mostrar);
    }

    let lic = null, fechaSrv = null, respOk = false;
    if (activa) {
      let uLic = "";
      try {
        uLic = endpoint("licencia_saas");
        if (uLic) {
          const rLic = await fetch(uLic + "?t=" + Date.now(), { cache: "no-store" });
          const hdrDate = rLic.headers.get("date");
          if (hdrDate) { const dS = new Date(new Date(hdrDate).getTime() - 5*3600000); if (!isNaN(dS)) fechaSrv = dS.toISOString().slice(0, 10); }
          if (rLic.ok) { respOk = true; lic = await rLic.json(); }
        }
      } catch (e) {}
      try { localStorage.removeItem(keyCache); } catch (e) {}
      if (uLic && uLic.startsWith("https://") && !respOk && !esLocal && !location.hostname.includes("danilomateo2026.github.io")) {
        bloquearPantalla("Verificación requerida", "No se pudo validar la suscripción con el servidor. Verifica tu conexión a internet y recarga.", "");
        return { ok: false, motivo: "sin_verificacion_servidor" };
      }
    }
    const _topesPlan = { prueba: 2, basico: 10, oro: 15, platinum: 25, diamante: 999, full: 999 };
    const _planNom = (lic && lic.plan) ? String(lic.plan).toLowerCase() : "full";
    const _maxAse = (lic && Number(lic.maxAsesores)) ? Number(lic.maxAsesores) : (_topesPlan[_planNom] || 999);
    window.SAAS_PLAN_ACTUAL = { plan: _planNom, maxAsesores: _maxAse };
    window.abrirModalRenovacionSaaS = abrirModalRenovacionSaaS;
    aplicarIdentidadClienteDOM();
    if (!lic || typeof lic !== "object") return { ok: true, motivo: "sin_nodo" };

    if (!esLocal && Array.isArray(lic.dominios) && lic.dominios.length > 0) {
      const permitido = lic.dominios.some(d => {
        const dom = String(d || "").trim().toLowerCase();
        return dom && (host === dom || host.endsWith("." + dom));
      });
      if (!permitido) {
        bloquearPantalla("Dominio no autorizado", "Esta copia no tiene licencia activa para operar en <b>" + host + "</b>.", lic.whatsappSoporte);
        return { ok: false, motivo: "dominio" };
      }
    }

    if (lic.activa === false) {
      bloquearPantalla("Servicio suspendido", lic.mensaje || "La suscripción mensual de este proyecto se encuentra inactiva.", lic.whatsappSoporte);
      return { ok: false, motivo: "inactiva" };
    }

    if (lic.vence) {
      const hoy = fechaSrv || new Date(Date.now() - 5*3600000).toISOString().slice(0, 10);
      const vence = String(lic.vence).trim().slice(0, 10);
      if (hoy > vence) {
        bloquearPantalla("Suscripción vencida", lic.mensaje || "El periodo mensual finalizó el " + vence + ". Renueva tu plan para reactivar el sistema.", lic.whatsappSoporte);
        return { ok: false, motivo: "vencida" };
      }
      const _hoy0 = new Date(); _hoy0.setHours(0, 0, 0, 0); const _ven0 = new Date(vence + "T00:00:00"); const diffDias = Math.round((_ven0 - _hoy0) / 86400000);
      if (lic.plan === "prueba" && diffDias >= 0) {
        avisarProximoVencimiento(diffDias, vence, lic.whatsappSoporte, true);
      } else if (diffDias >= 0 && diffDias <= 5) {
        avisarProximoVencimiento(diffDias, vence, lic.whatsappSoporte, false);
      }
    }
    return { ok: true };
  }

  return { obtenerConfig, subirDatos, actualizarNodo, leerDatos, escucharTiempoReal, registrarEventoAnalitica, procesarColaOffline, validarLicenciaSaaS };
})();
