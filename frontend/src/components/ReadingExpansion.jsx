import { useState,useRef } from 'react';
import { Box,Button,Typography,CircularProgress } from '@mui/material';
import PersonalAiChoice from './PersonalAiChoice';
import PublicAiChoice from './PublicAiChoice';
import { buildPublicReading,requestPublicReading } from '../services/symbolicReadings';
import { personalAiError } from '../services/personalAi';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';

export default function ReadingExpansion({kind,selection,localRead,personalRead,allowLocal=true,label='Ampliar lectura'}){
  const [expanded,setExpanded]=useState(false);
  const [personal,setPersonal]=useState(false);
  const [selected,setSelected]=useState(false);
  const [token,setToken]=useState('');
  const [revision,setRevision]=useState(0);
  const [busy,setBusy]=useState(false);
  const busyRef=useRef(false);
  const [reading,setReading]=useState(null);
  const [notice,setNotice]=useState('');
  let valid=true;
  try{buildPublicReading(kind,selection)}catch{valid=false}
  const run=async(mode)=>{
    if(busyRef.current||!valid||mode==='public'&&(!selected||!token))return;
    busyRef.current=true;setBusy(true);setNotice('');setReading(null);
    const oneUseToken=token;
    setToken('');setSelected(false);
    try{
      if(mode==='public')setReading({text:await requestPublicReading(kind,selection,oneUseToken,true),source:'Lectura ampliada con IA gratuita'});
      else {
        const d=await (mode==='personal'?personalRead():localRead());
        setReading({text:d.response,source:mode==='personal'?'DeepSeek personal':'Reflexión del repertorio local'});
      }
    }catch(error){
      if(mode==='public'){
        setNotice(error?.message||'IA gratuita no disponible. Puedes consultar el repertorio local.');
        if(localRead){
          try{const d=await localRead();setReading({text:d.response,source:'Reflexión del repertorio local (sin IA)'})}catch{/* local content remains visible */}
        }
      } else setNotice(mode==='personal'?personalAiError:'No se pudo abrir la lectura local.');
    }finally{
      setRevision(v=>v+1);setBusy(false);busyRef.current=false;
    }
  };
  if(!valid)return null;
  return <Box sx={{width:'100%',mt:2,textAlign:'center'}}>
    {!expanded?<Button variant="outlined" size="small" startIcon={<AutoAwesomeIcon/>} onClick={()=>setExpanded(true)} sx={{color:'#00c8ff',borderColor:'rgba(0,200,255,.4)',borderRadius:'24px',fontFamily:'Cinzel'}}>{label}</Button>:
      <Box sx={{p:2,border:'1px solid rgba(0,200,255,.25)',borderRadius:3,bgcolor:'rgba(0,200,255,.04)'}}>
        {personalRead&&<PersonalAiChoice selected={personal} disabled={busy} onChange={v=>{setPersonal(v);setSelected(false);setToken('');setRevision(n=>n+1)}}/>}
        {!personal&&<PublicAiChoice key={revision} open disabled={busy} selected={selected} onSelect={setSelected} onToken={setToken} reset={0}/>}
        <Typography variant="caption" sx={{display:'block',mb:1,color:'rgba(255,255,255,.7)'}}>Solo se envían los símbolos de la consulta seleccionada; no fechas, datos personales ni historial.{kind==='observatory'?' La IA no verifica biografías ni noticias en esta consulta.':''}</Typography>
        <Box sx={{display:'flex',justifyContent:'center',flexWrap:'wrap',gap:1}}>
          {allowLocal&&localRead&&!personal&&<Button size="small" disabled={busy} onClick={()=>run('local')}>Leer repertorio local</Button>}
          {personal?<Button variant="outlined" disabled={busy} onClick={()=>run('personal')}>Consultar DeepSeek personal</Button>:<Button variant="outlined" disabled={busy||!selected||!token} onClick={()=>run('public')}>Consultar IA gratuita</Button>}
          <Button size="small" disabled={busy} onClick={()=>{setExpanded(false);setPersonal(false);setSelected(false);setToken('');setReading(null);setNotice('');setRevision(n=>n+1)}}>Cerrar</Button>
        </Box>
        {busy&&<CircularProgress size={24} sx={{mt:2,color:'#00c8ff'}}/>}
        {notice&&<Typography role="status" variant="body2" sx={{mt:2,color:'#ffd180'}}>{notice}</Typography>}
        {reading&&<Box aria-live="polite" sx={{textAlign:'left',mt:2}}>
          <Typography variant="caption" sx={{color:'#00c8ff'}}>{reading.source}</Typography>
          <Typography variant="body2" sx={{whiteSpace:'pre-line',color:'white',fontFamily:'Lora',lineHeight:1.8}}>{reading.text}</Typography>
        </Box>}
      </Box>}
  </Box>;
}
