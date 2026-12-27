import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { hasPersonalAiSession, PERSONAL_SETUP } from '../services/personalAi';

export default function PersonalAiChoice({ selected, onChange, disabled = false, compact = false }) {
    if (!hasPersonalAiSession() && !selected) return null;
    return (
        <Box sx={{ textAlign: 'center', my: compact ? 0.5 : 2, px: compact ? 1 : 0 }}>
            <Box role="group" aria-label="Proveedor de IA" sx={{ display: 'flex', justifyContent: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Button size="small" variant={!selected ? 'outlined' : 'text'} aria-pressed={!selected} disabled={disabled}
                    onClick={() => onChange(false)} sx={{ color: '#b7c8d8', textTransform: 'none', minHeight: 34 }}>IA habitual</Button>
                <Button size="small" variant={selected ? 'outlined' : 'text'} aria-pressed={selected} disabled={disabled}
                    onClick={() => onChange(true)} sx={{ color: '#00c8ff', textTransform: 'none', minHeight: 34 }}>DeepSeek personal</Button>
            </Box>
            {selected && (
                <Typography variant="caption" sx={{ color: '#c0d0e0', display: 'block', lineHeight: 1.35 }}>
                    La consulta seleccionada se enviará a dl.new con tu cuota personal.{' '}
                    <a href={PERSONAL_SETUP} target="_blank" rel="noopener noreferrer" style={{ color: '#00c8ff' }}>Gestionar acceso</a>
                </Typography>
            )}
        </Box>
    );
}
