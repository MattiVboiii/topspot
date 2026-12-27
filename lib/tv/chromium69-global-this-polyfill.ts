export const CHROMIUM69_GLOBAL_THIS_POLYFILL =
  "(function(){if(typeof globalThis==='object')return;var g=typeof self!=='undefined'?self:typeof window!=='undefined'?window:Function('return this')();try{Object.defineProperty(g,'globalThis',{value:g,configurable:true,writable:true,enumerable:false});}catch(e){g.globalThis=g;}})();";

export const CHROMIUM69_GLOBAL_THIS_POLYFILL_SCRIPT_ID =
  "chromium69-global-this-polyfill";