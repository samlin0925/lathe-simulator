/**
 * Graphics quality setting (low-quality / power-saving mode).
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
/* ---------- 低畫質（省電）模式 ----------
   GFX.low：設定的「低畫質（省電）」開關（localStorage lathe-gfx-low，預設關）。
   開啟時：解析度上限 1 倍、不畫陰影、最多約 30 fps、工件網格較粗且較少重建。
   反鋸齒只能在建立 WebGL 時決定，所以重新整理頁面後才會跟著關掉。 */
export const GFX={low:(()=>{try{return localStorage.getItem('lathe-gfx-low')==='1';}catch(e){return false;}})(),hooks:[]};
export function setLowGfx(on){
  GFX.low=!!on;try{localStorage.setItem('lathe-gfx-low',GFX.low?'1':'0');}catch(e){}
  GFX.hooks.forEach(f=>f(GFX.low));
}
export function onGfx(f){GFX.hooks.push(f);}
