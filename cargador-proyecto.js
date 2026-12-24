window.leerJSONStorage = window.leerJSONStorage || function(clave, fallback) {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.warn("Cache corrupta ignorada en:", clave);
    return fallback;
  }
};

const _USP = new URLSearchParams(window.location.search);
const _PAG_ACTUAL = (window.location.pathname || "").toLowerCase();
const _PARAM_CLI = (_USP.get("cliente") || _USP.get("empresa") || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
if (_PARAM_CLI) {
  try { sessionStorage.setItem("arcocasas_cliente_saas", _PARAM_CLI); } catch (e) {}
} else if (_PAG_ACTUAL.includes("configurar")) {
  try { sessionStorage.removeItem("arcocasas_cliente_saas"); } catch (e) {}
}
const CLIENTE_SAAS_ACTIVO = (!_PAG_ACTUAL.includes("configurar"))
  ? (_PARAM_CLI || (function(){ try { return sessionStorage.getItem("arcocasas_cliente_saas") || ""; } catch(e){ return ""; } })())
  : "";

if (CLIENTE_SAAS_ACTIVO) {
  try {
    const prevCli = localStorage.getItem("arcocasas_ultimo_cliente_saas") || "";
    if (prevCli !== CLIENTE_SAAS_ACTIVO) {
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith("arcocasas_") && k !== "arcocasas_ultimo_cliente_saas") localStorage.removeItem(k);
      });
      localStorage.setItem("arcocasas_ultimo_cliente_saas", CLIENTE_SAAS_ACTIVO);
    }
  } catch (e) {}
}

const _FALLBACK_PROY = CLIENTE_SAAS_ACTIVO
  ? [{ id: CLIENTE_SAAS_ACTIVO, carpeta: "", nombre: CLIENTE_SAAS_ACTIVO.toUpperCase(), esDinamicoNube: true }]
  : [{ id: "proyecto-principal", carpeta: "proyectos/proyecto-principal", nombre: "Proyecto Principal" }];
const _RAW_LISTA = (!CLIENTE_SAAS_ACTIVO && typeof LISTA_SUBPROYECTOS !== "undefined" && Array.isArray(LISTA_SUBPROYECTOS))
  ? LISTA_SUBPROYECTOS.filter(p => p && typeof p === "object" && p.id && p.carpeta)
  : [];
const LISTA_PROY = _RAW_LISTA.length > 0 ? _RAW_LISTA : _FALLBACK_PROY;

const PARAM_PROY = (_USP.get("proyecto") || CLIENTE_SAAS_ACTIVO || "").trim();
const _PARAM_NORM = PARAM_PROY.toLowerCase();
const _DEF_NORM = (typeof PROYECTO_DEFECTO !== "undefined" ? String(PROYECTO_DEFECTO || "").trim().toLowerCase() : "");

const _SLUG_LIMPIO = PARAM_PROY.replace(/[^a-zA-Z0-9_-]/g, "");
const _ENCONTRADO_LOCAL = LISTA_PROY.find(p => String(p.id).trim().toLowerCase() === _PARAM_NORM);
const INFO_PROY_ACTIVO = _ENCONTRADO_LOCAL
  || (_SLUG_LIMPIO ? { id: _SLUG_LIMPIO, carpeta: "", nombre: _SLUG_LIMPIO.toUpperCase(), esDinamicoNube: true } : null)
  || LISTA_PROY.find(p => String(p.id).trim().toLowerCase() === _DEF_NORM)
  || LISTA_PROY[0];

const PROYECTO_ACTUAL_ID = String(INFO_PROY_ACTIVO.id || "proyecto-principal").trim();
const RUTA_PROYECTO = INFO_PROY_ACTIVO.carpeta ? (String(INFO_PROY_ACTIVO.carpeta).replace(/[^a-zA-Z0-9_\/.-]/g, "").replace(/\/+$/, "") + "/") : "";
const _URL_FB_MAESTRA = "https://proyectos-inmobiliarios-danilo-default-rtdb.firebaseio.com";

window.PROYECTO = window.PROYECTO || {
  id: PROYECTO_ACTUAL_ID,
  nombreProyecto: INFO_PROY_ACTIVO.nombre || PROYECTO_ACTUAL_ID,
  urlFirebase: _URL_FB_MAESTRA,
  esDinamicoNube: Boolean(INFO_PROY_ACTIVO.esDinamicoNube),
  inventarioLotes: []
};
window.CFG = window.CFG || window.PROYECTO;

if (RUTA_PROYECTO) {
  document.write('<script src="' + RUTA_PROYECTO + 'CONFIGURACION.js?v=' + Date.now() + '" onerror="window.PROYECTO=window.PROYECTO||{};window.CFG=window.CFG||window.PROYECTO;"><\/script>');
}
try {
  const _locMap = JSON.parse(localStorage.getItem("arcocasas_proyectos_local") || "{}");
  const _locProy = _locMap[PROYECTO_ACTUAL_ID] || _locMap[PROYECTO_ACTUAL_ID.toLowerCase()];
  if (_locProy && typeof _locProy === "object") {
    window.PROYECTO = Object.assign({}, window.PROYECTO || {}, _locProy, { id: PROYECTO_ACTUAL_ID });
    if (!_locProy.urlFirebase || _locProy.urlFirebase === "") {
      window.PROYECTO.urlFirebase = _URL_FB_MAESTRA;
    }
    window.CFG = window.PROYECTO;
  }
} catch (_) {}

window.addEventListener("DOMContentLoaded", function() {
  if (typeof NubeInmobiliaria !== "undefined" && typeof NubeInmobiliaria.validarLicenciaSaaS === "function") {
    NubeInmobiliaria.validarLicenciaSaaS();
  }
});
