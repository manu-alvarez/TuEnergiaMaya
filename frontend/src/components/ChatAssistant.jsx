import React, { useState, useEffect, useRef } from 'react';
import {
    Box,
    IconButton,
    Fade,
    Tooltip,
    Typography,
    TextField,
    Paper,
    CircularProgress,
    InputAdornment
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import ChatIcon from '@mui/icons-material/Chat';
import api from '../services/api';
import PersonalAiChoice from './PersonalAiChoice';
import PublicAiChoice from './PublicAiChoice';
import {sendPublicReflectionResponse,sharedReady} from '../services/publicAi.js';
import { personalAiError } from '../services/personalAi';

const ChatAssistant = ({ kinData }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [usePersonal, setUsePersonal] = useState(false);
    const [usePublic,setUsePublic]=useState(false);
    const [publicToken,setPublicToken]=useState('');
    const [resetPublic,setResetPublic]=useState(0);
    const [sharedConsent,setSharedConsent]=useState(false);const [publicStatus,setPublicStatus]=useState(null);
    const welcome = [{ id: 1, text: "¡Hola! Soy el Guardián de Tu Energía Maya. Pregúntame lo que necesites sobre sabiduría maya.", sender: 'assistant' }];
    // Keep distinct conversation histories. Switching providers never transfers past messages.
    const [publicMessages, setPublicMessages] = useState(welcome);
    const [personalMessages, setPersonalMessages] = useState(welcome);
    const messages = usePersonal ? personalMessages : publicMessages;
    const setMessages = usePersonal ? setPersonalMessages : setPublicMessages;
    const [inputText, setInputText] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async () => {
        if (!inputText.trim() || isLoading || (usePublic&&!usePersonal&&!publicToken)) return;

        const userMsg = {
            id: Date.now(),
            text: inputText,
            sender: 'user'
        };
        setMessages(prev => [...prev, userMsg]);
        const queryText = inputText; const permitShared=sharedConsent&&sharedReady(publicStatus); setSharedConsent(false);
        setInputText("");
        setIsLoading(true);

        try {
            // Filter history: exclude welcome message (id=1) and map to backend expected format
            // Backend expects: { role: 'user'|'model', content: 'text' }
            // Frontend has: { sender: 'user'|'assistant', text: 'text' }
            const cleanHistory = messages
                .filter(m => m.id !== 1)
                .map(m => ({
                    role: m.sender, // 'user' or 'assistant' (backend handles mapping to 'model')
                    content: m.text
                }));

            // Prepare context from kinData
            let context = null;
            if (kinData && kinData.kin) {
                // Pass RAW OBJECT, let api.js handle serialization
                context = {
                    kinNumber: kinData.kin_number,
                    seal: kinData.kin.seal_name,
                    tone: kinData.kin.tone_name,
                    color: kinData.kin.color,
                    date: kinData.date,
                    affirmation: kinData.kin.affirmation
                };
            }

            const response = usePublic&&!usePersonal
                ? await sendPublicReflectionResponse(queryText,publicToken,true,fetch,{status:publicStatus,sharedConsent:permitShared}).then(r=>({response:r.text+(r.model?'\n\nModelo: '+r.model:'')}))
                : await api.askAssistant(queryText, cleanHistory, context, usePersonal);
            const data = response;

            if (data.error) throw new Error(data.error);

            const assistantMsg = {
                id: Date.now() + 1,
                text: data.response || data.answer || 'Sin respuesta',
                sender: 'assistant'
            };
            setMessages(prev => [...prev, assistantMsg]);

        } catch (error) {
            if (!usePersonal) console.error("Assistant Error:", error);
            setMessages(prev => [...prev, {
                id: Date.now() + 2,
                text: usePersonal ? personalAiError : (usePublic ? (error?.message || "IA pública no disponible.") : "El repertorio local no ofrece respuesta para esta consulta."),
                sender: 'assistant'
            }]);
        } finally {
            if(usePublic&&!usePersonal){setPublicToken('');setResetPublic(v=>v+1);}
            setIsLoading(false);
        }
    };

    return (
        <Box sx={{ position: 'fixed', bottom: 20, right: 20, zIndex: 1000 }}>
            <Fade in={isOpen}>
                <Paper
                    elevation={10}
                    sx={{
                        position: 'absolute',
                        bottom: 80,
                        right: 0,
                        width: { xs: 'calc(100vw - 40px)', sm: 350 },
                        height: 'min(640px, calc(100dvh - 110px))',
                        bgcolor: 'rgba(15, 15, 30, 0.95)',
                        border: '1px solid rgba(0, 200, 255, 0.3)',
                        borderRadius: 4,
                        boxShadow: '0 0 50px rgba(0, 200, 255, 0.2)',
                        backdropFilter: 'blur(10px)',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden'
                    }}
                >
                    {/* Header */}
                    <Box sx={{ p: 2, display: 'flex', justifyContent: 'center', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', bgcolor: 'rgba(0, 200, 255, 0.05)', position: 'relative' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <ChatIcon sx={{ color: '#00c8ff' }} />
                            <Typography variant="subtitle2" sx={{ fontFamily: 'Cinzel', color: '#00c8ff', fontWeight: 'bold', letterSpacing: 2 }}>
                                ASISTENTE MAYA
                            </Typography>
                        </Box>
                        <IconButton size="small" onClick={() => {setIsOpen(false);setSharedConsent(false)}} sx={{ color: 'white', position: 'absolute', right: 8 }}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Box>

                    <PersonalAiChoice compact selected={usePersonal} disabled={isLoading} onChange={(value) => {
                        if (value !== usePersonal) setInputText("");
                        if(value){setUsePublic(false);setSharedConsent(false);}
                        setUsePersonal(value);
                    }} />

                    {!usePersonal&&<PublicAiChoice open={isOpen} disabled={isLoading} selected={usePublic} onSelect={v=>{setUsePublic(v);setSharedConsent(false)}} onToken={setPublicToken} reset={resetPublic} allowShared={true} sharedConsent={sharedConsent} onSharedConsent={setSharedConsent} onStatus={setPublicStatus}/>}
                    {/* Messages Body */}
                    <Box sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {messages.map((msg) => (
                            <Box
                                key={msg.id}
                                sx={{
                                    alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                                    maxWidth: '85%'
                                }}
                            >
                                <Paper
                                    sx={{
                                        p: 1.5,
                                        bgcolor: msg.sender === 'user' ? 'rgba(0, 200, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                                        color: 'white',
                                        borderRadius: msg.sender === 'user' ? '20px 20px 0 20px' : '20px 20px 20px 0',
                                        border: msg.sender === 'user' ? '1px solid rgba(0, 200, 255, 0.3)' : '1px solid rgba(255,255,255,0.1)'
                                    }}
                                >
                                    <Typography variant="body2" sx={{ fontFamily: 'Lora', lineHeight: 1.6 }}>
                                        {msg.text}
                                    </Typography>
                                </Paper>
                            </Box>
                        ))}
                        {isLoading && (
                            <Box sx={{ alignSelf: 'flex-start', ml: 1 }}>
                                <CircularProgress size={20} sx={{ color: '#00c8ff' }} />
                            </Box>
                        )}
                        <div ref={messagesEndRef} />
                    </Box>

                    {/* Input Area */}
                    <Box sx={{ p: 2, borderTop: '1px solid rgba(255,255,255,0.1)', bgcolor: 'rgba(0,0,0,0.2)' }}>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Escribe tu mensaje..."
                            value={inputText}
                            onChange={(e) => {setInputText(e.target.value);setSharedConsent(false)}}
                            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                            disabled={isLoading}
                            variant="outlined"
                            sx={{
                                '& .MuiOutlinedInput-root': {
                                    color: 'white',
                                    fontFamily: 'Lora',
                                    bgcolor: 'rgba(255,255,255,0.05)',
                                    borderRadius: 3,
                                    '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                                    '&:hover fieldset': { borderColor: 'rgba(0, 200, 255, 0.5)' },
                                    '&.Mui-focused fieldset': { borderColor: '#00c8ff' },
                                }
                            }}
                            InputProps={{
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton onClick={() => handleSend()} sx={{ color: '#00c8ff' }} disabled={!inputText.trim() || isLoading || (usePublic&&!usePersonal&&!publicToken)}>
                                            <SendIcon />
                                        </IconButton>
                                    </InputAdornment>
                                )
                            }}
                        />
                    </Box>
                </Paper>
            </Fade>

            {/* Float Trigger */}
            <Tooltip title="Tu Asistente Maya" placement="left">
                <Box
                    onClick={() => setIsOpen(!isOpen)}
                    sx={{
                        width: 60,
                        height: 60,
                        borderRadius: '50%',
                        bgcolor: '#00c8ff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 0 20px rgba(0, 200, 255, 0.6)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                            transform: 'scale(1.1)',
                            bgcolor: '#33d3ff'
                        },
                        animation: isOpen ? 'none' : 'Chat-pulse 2s infinite'
                    }}
                >
                    {isOpen ? <CloseIcon sx={{ color: 'black' }} /> : <ChatIcon sx={{ color: 'black' }} />}
                </Box>
            </Tooltip>

            <style>
                {`
                @keyframes Chat-pulse {
                    0% { box-shadow: 0 0 10px rgba(0, 200, 255, 0.4); }
                    50% { box-shadow: 0 0 30px rgba(0, 200, 255, 0.8); }
                    100% { box-shadow: 0 0 10px rgba(0, 200, 255, 0.4); }
                }
                `}
            </style>
        </Box>
    );
};

export default ChatAssistant;
