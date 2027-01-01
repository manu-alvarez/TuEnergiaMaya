import { useEffect,useRef,useState } from 'react';
import { Box,Checkbox,FormControlLabel,Typography } from '@mui/material';
import { readPublicStatus,sharedReady } from '../services/publicAi.js';
export default function PublicAiChoice({open,disabled,selected,onSelect,onToken,reset,allowShared=false,sharedConsent=false,onSharedConsent,onStatus}) {
  const [status,setStatus]=useState(null);
  const [consent,setConsent]=useState(false);
  const container=useRef(null);const widget=useRef(null);
  useEffect(()=>{if(!open)return;let active=true;readPublicStatus().then(v=>{if(active){setStatus(v);onStatus?.(v)}});return ()=>{active=false}},[open]);
  useEffect(()=>{
    if(!selected||!consent||!status||!container.current)return;
    let active=true;let script=document.querySelector('script[data-msb-turnstile]');
    function render(){if(!active||!window.turnstile||!container.current)return;
      widget.current=window.turnstile.render(container.current,{sitekey:status.siteKey,action:status.action,callback:onToken,'expired-callback':()=>onToken(''),'error-callback':()=>onToken('')});}
    if(window.turnstile)render();else{
      if(!script){script=document.createElement('script');script.dataset.msbTurnstile='1';script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;document.head.appendChild(script);}
      script.addEventListener('load',render);
    }
    return ()=>{active=false;script?.removeEventListener('load',render);if(widget.current!==null)window.turnstile?.remove(widget.current);widget.current=null;onToken('');};
  },[selected,consent,status,onToken]);
  useEffect(()=>{if(reset>0&&widget.current!==null){window.turnstile?.reset(widget.current);onToken('');}},[reset,onToken]);
  if(!status)return <Typography variant="caption" sx={{px:2,py:.5}}>Repertorio local · sin conexión IA pública.</Typography>;
  return <Box sx={{px:2,py:.5}}>
    <FormControlLabel control={<Checkbox checked={selected} disabled={disabled} onChange={e=>{onSelect(e.target.checked);if(!e.target.checked){setConsent(false);onSharedConsent?.(false)}}}/>} label="Lectura ampliada con IA gratuita"/>
    {selected&&<><FormControlLabel control={<Checkbox checked={consent} disabled={disabled} onChange={e=>{setConsent(e.target.checked);onToken('');if(!e.target.checked)onSharedConsent?.(false)}}/>} label="Acepto enviar solo mi consulta; no incluiré datos personales."/>{allowShared&&consent&&sharedReady(status)&&<FormControlLabel control={<Checkbox checked={sharedConsent} disabled={disabled} onChange={e=>onSharedConsent?.(e.target.checked)}/>} label="Autorizo además que esta pregunta general no sensible pueda llegar a proveedores Free del Gateway compartido (Groq, Z.ai, Munito y modelos locales; procesamiento internacional posible). Solo si Cloudflare no dispone de capacidad. No incluyo notas íntimas, creencias personales, fechas, archivos ni historial."/>}<Box ref={container}/></>}
  </Box>;
}
