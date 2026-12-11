/**
 * Haptic feedback: gamepad rumble and phone/tablet vibration.
 * Conventional Lathe Simulator · Copyright (c) 2026 Sam Lin · MIT License (see LICENSE)
 */
/* ---------- 震動回饋 ----------
   HAP.on：設定的「震動回饋」開關（localStorage lathe-haptics，預設開）；HAP.pad：目前使用的手把 index（gamepad.js 設定）。
   這個模組不匯入其他模組，motion.js 等底層模組也能直接呼叫。 */
export const HAP={on:(()=>{try{return localStorage.getItem('lathe-haptics')!=='0';}catch(e){return true;}})(),pad:null,busy:0};
export function setHaptics(on){HAP.on=on;try{localStorage.setItem('lathe-haptics',on?'1':'0');}catch(e){}}
function hapPad(){
  if(HAP.pad==null||!navigator.getGamepads)return null;
  const gp=navigator.getGamepads()[HAP.pad];return gp&&gp.connected&&gp.vibrationActuator?gp:null;
}
/* 手把震動：strong、weak 0～1，ms 毫秒 */
export function rumble(strong,weak,ms){
  if(!HAP.on)return;const gp=hapPad();if(!gp)return;
  try{const p=gp.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:strong,weakMagnitude:weak});p&&p.catch&&p.catch(()=>{});}catch(e){}
}
/* 撞刀、事故：手把強震 200 ms；手機與平板用 navigator.vibrate（只在這裡震） */
export function crashBuzz(k=1){
  if(!HAP.on)return;HAP.busy=performance.now()+220;
  rumble(Math.min(1,0.6+0.4*k),0.5,200);
  if(hapPad()==null&&navigator.vibrate&&matchMedia('(pointer: coarse)').matches){try{navigator.vibrate(Math.round(80+120*k));}catch(e){}}
}
