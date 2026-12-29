import axios from 'axios';
import { personalChat } from './personalAi.js';
import { localReflection } from './publicAi.js';

// The optional account backend must be configured explicitly outside development.
const apiBase=import.meta.env.VITE_API_URL || (import.meta.env.DEV?'http://localhost:8001/api':null);

const apiInstance = axios.create({
    baseURL: apiBase || undefined,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
    withCredentials: true,
});

// Add interceptor to include token if present
apiInstance.interceptors.request.use((config) => {
    if(!apiBase)throw new Error('Backend de cuentas no configurado.');
    const token = localStorage.getItem('auth_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const api = {
    // Kines
    getKines: async () => {
        const response = await apiInstance.get('/kines');
        return response.data;
    },
    getKin: async (number) => {
        const response = await apiInstance.get(`/kines/${number}`);
        return response.data;
    },
    getDailyKin: async () => {
        const response = await apiInstance.get('/kines/today',{params:{timezone:Intl.DateTimeFormat().resolvedOptions().timeZone}});
        return response.data;
    },

    getKinByDate: async (date) => {
        const response = await apiInstance.get(`/kines/date/${date}`);
        return response.data;
    },

    // Auth
    login: async (credentials) => {
        // Sanctum CSRF cookie for SPA - Call root instead of /api
        if(!apiBase)throw new Error('Backend de cuentas no configurado.');
        const rootUrl = apiBase.replace(/\/api\/?$/, '');
        await axios.get(`${rootUrl}/sanctum/csrf-cookie`, { withCredentials: true });
        const response = await apiInstance.post('/login', credentials);
        return response.data;
    },
    register: async (data) => {
        if(!apiBase)throw new Error('Backend de cuentas no configurado.');
        const rootUrl = apiBase.replace(/\/api\/?$/, '');
        await axios.get(`${rootUrl}/sanctum/csrf-cookie`, { withCredentials: true });
        const response = await apiInstance.post('/register', data);
        return response.data;
    },
    logout: async () => {
        const response = await apiInstance.post('/logout');
        return response.data;
    },
    getUser: async () => {
        const response = await apiInstance.get('/user');
        return response.data;
    },

    // AI Assistant (Gemini Principal con Fallback a Groq)
    askAssistant: async (text, history = [], context = null, usePersonal = false) => {
        
        let systemPrompt = "Eres el Guardián de Tu Energía Maya, un experto en el Tzolkin, el Sincronario Maya y la Ley del Tiempo. Responde de forma breve, con un tono místico, pero accesible, directo, empático y práctico. Ayuda al usuario a entender su energía y cómo aplicarla en su día a día. Usa un lenguaje que cualquiera pueda entender.";
        
        if (context) {
            systemPrompt += `\n\nEl usuario está viendo la siguiente información en este momento:\nKin: ${context.kinNumber} (${context.seal} ${context.tone} ${context.color})\nAfirmación del Kin: "${context.affirmation}"\nFecha mostrada: ${context.date}\nPuedes usar esta información si el usuario hace preguntas generales sobre "el día de hoy" o "mi energía".`;
        }

        if (usePersonal) return personalChat([
            { role: 'system', content: systemPrompt },
            ...history.map(msg => ({ role: msg.role === 'assistant' ? 'assistant' : 'user', content: msg.content })),
            { role: 'user', content: text }
        ], 0.7, 3000);

        return {response: localReflection(text,context)};

    },

    // AI Oracle Reading
    getOracleReading: async (kinData, usePersonal = false) => {
        const { guide, analog, antipode, occult } = kinData.oracle;
        
        const systemPrompt = `Eres el Guardián de Tu Energía Maya. El usuario te pide una lectura profunda de su Oráculo de la Quinta Fuerza.
Usa un tono místico, poético pero accesible y directo.
Energía Central (Destino): ${kinData.seal_name} ${kinData.tone_name}
Guía (Su norte): ${guide.name}
Análogo (Su apoyo): ${analog.name}
Antípoda (Su desafío y motor): ${antipode.name}
Oculto (Su poder mágico e inconsciente): ${occult.name}

Genera una lectura unificada de máximo 3-4 párrafos explicando cómo interactúan estas energías para el usuario hoy. No hagas listas, hazlo en formato de lectura fluida.`;

        if (usePersonal) return personalChat([
            { role: 'system', content: systemPrompt },
            { role: 'user', content: 'Por favor, léeme el oráculo.' }
        ], 0.8, 3000);

        return {response:`Lectura simbólica local. El destino ${kinData.seal_name} ${kinData.tone_name} es el punto de reflexión. El guía ${guide.name} sugiere una orientación; el análogo ${analog.name} ofrece un apoyo posible. El antípoda ${antipode.name} invita a observar el contraste y el oculto ${occult.name} aquello menos evidente. ¿Qué relación te resuena hoy? Esta lectura se basa en los símbolos, no predice acontecimientos.`};
    },

    // 1. Audio TTS (Nativo del Navegador, gestionado en el componente)
    
    // 2. Observatorio Sincrónico (Tavily + Gemini/Groq)
    getObservatorio: async (kinData, usePersonal = false) => {
        try {
            const systemPrompt = `Eres el Observador Galáctico. Vas a recibir la información del Kin maya del día (la energía actual).
Kin de hoy: ${kinData.seal_name} ${kinData.tone_name}.

Tu tarea: Identifica a 2 o 3 personajes históricos, famosos o actuales relevantes que hayan nacido bajo este mismo Kin, o cuya vida, obra y legado representen fuertemente esta energía.
Explica en 2 o 3 párrafos fluidos y místicos por qué la vida o los logros de estos personajes son un claro ejemplo de la manifestación de este Kin. Si no encuentras personajes exactos de este Kin, elige aquellos que encarnen la energía de su Sello Solar (${kinData.seal_name}). No uses listas con viñetas, redacta la respuesta como un relato fluido y cautivador.`;

            if (usePersonal) return { ...await personalChat([
                { role: 'system', content: systemPrompt + '\nDistingue coincidencias históricas verificadas de analogías simbólicas. No inventes fechas ni nombres; reconoce si no puedes verificarlos.' },
                { role: 'user', content: 'Revélame las sincronías históricas de este Kin.' }
            ], 0.7, 3000), news: null };

            return {response:`Consulta local · ${kinData.seal_name} ${kinData.tone_name}. La sección invita a explorar cómo las cualidades del sello pueden servir de analogía con historias de vida. No disponemos de registros biográficos contrastados para confirmar coincidencias natales; no inventamos nombres ni fechas. Puedes consultar el repertorio del sello y contrastar una fecha concreta en Kin Natal.`,news:null};
        } catch (error) {
            if (usePersonal) throw error;
            console.error("Error en Observatorio", error);
            throw new Error("No pudimos conectar con el Observatorio en este momento.");
        }
    },

    // 3. Astrología Sincromágica (Gemini/Groq)
    getAstrologyFusion: async (kinData, zodiacSign, usePersonal = false) => {
        try {
            const systemPrompt = `Eres un sabio que domina tanto la Astrología Occidental como el Sincronario Maya.
El usuario tiene el Signo Zodiacal: ${zodiacSign}.
Y su Kin Maya es: ${kinData.seal_name} ${kinData.tone_name}.

Explica en 2 o 3 párrafos poéticos, profundos y accesibles cómo se fusionan la energía de su signo zodiacal y su kin maya, cuáles son sus mayores dones combinados y qué reto principal enfrentan.`;

            if (usePersonal) return personalChat([
                { role: 'system', content: systemPrompt },
                { role: 'user', content: 'Revela la fusión de mis estrellas.' }
            ], 0.7, 3000);

            return {response:`Reflexión simbólica local. El signo ${zodiacSign} y ${kinData.seal_name} ${kinData.tone_name} pertenecen a tradiciones diferentes. ${kinData.seal_desc||''} Observa cómo dialoga esta imagen con lo que conoces de tu signo, sin deducir rasgos, destino ni hechos personales. ¿Qué cualidad deseas cultivar y qué hábito querrías revisar?`};
        } catch (error) {
            if (usePersonal) throw error;
            console.error("Error en Astrología", error);
            throw new Error("No pudimos alinear los astros en este momento.");
        }
    },

    // 4. Lectura con Alma de Arquetipos Galácticos
    getArchetypeReading: async (archetype, userKin, usePersonal = false) => {
        try {
            const systemPrompt = `Eres el guardián de la memoria cósmica.
El usuario (con Kin ${userKin}) quiere conectar con el Arquetipo Galáctico: ${archetype.archetype} (${archetype.hunabKuName || archetype.sealName || "Hunab Ku 21"}).
Poema base del arquetipo: "${archetype.poem}"

Explica en 2 o 3 párrafos con alma, magia y palabras sencillas el sentido y propósito de este arquetipo en su vida.`;

            if (usePersonal) return personalChat([
                { role: 'system', content: systemPrompt },
                { role: 'user', content: 'Revélame el propósito de mi arquetipo.' }
            ], 0.7, 3000);

            return {response:`Reflexión simbólica local. ${archetype.archetype} (${archetype.hunabKuName || archetype.sealName || "Hunab Ku 21"}) puede leerse como una imagen de cualidades y valores. Observa qué partes del poema te resuenan y cómo puedes llevar una de ellas a una acción cotidiana, sin tomar la imagen como una obligación ni como un diagnóstico.`};
        } catch (error) {
            if (usePersonal) throw error;
            console.error("Error en Arquetipos", error);
            throw new Error("No pudimos conectar con la memoria cósmica.");
        }
    }
};

export default api;
