// Módulo sin 'use client': el layout (componente de servidor) inserta este script en <head>.

export const CLAVE_SISTEMA = 'expediente-digital:pref-sistema';

/** Aplica el tema guardado antes de pintar, para evitar el destello claro en modo oscuro. */
export const SCRIPT_TEMA = `(function(){try{var p=JSON.parse(localStorage.getItem('${CLAVE_SISTEMA}')||'{}');var t=p.tema||'claro';var o=t==='oscuro'||(t==='sistema'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=o?'dark':'light';}catch(e){}})();`;
