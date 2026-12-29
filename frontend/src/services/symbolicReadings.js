import { getKinConfig } from '../utils/tzolkin.js';
import { sendPublicReflection } from './publicAi.js';

const SIGNS=new Set(['Aries','Tauro','Géminis','Cáncer','Leo','Virgo','Libra','Escorpio','Sagitario','Capricornio','Acuario','Piscis']);
const ARCHETYPES=['La Fuerza Primigenia','La Suma Sacerdotisa','El Soñador','El Inocente','Iniciado Serpiente','El Hierofante','El Avatar','El Artista','La Sanadora','El Compasivo','El Ilusionista','El Sabio','El Profeta','El Mago','El Vidente','El Descubridor','El Navegante','Yogui/Yoguini','El Cambiador de Mundos','El Iluminado','Hunab Ku 21'];
const BASIS='Escribe una lectura simbólica original y fluida del sistema moderno Dreamspell/Hunab Ku 21, no una profecía ni un diagnóstico. No atribuyas estas prácticas a tradiciones mayas históricas.';
const label=kin=>`Kin ${kin.number}: ${kin.seal_name} ${kin.tone_name} ${kin.color}`;
const seal=entry=>`${entry.name} (${entry.power})`;

// Only selected symbolic values leave the device: recompute from the verified
// calendar contract; never serialize a user's date, history or arbitrary data.
export function buildPublicReading(kind,{kinNumber,zodiacSign,archetypeNumber}={}){
  const kin=getKinConfig(kinNumber);
  if(kind==='archetype'){
    if(!Number.isInteger(archetypeNumber)||archetypeNumber<1||archetypeNumber>21)throw Error('Selecciona un arquetipo válido.');
    return `${BASIS} Arquetipo ${archetypeNumber}: ${ARCHETYPES[archetypeNumber-1]}.${kin?' '+label(kin)+'.':''} Explica el significado, sus cualidades y una forma práctica de reflexionar sobre ellas. No reproduzcas poemas; ofrece una interpretación propia.`;
  }
  if(!kin)throw Error('Selecciona un Kin válido.');
  if(kind==='oracle'){
    const {guide,analog,antipode,occult}=kin.oracle;
    return `${BASIS} Quinta Fuerza. Destino ${label(kin)}. Guía: ${seal(guide)}; Análogo: ${seal(analog)}; Antípoda: ${seal(antipode)}; Oculto: ${seal(occult)}, tono complementario ${14-((kin.number-1)%13+1)}. Integra los cinco símbolos en tres párrafos claros, una reflexión y una pregunta voluntaria. No recalcules los datos suministrados.`;
  }
  if(kind==='observatory')return `${BASIS} Observatorio sincrónico, ${label(kin)}. Explora analogías culturales o históricas del poder del sello (${kin.seal_desc}). No tienes acceso a fuentes verificadas en esta consulta: no afirmes coincidencias de nacimiento, nombres, fechas, noticias ni citas no verificadas. Explica dos ejemplos temáticos como analogía, no como hechos biográficos, y cómo contrastar coincidencias de Kin posteriormente.`;
  if(kind==='astrology'){
    if(!SIGNS.has(zodiacSign))throw Error('Selecciona un signo válido.');
    return `${BASIS} Fusión simbólica entre ${label(kin)} y el signo occidental seleccionado: ${zodiacSign}. Distingue las tradiciones; presenta resonancias y contrastes, una cualidad a cultivar y una pregunta abierta. No deduzcas rasgos reales ni destino.`;
  }
  throw Error('Lectura desconocida.');
}
export async function requestPublicReading(kind,selection,token,consent,fetcher=fetch){
  return sendPublicReflection(buildPublicReading(kind,selection),token,consent,fetcher);
}
