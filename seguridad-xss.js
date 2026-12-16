(function(w){
  const MAP = {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};
  function escHTML(v){ return String(v == null ? "" : v).replace(/[&<>"']/g, c => MAP[c]); }
  function limpiarTexto(v, max){
    let s = String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
    return max && s.length > max ? s.slice(0, max) : s;
  }
  function sanitizarURL(u, permitirDataImg){
    const s = limpiarTexto(u, 2048);
    if (!s) return "";
    if (/^https?:\/\//i.test(s) || /^[./a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|svg|gif|mp4|pdf)(\?.*)?$/i.test(s)) return s;
    if (permitirDataImg && /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(s)) return s;
    return "";
  }
  function sanitizarSVG(svg){ return String(svg || "").replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "").replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, ""); }
  const SeguridadAuth = {
    verificarBloqueo(ctx){
      try{ const d = JSON.parse(localStorage.getItem("arcocasas_lock_"+ctx)||"{}"); if(d.until && Date.now()<d.until) return Math.ceil((d.until-Date.now())/1000); }catch(e){}
      return 0;
    },
    registrarFallo(ctx){
      try{ const k="arcocasas_lock_"+ctx, d=JSON.parse(localStorage.getItem(k)||"{}"), n=(d.fails||0)+1;
        localStorage.setItem(k, JSON.stringify({fails:n, until: n>=3 ? Date.now()+60000 : 0})); return n>=3 ? 60 : 0;
      }catch(e){ return 0; }
    },
    limpiarFallos(ctx){ try{ localStorage.removeItem("arcocasas_lock_"+ctx); }catch(e){} },
    generarPinAleatorio(len){ const a=new Uint32Array(len||6); crypto.getRandomValues(a); return Array.from(a,n=>n%10).join(""); }
  };
  w.SeguridadXSS = { escHTML, limpiarTexto, sanitizarURL, sanitizarSVG };
  w.SeguridadAuth = SeguridadAuth;
})(window);
(function(w){
  const LIM = { imagen:{max:8*1024*1024,ext:/\.(png|jpe?g|webp|svg)$/i}, pdf:{max:15*1024*1024,ext:/\.pdf$/i}, video:{max:60*1024*1024,ext:/\.mp4$/i} };
  async function validarArchivo(f, tipo){
    if(!f) return {ok:false,msg:"Archivo vacío."};
    const cfg = LIM[tipo] || LIM.imagen;
    if(f.size > cfg.max) return {ok:false,msg:"El archivo supera el tamaño máximo permitido ("+Math.round(cfg.max/1048576)+" MB)."};
    if(!cfg.ext.test(f.name||"")) return {ok:false,msg:"Extensión de archivo no permitida para "+tipo+"."};
    const b = new Uint8Array(await f.slice(0,16).arrayBuffer());
    const h = Array.from(b.slice(0,8)).map(x=>x.toString(16).padStart(2,"0")).join("");
    if(tipo==="pdf" && !h.startsWith("25504446")) return {ok:false,msg:"El archivo no es un PDF válido (firma inválida)."};
    if(tipo==="video" && !(b[4]===0x66&&b[5]===0x74&&b[6]===0x79&&b[7]===0x70)) return {ok:false,msg:"El archivo no es un video MP4 válido."};
    if(tipo==="imagen" && !/\.svg$/i.test(f.name) && !(h.startsWith("89504e47")||h.startsWith("ffd8ff")||h.startsWith("52494646"))) return {ok:false,msg:"Imagen corrupta o formato no soportado."};
    return {ok:true};
  }
  document.addEventListener("change", async function(e){
    const inp = e.target; if(!inp || inp.tagName!=="INPUT" || inp.type!=="file" || !inp.files || !inp.files[0]) return;
    const acc = (inp.accept||"").toLowerCase(), n = inp.files[0].name.toLowerCase();
    const tipo = acc.includes("pdf")||n.endsWith(".pdf") ? "pdf" : (acc.includes("mp4")||acc.includes("video")||n.endsWith(".mp4") ? "video" : "imagen");
    const r = await validarArchivo(inp.files[0], tipo);
    if(!r.ok){ alert("Archivo rechazado: "+r.msg); inp.value=""; e.stopImmediatePropagation(); }
  }, true);
  w.SeguridadArchivos = { validarArchivo };
})(window);

(function(){
  if (typeof document === "undefined" || window._btnFeedbackOk) return;
  window._btnFeedbackOk = true;
  const st = document.createElement("style");
  st.textContent = "button,.btn,.btn-top,[role='button']{transition:transform .12s ease,filter .18s ease,box-shadow .22s ease!important}button:active,.btn:active,.btn-top:active,.btn-clic-activo{filter:brightness(1.24) saturate(.80)!important;box-shadow:0 0 16px rgba(56,189,248,.85),inset 0 0 10px rgba(255,255,255,.38)!important;transform:scale(.97)!important}";
  (document.head || document.documentElement).appendChild(st);
  const activar = e => {
    const b = e.target && e.target.closest("button,.btn,.btn-top,[role='button']");
    if (!b || b.disabled) return;
    b.classList.remove("btn-clic-activo");
    void b.offsetWidth;
    b.classList.add("btn-clic-activo");
    clearTimeout(b._tClic);
    b._tClic = setTimeout(() => b.classList.remove("btn-clic-activo"), 260);
  };
  document.addEventListener("pointerdown", activar, true);
  document.addEventListener("click", activar, true);
})();
(function(){if(typeof document==="undefined"||window._btnGlowLock)return;window._btnGlowLock=true;const st=document.createElement("style");st.id="lock-btn-glow";st.textContent="button,.btn,.btn-top,[role='button']{transition:transform .12s ease,filter .18s ease,box-shadow .22s ease!important}button:active,.btn:active,.btn-top:active,.btn-clic-activo{filter:brightness(1.28) saturate(.75)!important;box-shadow:0 0 18px rgba(56,189,248,.92),inset 0 0 12px rgba(255,255,255,.45)!important;transform:scale(.965)!important}";(document.head||document.documentElement).appendChild(st);const fn=e=>{const b=e.target&&e.target.closest("button,.btn,.btn-top,[role='button']");if(!b||b.disabled)return;b.classList.remove("btn-clic-activo");void b.offsetWidth;b.classList.add("btn-clic-activo");clearTimeout(b._tGlow);b._tGlow=setTimeout(()=>b.classList.remove("btn-clic-activo"),280);};document.addEventListener("pointerdown",fn,true);document.addEventListener("click",fn,true);})();
