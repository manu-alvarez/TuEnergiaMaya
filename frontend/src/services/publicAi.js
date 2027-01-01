const BASE='https://msb-public-ai.manuelalvarezdianez.workers.dev';
const APP='tu-energia-maya';
export async function readPublicStatus(fetcher=fetch){
  try{
    const r=await fetcher(BASE+'/v1/status?app='+APP,{cache:'no-store',credentials:'omit'});
    if(!r.ok)return null;
    const data=await r.json();
    return data.enabled===true&&typeof data.siteKey==='string'&&data.siteKey&&data.action==='msb_assist'&&Array.isArray(data.apps)&&data.apps.includes(APP) ? data : null;
  }catch{return null;}
}
export function sharedReady(status){return status?.sharedRoutingConfigured===true&&Array.isArray(status.sharedApps)&&status.sharedApps.includes(APP)&&Array.isArray(status.sharedModels)&&status.sharedModels.length>0;}
export async function sendPublicReflectionResponse(text, token, consent, fetcher=fetch,{status,sharedConsent=false}={}){
  if(!consent||!token||!text.trim())throw Error('Se necesita consentimiento y verificación.');
  if(sharedConsent&&!sharedReady(status))throw Error('Gateway compartido no disponible.');
  const r=await fetcher(BASE+'/v1/assist',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',body:JSON.stringify({app:APP,task:'assist',text,consent:true,turnstileToken:token,...(sharedConsent?{sharedConsent:true}:{})})});
  if(!r.ok)throw Error(r.status===429?'Cuota gratuita agotada. El repertorio local sigue disponible.':r.status===403?'Verificación necesaria.':'IA pública temporalmente no disponible.');
  const d=await r.json();
  if(d.ok!==true||typeof d.text!=='string'||!d.text.trim())throw Error('Respuesta no disponible.');
  if(status&&(d.app!==APP||d.task!=='assist'||!Array.isArray(status.models)||!status.models.includes(d.model)&&!(sharedConsent&&status.sharedModels.includes(d.model))))throw Error('Respuesta o modelo no autorizado.');
  return {text:d.text,model:d.model};
}
export async function sendPublicReflection(text,token,consent,fetcher=fetch){return (await sendPublicReflectionResponse(text,token,consent,fetcher)).text;}
export function localReflection(text,context){
  const q=String(text).toLowerCase();
  if(/ayuda|qué es|que es|diferencia/.test(q)&&/dreamspell|tzolkin|maya/.test(q))return 'El Dreamspell 13:20 es un sistema simbólico moderno. No equivale al Chol Q’ij o Tzolk’in maya tradicional. Puedes consultar su calendario, los sellos, tonos y ondas desde el menú principal.';
  if(/or[aá]culo|quinta fuerza/.test(q))return 'En Dreamspell, el oráculo relaciona destino, guía, análogo, antípoda y oculto. Abre la Quinta Fuerza de tu Kin para consultar las cinco relaciones calculadas. Son símbolos de reflexión, no predicciones.';
  if(context&&/hoy|energ[ií]a|kin|tono|sello/.test(q))return 'Consulta local · Kin '+context.kinNumber+': '+context.seal+' '+context.tone+' '+context.color+'. '+(context.affirmation||'')+' Puedes mirar cómo resuena esa cualidad contigo, sin tomarla como una indicación obligatoria.';
  return 'Consulta local: puedo orientarte sobre el Kin mostrado, la Quinta Fuerza y la diferencia entre Dreamspell y el calendario maya tradicional. Para otras preguntas utiliza las secciones de conocimiento del menú o, si está disponible, activa la lectura IA ampliada.';
}
