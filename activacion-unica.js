(function() {
  const KEY_LOCAL = "proptech_llave_unica_instalacion_v1";

  function generarHuellaDispositivo() {
    let hid = localStorage.getItem("proptech_device_uid");
    if (!hid) {
      hid = "DEV-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      localStorage.setItem("proptech_device_uid", hid);
    }
    return hid;
  }

  function validarFormatoLlave(cod) {
    const limpio = String(cod || "").trim().toUpperCase();
    return /^LLAVE-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(limpio);
  }

  async function fbCheck(urlBase, path, method, body) {
    const clean = String(urlBase || "").replace(/\/+$/, "");
    if (!clean) return null;
    const opt = { method: method || "GET", headers: { "Content-Type": "application/json" } };
    if (body !== undefined) opt.body = JSON.stringify(body);
    const r = await fetch(clean + "/" + path + ".json", opt);
    if (!r.ok) return null;
    return await r.json();
  }

  async function verificarLicenciaUnica() {
    const devId = generarHuellaDispositivo();
    const guardado = JSON.parse(localStorage.getItem(KEY_LOCAL) || "null");
    const cfgUrl = (window.PROYECTO && window.PROYECTO.urlFirebase) || (guardado && guardado.firebaseUrl) || "";

    if (guardado && guardado.codigo && guardado.deviceId === devId && guardado.firebaseUrl) { return; } if (false) {
      if (!cfgUrl) return;
      try {
        const urlCheck = (guardado && guardado.firebaseUrl) ? guardado.firebaseUrl : cfgUrl;
        const rem = await fbCheck(urlCheck, "licencia_llave_mano", "GET");
        if (rem && rem.codigo === guardado.codigo && rem.deviceId === devId) return;
        if (rem && rem.deviceId && rem.deviceId !== devId) {
          mostrarBloqueoCopia("Esta licencia (" + guardado.codigo + ") ya fue activada en otro dispositivo o entorno.");
          return;
        }
      } catch (e) { return; }
    }

    mostrarModalActivacionUnica(devId, cfgUrl);
  }

  function mostrarBloqueoCopia(motivo) {
    if (document.getElementById("modal-bloqueo-llave-unica")) return;
    const ov = document.createElement("div");
    ov.id = "modal-bloqueo-llave-unica";
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#020617;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc;text-align:center;";
    ov.innerHTML = '<div style="max-width:460px;background:#0f172a;border:2px solid #dc2626;border-radius:18px;padding:26px;">'
      + '<div style="font-size:42px;margin-bottom:8px;">🔒</div>'
      + '<h2 style="margin:0 0 8px;color:#f87171;font-size:20px;">Licencia de Instalación Única Bloqueada</h2>'
      + '<p style="font-size:13.5px;color:#cbd5e1;line-height:1.5;margin-bottom:14px;">' + motivo + '</p>'
      + '<div style="font-size:12px;color:#94a3b8;background:#1e293b;padding:10px;border-radius:10px;">Cada paquete Llave en Mano permite una sola activación oficial. Contacta a soporte técnico para adquirir una licencia adicional.</div></div>';
    document.body.appendChild(ov);
  }

  function mostrarModalActivacionUnica(devId, urlInicial) {
    if (document.getElementById("modal-activar-llave-unica")) return;
    const ov = document.createElement("div");
    ov.id = "modal-activar-llave-unica";
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(2,6,23,.97);display:flex;align-items:center;justify-content:center;padding:18px;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc;";
    ov.innerHTML = '<div style="width:100%;max-width:460px;background:#0f172a;border:2px solid #f59e0b;border-radius:18px;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,.75);">'
      + '<div style="font-size:11px;font-weight:800;letter-spacing:1.2px;color:#fbbf24;text-transform:uppercase;">ACTIVACIÓN DE SOFTWARE · LICENCIA ÚNICA</div>'
      + '<h2 style="margin:6px 0 8px;font-size:20px;color:#fff;">Activar Sistema Inmobiliario</h2>'
      + '<p style="margin:0 0 14px;font-size:13px;color:#94a3b8;line-height:1.45;">Ingresa el código único entregado con tu compra y la URL de tu base de datos Firebase. Esta activación quedará vinculada exclusivamente a esta instalación.</p>'
      + '<label style="display:block;font-size:12px;font-weight:700;color:#cbd5e1;margin-bottom:4px;">Código Único de Licencia</label>'
      + '<input id="inp-llave-unica" type="text" placeholder="Ej: LLAVE-2026-3500" style="width:100%;box-sizing:border-box;background:#020617;border:1px solid #475569;color:#fbbf24;font-weight:800;letter-spacing:1px;border-radius:10px;padding:11px;font-size:15px;text-align:center;margin-bottom:12px;text-transform:uppercase;" />'
      + '<label style="display:block;font-size:12px;font-weight:700;color:#cbd5e1;margin-bottom:4px;">URL de tu Firebase Realtime Database</label>'
      + '<input id="inp-fb-llave-unica" type="url" value="' + (urlInicial || "") + '" placeholder="https://firebaseio.com" style="width:100%;box-sizing:border-box;background:#020617;border:1px solid #475569;color:#fff;border-radius:10px;padding:10px;font-size:13px;margin-bottom:14px;" />'
      + '<button id="btn-activar-llave-unica" type="button" style="width:100%;background:#22c55e;color:#052e16;border:none;border-radius:10px;padding:12px;font-size:14.5px;font-weight:900;cursor:pointer;">🔓 Activar Licencia Única Ahora</button>'
      + '<div style="margin-top:10px;font-size:11px;color:#64748b;text-align:center;">ID de Instalación: <b>' + devId + '</b> · Uso único no transferible</div></div>';

    document.body.appendChild(ov);
    document.getElementById("btn-activar-llave-unica").onclick = async () => {
      const btn = document.getElementById("btn-activar-llave-unica");
      const cod = document.getElementById("inp-llave-unica").value.trim().toUpperCase();
      const fbUrl = document.getElementById("inp-fb-llave-unica").value.trim().replace(/\/+$/, "");
      if (!validarFormatoLlave(cod)) {
        alert("⚠️ Formato inválido. El código debe tener el formato LLAVE-XXXX-XXXX (ej: LLAVE-2026-3500).");
        return;
      }
      if (!fbUrl || !fbUrl.startsWith("https://")) {
        alert("⚠️ Ingresa la URL válida de tu Firebase Realtime Database (https://...).");
        return;
      }
      btn.disabled = true; btn.textContent = "⏳ Verificando disponibilidad de llave...";
      try {
        const existente = await fbCheck(fbUrl, "licencia_llave_mano", "GET");
        if (existente && existente.consumida && existente.deviceId !== devId) {
          ov.remove();
          mostrarBloqueoCopia("Este entorno ya fue activado previamente con otra instalación (" + (existente.codigo || "CONSUMIDA") + ").");
          return;
        }
        const registro = {
          consumida: true,
          codigo: cod,
          deviceId: devId,
          firebaseUrl: fbUrl,
          fechaActivacion: new Date().toLocaleString("es-PE")
        };
        const ok = await fbCheck(fbUrl, "licencia_llave_mano", "PUT", registro);
        if (!ok) {
          alert("⚠️ No se pudo registrar la llave en tu Firebase. Verifica que las reglas de Realtime Database permitan lectura/escritura.");
          btn.disabled = false; btn.textContent = "🔓 Activar Licencia Única Ahora";
          return;
        }
        localStorage.setItem(KEY_LOCAL, JSON.stringify(registro));
        ov.remove();
        alert("✅ ¡Licencia Llave en Mano activada con éxito! Tu sistema ya quedó vinculado a esta instalación.");
      } catch (e) {
        alert("Error de red al validar la licencia: " + (e.message || e));
        btn.disabled = false; btn.textContent = "🔓 Activar Licencia Única Ahora";
      }
    };
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", verificarLicenciaUnica);
  } else {
    verificarLicenciaUnica();
  }
})();
