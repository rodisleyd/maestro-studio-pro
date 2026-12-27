import React, { useState, useEffect, useRef, useMemo } from 'react';
import tagsData from './tags.json';
import GuitarRigModal from './components/GuitarRigModal';
import AcousticGuitarModal from './components/AcousticGuitarModal';
import KeyboardStudioModal from './components/KeyboardStudioModal';
import { getDefaultInstrumentForOrchestratorName } from './keyboardStudioData';

import { 
  Music, Wand2, Settings2, Play, Copy, CheckCheck, AlertCircle, 
  Layers, Mic2, ArrowRight, Search, Upload, 
  FileAudio, Activity, X, Save, Trash2, History, RotateCcw,
  ChevronDown, ChevronUp, Star, Edit3, Sparkles, Copy as CopyIcon, 
  Split, Award, Check, Plus, Sliders
} from 'lucide-react';

/**
 * MAESTRO STUDIO PRO - VERSÃO DEFINITIVA VERCEL
 * Corrigido para ser funcional, com IA e armazenamento local.
 */

// Função para aceder à API Key de forma segura
const getEnvVariable = (key) => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      return import.meta.env[key] || "";
    }
  } catch (e) {}
  return "";
};

const apiKey = getEnvVariable('VITE_GEMINI_API_KEY');
const apiModel = getEnvVariable('VITE_GEMINI_MODEL') || 'gemini-2.5-flash';

const GENRES_BY_CATEGORY = {
  "Brasil": [
    "Arrocha", "Axé", "Baião", "Bossa Nova", "Brega", "Carimbó", "Chorinho", "Cordel", 
    "Forró", "Forró Eletrônico", "Forró Universitário", "Frevo", "Funk Carioca", "Guarania", 
    "Lambada", "Maracatu", "Marchinha", "MPB", "Pagode", "Pagode Baiano", "Piseiro", 
    "Repente", "Samba", "Samba-enredo", "Seresta", "Sertanejo Raiz", "Sertanejo Universitário", "Xote"
  ],
  "Rock & Metal": [
    "Alternative Rock", "Black Metal", "Death Metal", "Doom Metal", "Emo", "Garage Rock", 
    "Gothic Rock", "Grindcore", "Grunge", "Hard Rock", "Heavy Metal", "Indie Rock", 
    "Math Rock", "Metal", "New Wave", "Nu Metal", "Pop Punk", "Pop Rock", "Post-Punk", 
    "Post-Rock", "Power Metal", "Progressive Rock", "Psychedelic Rock", "Punk Rock", 
    "Rockabilly", "Shoegaze", "Surf Music", "Thrash Metal"
  ],
  "Eletrônico": [
    "Ambient", "Breakbeat", "Chillwave", "Dancehall", "Deep House", "Disco", "Downtempo", 
    "Drum & Bass", "Dubstep", "EDM", "Electro", "Electro House", "Electronic", "Future Bass", 
    "Gabber", "Hardcore", "Hardstyle", "House", "IDM", "Industrial Techno", "Jungle", 
    "Lo-Fi", "Phonk", "Progressive House", "Synthpop", "Synthwave", "Techno", "Trance", "UK Garage", "Vaporwave"
  ],
  "Hip-Hop & Urbano": [
    "Boom Bap", "Contemporary R&B", "Drill", "East Coast Hip-Hop", "Hip-Hop", "Neo Soul", 
    "New Jack Swing", "Old School Hip-Hop", "R&B", "Rap", "Trap", "West Coast Hip-Hop"
  ],
  "Latinos & Globais": [
    "A Cappella", "Afrobeat", "Amapiano", "Bachata", "Bluegrass", "Blues", 
    "C-Pop", "Classical", "Country", "Cumbia", "Fado", "Flamenco", "Folk", "Gospel", 
    "Instrumental", "J-Pop", "K-Pop", "Klezmer", "Latin Pop", "Merengue", "Morna", 
    "Reggae", "Reggaeton", "Salsa", "Ska", "Soul", "Tango", "Valsa"
  ],
  "Pop & Contemporâneo": [
    "Art Pop", "Balada Pop", "Bedroom Pop", "Dance Pop", "Dream Pop", "Electropop", 
    "Funk", "Funk Pop", "Hyperpop", "Indie", "Indie Folk", "Indie Pop", "Pop", "Soundtrack", "Teen Pop"
  ]
};

const ALL_GENRES = Object.values(GENRES_BY_CATEGORY).flat().sort((a, b) => a.localeCompare(b));

// CONSTANTES PARA O SISTEMA AVANÇADO DE EXCLUSÃO DO SUNO (SUNO EXCLUDE ENGINE)
export const SUNO_EXCLUSION_CHIPS = [
  {
    id: 'no_drums',
    label: 'Sem Bateria / Percussão',
    icon: '🥁',
    positiveTags: 'drumless, percussion-free, stripped-down acoustic, non-percussive flow, pure acoustic',
    excludeTokens: 'drums, percussion, drum kit, beat, snare, kick, hi-hat, cymbals, electronic drums, trap beat, breaks',
    desc: 'Usa "drumless" no estilo e bloqueia caixas, bumbos e pratos no Exclude Styles.'
  },
  {
    id: 'no_electronic',
    label: 'Sem Eletrônicos / Synths',
    icon: '⚡',
    positiveTags: '100% organic, purely acoustic instruments, authentic natural tones',
    excludeTokens: 'electronic, synthesizer, synth, synths, edm, synthwave, techno, dance beat, digital pads, vocoder',
    desc: 'Remove sintetizadores, timbres artificiais e batidas eletrônicas.'
  },
  {
    id: 'no_bass',
    label: 'Sem Baixo / Sub-Bass',
    icon: '🎸',
    positiveTags: 'bassless, high-register, intimate lightweight arrangement',
    excludeTokens: 'bass, bass guitar, bassline, 808, sub-bass, heavy low-end, bass drop',
    desc: 'Remove linhas graves pesadas para foco puro em violão, piano e voz.'
  },
  {
    id: 'no_distortion',
    label: 'Sem Distorção / Rock Pesado',
    icon: '🔥',
    positiveTags: 'clean tone, warm pristine acoustic, unamplified, gentle strumming',
    excludeTokens: 'distortion, electric guitar, heavy metal, overdrive, high-gain, fuzzy, screaming guitar, power chords',
    desc: 'Remove guitarras elétricas pesadas, overdrive e timbres estridentes.'
  },
  {
    id: 'no_vocals',
    label: '100% Instrumental',
    icon: '🗣️',
    positiveTags: 'instrumental only, pure instrumental performance, wordless',
    excludeTokens: 'vocals, vocal, singing, male vocal, female vocal, choir, backing vocals, singer, voice, spoken, narration',
    desc: 'Garante faixa estritamente instrumental sem vozes nem sussurros.'
  },
  {
    id: 'no_autotune',
    label: 'Sem Autotune / Efeito Robô',
    icon: '🤖',
    positiveTags: 'raw organic vocal, natural human delivery, unpolished emotional voice',
    excludeTokens: 'autotune, auto-tune, vocoder, pitch-corrected, robotic vocals, synthetic voice, vocal processing',
    desc: 'Voz 100% humana, crua e natural sem afinação digital aparente.'
  },
  {
    id: 'no_orchestra',
    label: 'Sem Orquestra / Épico',
    icon: '🎻',
    positiveTags: 'intimate small combo, minimalist arrangement, solo or duo focus',
    excludeTokens: 'orchestra, orchestral strings, symphonic, cinematic swells, brass section, timpani, epic strings',
    desc: 'Evita violinos sinfônicos e arranjos orquestrais grandiosos.'
  }
];


// Constantes de Configuração Profissional (Inspirado no Magic Prompt)

// CONSTANTES PARA O ARQUITETO DE INTRODUÇÃO (SUNO RIGID INTRO)
const INTRO_STYLES = [
  { id: 'solo_instrumental', label: 'Solo Instrumental', desc: 'Apenas 1 instrumento abrindo', icon: '🎸' },
  { id: 'buildup', label: 'Build-Up Crescente', desc: 'Começa calmo e cresce intensidade', icon: '⚡' },
  { id: 'direct_drop', label: 'Direto ao Drop', desc: 'Sem intro, soco direto no verso/refrão', icon: '💥' },
  { id: 'acapella', label: 'Acapella Solo', desc: 'Voz limpa antes dos instrumentos', icon: '🎙️' },
  { id: 'spoken', label: 'Intro Falada (Spoken)', desc: 'Frase falada ou locução inicial', icon: '🗣️' },
  { id: 'sfx_soundscape', label: 'SFX / Atmosférico', desc: 'Chuva, vinil lofi, ambiência', icon: '🌧️' },
  { id: 'fadein', label: 'Fade-In Suave', desc: 'Volume subindo gradualmente', icon: '⏳' }
];

const INTRO_LEAD_INSTRUMENTS = [
  'Piano Acústico', 'Violão Dedilhado (Fingerpicking)', 'Guitarra Solo', 
  'Synth Pad Atmosférico', '808 Sub Bass', 'Bateria / Percussão Solo', 
  'Cordas / Violinos', 'Saxofone', 'Baixo Slap / Groove'
];

const INTRO_DURATIONS = [
  { id: 'short', label: 'Curta (~4s)', desc: '2 compassos rápidos' },
  { id: 'medium', label: 'Padrão (~8s)', desc: '4 compassos clássicos' },
  { id: 'long', label: 'Longa (~16s)', desc: '8 compassos progressivos' }
];

const VOCAL_ARCHETYPES = [
  { id: 'Male Vocal', label: 'Male Vocal', desc: 'Vocal Masculino (Cantado)' },
  { id: 'Female Vocal', label: 'Female Vocal', desc: 'Vocal Feminino (Cantado)' },
  { id: 'Child Vocal', label: 'Child Vocal', desc: 'Vocal Juvenil/Infantil (Cantado)' },
  { id: 'Modern Pop', label: 'Modern Pop', desc: 'Limpo e produzido' },
  { id: 'Rock Grit', label: 'Rock Grit', desc: 'Energia e drive' },
  { id: 'Intimate Folk', label: 'Intimate Folk', desc: 'Suave e acústico' },
  { id: 'Deep Soul', label: 'Deep Soul', desc: 'Grave e emotivo' },
  { id: 'Dreamy Pop', label: 'Dreamy Pop', desc: 'Etéreo e com ar' },
  { id: 'Soulful R&B', label: 'Soulful R&B', desc: 'Seda e veludo' },
  { id: 'Spoken Narrator', label: 'Male Narrator', desc: 'Fala/Narração (Homem)' },
  { id: 'Female Narrator', label: 'Female Narrator', desc: 'Fala/Narração (Mulher)' },
  { id: 'Child Narrator', label: 'Child Narrator', desc: 'Fala/Narração (Criança)' },
];

const BPM_RANGES = [
  { id: 'LENTO', label: 'LENTO (60-80)' },
  { id: 'MÉDIO', label: 'MÉDIO (90-110)' },
  { id: 'MODERADO', label: 'MODERADO (110-130)' },
  { id: 'RÁPIDO', label: 'RÁPIDO (130-160)' },
  { id: 'MUITO RÁPIDO', label: 'MUITO RÁPIDO (160+)' }
];

const TIME_SIGNATURES = ['4/4', '3/4', '6/8', '2/4', '5/4', '7/8'];

const VOCAL_TONES = [
  { id: 'grave', label: 'Grave', value: 'deep voice, low-pitched vocals' },
  { id: 'normal', label: 'Normal', value: '' },
  { id: 'agudo', label: 'Agudo', value: 'high-pitched voice, higher tone' }
];

const VOCAL_TEXTURES = [
  { id: 'limpa', label: 'Limpa', value: 'clean crystal clear vocals' },
  { id: 'rustica', label: 'Rústica', value: 'raw unpolished gravelly texture' },
  { id: 'rouca', label: 'Rouca', value: 'raspy hoarse husky vocals' },
  { id: 'expressiva', label: 'Expressiva / Tensa', value: 'expressive tense emotional vocals, strained dramatic intensity' }
];


const MUSICAL_KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const SCALES = ['MAIOR', 'MENOR NATURAL', 'MENOR HARMÔNICA', 'MENOR MELÓDICA', 'PENTATÔNICA', 'BLUES'];

const CHORD_PROGRESSIONS = [
  { id: 'POP', label: 'I-V-VI-IV (POP)' },
  { id: 'ROCK', label: 'I-IV-V (ROCK)' },
  { id: 'JAZZ', label: 'II-V-I (JAZZ)' },
  { id: 'EMOCIONAL', label: 'VI-IV-I-V (EMOCIONAL)' }
];

const GROOVES = ['STRAIGHT', 'SWING', 'SHUFFLE', 'FUNK GROOVE', 'HALF-TIME', 'DOUBLE-TIME'];

const EMOTIONS = ['ALEGRE', 'MELANCÓLICO', 'TENSO', 'ÉPICO', 'NOSTÁLGICO', 'ENERGÉTICO'];

// HARMONIA (MVP TEXTO - SUNO FREE)
const HARMONY_SECTIONS = [
  { id: 'intro', label: 'Intro', enLabel: 'Intro' },
  { id: 'verse', label: 'Verso', enLabel: 'Verse' },
  { id: 'preChorus', label: 'Pré-refrão', enLabel: 'Pre-Chorus' },
  { id: 'chorus', label: 'Refrão', enLabel: 'Chorus' },
  { id: 'bridge', label: 'Ponte', enLabel: 'Bridge' },
  { id: 'outro', label: 'Final', enLabel: 'Outro' }
];

const EMPTY_HARMONY = { intro: '', verse: '', preChorus: '', chorus: '', bridge: '', outro: '' };

const NOTE_TO_PC = {
  C: 0, 'B#': 0,
  'C#': 1, DB: 1,
  D: 2,
  'D#': 3, EB: 3,
  E: 4, FB: 4,
  F: 5, 'E#': 5,
  'F#': 6, GB: 6,
  G: 7,
  'G#': 8, AB: 8,
  A: 9,
  'A#': 10, BB: 10,
  B: 11, CB: 11
};

const SHARP_NOTES_H = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NOTES_H = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

function formatNoteToken(raw) {
  if (!raw) return '';
  const letter = raw[0].toUpperCase();
  const accidental = raw.slice(1) === '#' ? '#' : raw.slice(1).toLowerCase() === 'b' ? 'b' : '';
  return `${letter}${accidental}`;
}

function normalizeChordToken(raw) {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return '';
  const match = cleaned.match(/^([A-Ga-g][#b]?)(maj9|maj7|maj|m7b5|min7|min|m9|m7|m6|m|dim7|dim|aug|sus4|sus2|sus|add11|add9|13|11|9|7|6|5)?(?:\/([A-Ga-g][#b]?))?$/i);
  if (!match) return cleaned;
  const root = formatNoteToken(match[1]);
  const quality = match[2] ? match[2].toLowerCase() : '';
  const bass = match[3] ? `/${formatNoteToken(match[3])}` : '';
  return `${root}${quality}${bass}`;
}

function parseHarmonyChords(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];
  const rough = rawText.trim().split(/[\s\-|,;]+/).filter(Boolean);
  const slashChordRe = /^[A-Ga-g][#b]?(?:maj9|maj7|maj|m7b5|min7|min|m9|m7|m6|m|dim7|dim|aug|sus4|sus2|sus|add11|add9|13|11|9|7|6|5)?\/[A-Ga-g][#b]?$/i;
  const result = [];
  rough.forEach(part => {
    if (!part.includes('/')) {
      const norm = normalizeChordToken(part);
      if (norm) result.push(norm);
    } else if (slashChordRe.test(part)) {
      result.push(normalizeChordToken(part));
    } else {
      part.split('/').filter(Boolean).forEach(sub => {
        const norm = normalizeChordToken(sub);
        if (norm) result.push(norm);
      });
    }
  });
  return result;
}

function formatHarmonyDisplay(rawText) {
  return parseHarmonyChords(rawText).join(' - ');
}

function getDiatonicChordsForKey(rootKey, mode) {
  if (!rootKey) return [];
  const normRoot = formatNoteToken(rootKey);
  const pc = NOTE_TO_PC[normRoot.toUpperCase()];
  if (pc === undefined) return [];
  const useFlats = normRoot.includes('b') || normRoot === 'F';
  const noteNames = useFlats ? FLAT_NOTES_H : SHARP_NOTES_H;
  const isMinor = mode === 'MENOR';
  const intervals = isMinor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const qualities = isMinor ? ['m', 'dim', '', 'm', 'm', '', ''] : ['', 'm', 'm', '', '', 'm', 'dim'];
  return intervals.map((step, i) => `${noteNames[(pc + step) % 12]}${qualities[i]}`);
}

function getOutOfKeyChords(chords, rootKey, mode) {
  if (!rootKey || !Array.isArray(chords) || chords.length === 0) return [];
  const normRoot = formatNoteToken(rootKey);
  const rootPc = NOTE_TO_PC[normRoot.toUpperCase()];
  if (rootPc === undefined) return [];
  const intervals = mode === 'MENOR' ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const scalePcs = new Set(intervals.map(step => (rootPc + step) % 12));
  const out = [];
  chords.forEach(chord => {
    const m = chord.match(/^([A-Ga-g][#b]?)/);
    if (!m) return;
    const cPc = NOTE_TO_PC[formatNoteToken(m[1]).toUpperCase()];
    if (cPc !== undefined && !scalePcs.has(cPc)) {
      if (!out.includes(chord)) out.push(chord);
    }
  });
  return out;
}

/* Map each root to its major scale notes */
const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const flats = { 'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#' };
const sharpToFlatDisplay = { 'C#': 'Db', 'D#': 'Eb', 'F#': 'F#', 'G#': 'Ab', 'A#': 'Bb' };

function getNoteStr(root, offset) {
  let isFlat = root.includes('b') || root === 'F';
  let baseNote = flats[root] || root;
  let idx = (notes.indexOf(baseNote) + offset) % 12;
  let note = notes[idx];
  return (isFlat && sharpToFlatDisplay[note]) ? sharpToFlatDisplay[note] : note;
}

const CHORD_MAP = {};
const ALL_24_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B', 'Cm', 'C#m', 'Dm', 'D#m', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];

ALL_24_KEYS.forEach(key => {
  const isMinor = key.endsWith('m');
  const root = isMinor ? key.slice(0, -1) : key;
  if(isMinor) {
    CHORD_MAP[key] = {
      'i': getNoteStr(root, 0) + 'm',
      'ii°': getNoteStr(root, 2) + 'dim',
      'III': getNoteStr(root, 3),
      'iv': getNoteStr(root, 5) + 'm',
      'v': getNoteStr(root, 7) + 'm',
      'VI': getNoteStr(root, 8),
      'VII': getNoteStr(root, 10),
      'IVmaj': getNoteStr(root, 5),
      'I': getNoteStr(root, 0) + 'm',
      'V': getNoteStr(root, 7) + 'm',
      'vi': getNoteStr(root, 8),
      'IV': getNoteStr(root, 5) + 'm',
      'ii': getNoteStr(root, 2) + 'dim',
      'Imaj7': getNoteStr(root, 0) + 'm7',
      'IVmaj7': getNoteStr(root, 5) + 'm7'
    };
  } else {
    CHORD_MAP[key] = {
      'I': getNoteStr(root, 0),
      'ii': getNoteStr(root, 2) + 'm',
      'iii': getNoteStr(root, 4) + 'm',
      'IV': getNoteStr(root, 5),
      'V': getNoteStr(root, 7),
      'vi': getNoteStr(root, 9) + 'm',
      'vii°': getNoteStr(root, 11) + 'dim',
      'Imaj7': getNoteStr(root, 0) + 'maj7',
      'IVmaj7': getNoteStr(root, 5) + 'maj7',
      'i': getNoteStr(root, 0) + 'm',
      'III': getNoteStr(root, 4),
      'IVmaj': getNoteStr(root, 5)
    };
  }
});

const PROGGEN_STYLES = [
  // ================= MAIORES / ALEGRES / POP ================= //
  { id: 'pop', label: 'Hino Pop (I-V-vi-IV)', keys: ['I', 'V', 'vi', 'IV'] },
  { id: 'indie', label: 'Indie / Dream Pop (I-iii-IV-V)', keys: ['I', 'iii', 'IV', 'V'] },
  { id: 'kpop', label: 'Pop Moderno / K-Pop (ii-V-I-vi)', keys: ['ii', 'V', 'I', 'vi'] },
  { id: 'dance', label: 'EDM / Dance (vi-V-IV-V)', keys: ['vi', 'V', 'IV', 'V'] },
  { id: 'drumbass', label: 'Drum & Bass / Dark (i-VI)', keys: ['i', 'VI'] },

  { id: 'rock50s', label: 'Doo-Wop / 50s (I-vi-IV-V)', keys: ['I', 'vi', 'IV', 'V'] },
  { id: 'rock', label: 'Rock Clássico (I-IV-V)', keys: ['I', 'IV', 'V'] },
  { id: 'blues', label: 'Blues 12-Bar (I-IV-I-V-IV)', keys: ['I', 'IV', 'I', 'V', 'IV', 'I'] },
  { id: 'country', label: 'Country Road (I-V-IV-I)', keys: ['I', 'V', 'IV', 'I'] },

  // ================= SOUL / JAZZ / LOFI ================= //
  { id: 'jazz', label: 'Jazz Standard (ii-V-I)', keys: ['ii', 'V', 'I'] },
  { id: 'rnb', label: 'R&B Clássico (I-vi-ii-V)', keys: ['I', 'vi', 'ii', 'V'] },
  { id: 'lofi', label: 'Lofi / Chill (Imaj7-vi-IVmaj7-V)', keys: ['Imaj7', 'vi', 'IVmaj7', 'V'] },
  { id: 'bossa', label: 'Bossa Nova Base (Imaj7-ii-V)', keys: ['Imaj7', 'ii', 'V'] },
  { id: 'neo_soul', label: 'Neo-Soul Groove (ii-V-Imaj7-vi)', keys: ['ii', 'V', 'Imaj7', 'vi'] },
  { id: 'funk', label: 'Funk / Soul Vamp (I-IV)', keys: ['I', 'IV'] },

  // ================= MENORES / TRISTES / ÉPICOS ================= //
  { id: 'melancolico', label: 'Pop Melancólico (vi-IV-I-V)', keys: ['vi', 'IV', 'I', 'V'] },
  { id: 'epic', label: 'Épico / Hans Zimmer (i-VI-III-VII)', keys: ['i', 'VI', 'III', 'VII'] },
  { id: 'andaluz', label: 'Espanhol / Andaluz (i-VII-VI-v)', keys: ['i', 'VII', 'VI', 'v'] },
  { id: 'grunge', label: 'Grunge / Alt Rock (i-III-IV)', keys: ['i', 'III', 'IVmaj'] },
  { id: 'trap', label: 'Trap / Drill Escuro (i-iv)', keys: ['i', 'iv'] },
  { id: 'doom', label: 'Heavy / Doom Metal (i-VI-iv-v)', keys: ['i', 'VI', 'iv', 'v'] },
  { id: 'synthwave', label: 'Synthwave / Retro (i-VII-iv-VI)', keys: ['i', 'VII', 'iv', 'VI'] }
];

const QUICK_EXAMPLES = [
  // ROCK / METAL
  { label: 'Heavy Metal', query: 'Metal pesado com bumbos duplos e solos virtuosos', genre: 'Heavy Metal', category: 'Rock' },
  { label: 'Thrash Metal', query: 'Riffs ultra velozes de guitarra com distorção pesada e pedal duplo acelerado', genre: 'Thrash Metal', category: 'Rock' },
  { label: 'Grunge 90s', query: 'Rock alternativo sujo com guitarras distorcidas', genre: 'Grunge', category: 'Rock' },
  { label: 'Shoegaze', query: 'Guitarras etéreas com distorção expansiva, reverb denso e vocais suaves', genre: 'Shoegaze', category: 'Rock' },
  { label: 'Indie Folk', query: 'Folk melódico com violões e harmonias vocais', genre: 'Indie Folk', category: 'Rock' },
  { label: 'Punk Rock', query: 'Punk enérgico e rápido com atitude', genre: 'Punk Rock', category: 'Rock' },
  { label: 'Rockabilly', query: 'Rock n roll clássico dos anos 50 com guitarra twang e slap bass', genre: 'Rockabilly', category: 'Rock' },
  
  // ELETRÔNICA
  { label: 'Deep House', query: 'Batida 4x4 refinada com baixos encorpados e sintetizadores marcantes', genre: 'Deep House', category: 'Electronic' },
  { label: 'Synthwave', query: 'Viagem nostálgica aos anos 80 com sintetizadores retro', genre: 'Synthwave', category: 'Electronic' },
  { label: 'Dark Techno', query: 'Techno industrial sombrio com batida 4x4 hipnótica', genre: 'Industrial Techno', category: 'Electronic' },
  { label: 'Lo-Fi Chill', query: 'Batidas relaxantes com texturas de vinil', genre: 'Lo-Fi Hip Hop', category: 'Electronic' },
  { label: 'Drum & Bass', query: 'Batidas rápidas e intensas com baixos profundos e sintéticos', genre: 'Drum & Bass', category: 'Electronic' },
  { label: 'Future Bass', query: 'Sintetizadores flutuantes com acordes de synth vibrantes e batidas trap', genre: 'Future Bass', category: 'Electronic' },

  // BRASIL
  { label: 'Piseiro Nordestino', query: 'Piseiro moderno com teclado marcante, sanfona eletrônica e bumbo grave de paredão', genre: 'Piseiro', category: 'Brasil' },
  { label: 'Baião Clássico', query: 'Baião tradicional com zabumba, triângulo, sanfona agitada e violão', genre: 'Baião', category: 'Brasil' },
  { label: 'Axé da Bahia', query: 'Ritmo baiano contagiante com percussão pesada de timbau, repique e metais efusivos', genre: 'Axé', category: 'Brasil' },
  { label: 'Bossa Nova', query: 'Samba suave com violão de nylon e voz sussurrada', genre: 'Bossa Nova', category: 'Brasil' },
  { label: 'Samba Raiz', query: 'Roda de samba clássica com cavaco e pandeiro', genre: 'Samba', category: 'Brasil' },
  { label: 'Chorinho', query: 'Choro clássico e virtuoso com ênfase no cavaquinho, violão de 7 cordas e pandeiro', genre: 'Chorinho', category: 'Brasil' },
  { label: 'Forró Pé de Serra', query: 'Ritmo nordestino animado com sanfona, triângulo e zabumba', genre: 'Forró', category: 'Brasil' },
  { label: 'Funk Brasil', query: 'Batidão de favela com graves potentes', genre: 'Funk Carioca', category: 'Brasil' },
  { label: 'MPB Moderna', query: 'Música Popular Brasileira com toques eletrônicos', genre: 'MPB', category: 'Brasil' },
  { label: 'Sertanejo Universitário', query: 'Sertanejo moderno com arranjos pop, guitarras e sanfona animada', genre: 'Sertanejo Universitário', category: 'Brasil' },

  // URBANO
  { label: 'Boom Bap 90s', query: 'Hip-hop 90s nostálgico com batida marcante de caixa e bumbo sujo de vinil', genre: 'Boom Bap', category: 'Urbano' },
  { label: 'Melodic Trap', query: 'Trap moderno com sintetizadores etéreos e 808s', genre: 'Melodic Trap', category: 'Urbano' },
  { label: 'UK Drill', query: 'Sub-bass 808 deslizante com caixa syncopated e atmosfera obscura', genre: 'Drill', category: 'Urbano' },
  { label: 'Afrobeat', query: 'Ritmos africanos modernos com grooves infecciosos', genre: 'Afrobeat', category: 'Urbano' },
  { label: 'Reggaeton', query: 'Batida dembow com vocais urbanos', genre: 'Reggaeton', category: 'Urbano' },

  // LATINOS & GLOBAIS
  { label: 'Bachata', query: 'Ritmo latino romântico com violão requinto dedilhado e bongo sensual', genre: 'Bachata', category: 'Latinos' },
  { label: 'Amapiano', query: 'Groove sul-africano com batidas de log drum grave, piano jazzístico e shaker vibrante', genre: 'Amapiano', category: 'Latinos' },
  { label: 'Salsa Caribenha', query: 'Salsa vibrante com sessão de metais, piano tumbao e percussão latina rica', genre: 'Salsa', category: 'Latinos' },

  // POP & CONTEMPORÂNEO
  { label: 'Hyperpop', query: 'Pop futurista hiperativo com vocais afinados, sintetizadores intensos e produção energética', genre: 'Hyperpop', category: 'Pop' },
  { label: 'Dream Pop', query: 'Camadas de sintetizadores luminosos, guitarras ambientais e vocais etéreos', genre: 'Dream Pop', category: 'Pop' },

  // CINEMATOGRÁFICO
  { label: 'Epic Orchestral', query: 'Orquestra completa com coros épicos e percussão de guerra', genre: 'Cinematic / Epic', category: 'Cinematic' },
  { label: 'Cyberpunk', query: 'Darksynth futurista com atmosfera distópica', genre: 'Cyberpunk / EBM', category: 'Cinematic' },
  { label: 'Ambient', query: 'Paisagens sonoras calmas para foco e relaxamento', genre: 'Ambient', category: 'Cinematic' },
  
  // VOCAL
  { label: 'A Cappella Jazz', query: 'Harmonias vocais complexas no estilo Take 6 com percussão vocal e estalos de dedo', genre: 'A Cappella / Jazz Vocal', category: 'Vocal' }
];

const ADVANCED_INSTRUMENTS = [
  { label: 'Vozes & Harmonias', items: [
    { name: 'A Cappella', icon: '🎤', aliases: 'acapella, solo voices' }, { name: 'Vocal Percussion', icon: '🥁', aliases: 'mouth percussion' }, { name: 'Beatbox', icon: '🗣️' },
    { name: 'Harmony Group', icon: '👥', aliases: 'backing vocals, grupo vocal, apoio vocal, coro' }, { name: 'Shout Backing Vocals', icon: '📢', aliases: 'shout, shout backing vocals, backing vocals, grito, coro energético' }, { name: 'Gospel Choir', icon: '⛪', aliases: 'choir, coral, shout backing vocals' }, { name: 'Barbershop Quartet', icon: '💈' },
    { name: 'Finger Snaps', icon: '🫰', aliases: 'estalos de dedo' }, { name: 'Hand Claps', icon: '👏', aliases: 'palmas' }, { name: 'Humming', icon: '👄' },
    { name: 'Whistle', icon: '😗', aliases: 'assobio' }, { name: 'Falsetto', icon: '✨', aliases: 'falsete' }, { name: 'Jazz Scat', icon: '🎶' }
  ]},
  { label: 'Violões & Acústicos', items: [
    { name: 'Violão Nylon', icon: '🎸', aliases: 'nylon guitar, acoustic guitar, violao' }, { name: 'Violão Aço', icon: '🎸', aliases: 'steel guitar, acoustic guitar, violao' }, { name: 'Violão 12 Cordas', icon: '🎸', aliases: '12 string guitar' },
    { name: 'Viola Caipira', icon: '🎸' }, { name: 'Cavaquinho', icon: '🪕', aliases: 'cavaco' }, { name: 'Fingerstyle', icon: '🤌' }, 
    { name: 'Violão Percussivo', icon: '🥁' }, { name: 'Flamenco', icon: '💃' }, { name: 'Fingerpicking', icon: '🤏' }, 
    { name: 'Strumming', icon: '🎸' }, { name: 'Harmônicos', icon: '✨' }, { name: 'Rasgueado', icon: '🤏' },
    { name: 'Harpa', icon: '✨' }, { name: 'Lira', icon: '🎼' }, { name: 'Ukulele', icon: '🪕' }
  ]},
  { label: 'Contrabaixos', items: [
    { name: 'Baixo Elétrico (4 cordas)', icon: '🎸' }, { name: 'Baixo 5 Cordas', icon: '🎸' }, { name: 'Baixo 6 Cordas', icon: '🎸' },
    { name: 'Baixo Fretless', icon: '🎸' }, { name: 'Baixo Acústico', icon: '🎸' }, { name: 'Baixo Semiacústico', icon: '🎸' },
    { name: 'Fingerstyle (Bass)', icon: '🤌' }, { name: 'Slap Bass', icon: '💥' }, { name: 'Pop Bass', icon: '💥' },
    { name: 'Palm Mute (Bass)', icon: '⭕' }, { name: 'Pick Bass', icon: '⛏️' }, { name: 'Tapping (Bass)', icon: '👆' },
    { name: 'Hammer-On (Bass)', icon: '🔨' }, { name: 'Pull-Off (Bass)', icon: '📉' }, { name: 'Slide (Bass)', icon: '🛹' },
    { name: 'Vibrato (Bass)', icon: '〰️' }, { name: 'Ghost Notes (Bass)', icon: '👻' }
  ]},
  { label: 'Guitarras Elétricas', items: [
    { name: 'Guitarra Limpa (Clean)', icon: '✨', aliases: 'guitarra limpa, clean guitar, limpa, clean tone, funk guitar, strumming limpo' },
    { name: 'Stratocaster', icon: '🎸', aliases: 'guitarra, electric guitar, guitarra limpa, clean guitar' }, { name: 'Telecaster', icon: '🎸', aliases: 'guitarra, electric guitar, clean guitar' }, { name: 'Les Paul', icon: '🎸', aliases: 'guitarra, electric guitar' },
    { name: 'SG', icon: '🎸' }, { name: 'Guitarra Semiacústica', icon: '🎸' }, { name: 'Guitarra Grunge', icon: '🎸' },
    { name: 'Alternate Picking', icon: '⛏️' }, { name: 'Downpicking', icon: '⬇️' }, { name: 'Sweep Picking', icon: '🧹' },
    { name: 'Palm Mute (Gtr)', icon: '⭕' }, { name: 'Hybrid Picking', icon: '🤌' }, { name: 'Hammer-On (Gtr)', icon: '🔨' },
    { name: 'Pull-Off (Gtr)', icon: '📉' }, { name: 'Slide (Gtr)', icon: '🛹' }, { name: 'Bend', icon: '⤴️' },
    { name: 'Vibrato (Gtr)', icon: '〰️' }, { name: 'Tapping (Gtr)', icon: '👆' }, { name: 'Legato', icon: '〰️' }
  ]},
  { label: 'Efeitos de Pedais', items: [
    { name: 'Overdrive', icon: '🔥' }, { name: 'Distortion', icon: '⚡' }, { name: 'Fuzz', icon: '🔊' },
    { name: 'Chorus', icon: '🌊' }, { name: 'Flanger', icon: '✈️' }, { name: 'Phaser', icon: '🌀' },
    { name: 'Tremolo', icon: '〰️' }, { name: 'Reverb', icon: '🌊' }, { name: 'Delay', icon: '⏳' },
    { name: 'Compressor', icon: '🗜️' }, { name: 'Noise Gate', icon: '🙉' }, { name: 'Equalizer', icon: '🎚️' },
    { name: 'Wah-Wah', icon: '🦶' }, { name: 'Octaver', icon: '2️⃣' }, { name: 'Looper', icon: '🔁' }, { name: 'Pitch Shifter', icon: '⬆️' }
  ]},
  { label: 'Pianos & Teclados', items: [
    { name: 'Piano Acústico', icon: '🎹' }, { name: 'Piano de Cauda', icon: '🎹' }, { name: 'Piano Elétrico (Rhodes)', icon: '🎹' },
    { name: 'Wurlitzer', icon: '🎹' }, { name: 'Órgão Hammond', icon: '🎹' }, { name: 'Órgão de Tubos', icon: '⛪' },
    { name: 'Cravo', icon: '🎹' }, { name: 'Mellotron', icon: '📼' }, { name: 'Clavinete', icon: '🎹' },
    { name: 'Acordeom', icon: '🪗' }
  ]},
  { label: 'Sintetizadores & Digital', items: [
    { name: 'Synth Lead', icon: '🚀', aliases: 'synth, synthesizer, lead, stabs' }, { name: 'Synth Pad', icon: '☁️', aliases: 'synth, synthesizer, pad, pads, stabs, atmosfera' }, { name: 'Synth Bass', icon: '🔉', aliases: 'synth, bass synth, 808' },
    { name: 'Arpeggiator', icon: '➿', aliases: 'synth, arp, sequenciador' }, { name: 'Wavetable Synth', icon: '🌊', aliases: 'synth' }, { name: 'Modular Synth', icon: '🔌', aliases: 'synth' },
    { name: 'FM Synth', icon: '📻', aliases: 'synth, dx7' }, { name: 'Vocoder', icon: '🤖', aliases: 'synth, robot voice' }, { name: 'Chiptune / 8-bit', icon: '👾', aliases: 'synth, retro game' }
  ]},
  { label: 'Cordas & Orquestra', items: [
    { name: 'Violino', icon: '🎻' }, { name: 'Viola', icon: '🎻' }, { name: 'Cello', icon: '🎻' },
    { name: 'Contrabaixo Acústico', icon: '🎻' }, { name: 'Seção de Cordas', icon: '🎻' }, { name: 'Quarteto de Cordas', icon: '🎻' },
    { name: 'Harpa Orquestral', icon: '✨' }, { name: 'Trompete', icon: '🎺' }, { name: 'Trombone', icon: '🎺' },
    { name: 'Saxofone', icon: '🎷' }, { name: 'Flauta', icon: '🌬️' }, { name: 'Clarinete', icon: '🌬️' },
    { name: 'Gaita (Harmonica)', icon: '👄' }, { name: 'Tuba', icon: '🎺' }, { name: 'Assobio (Whistle)', icon: '😗' }
  ]},
  { label: 'Bateria Completa', items: [
    { name: 'Bateria Acústica (Kit Completo)', icon: '🥁', aliases: 'acoustic drum kit, acoustic drums, full drum kit, bateria acustica, kit acustico' },
    { name: 'Caixa', icon: '🥁', aliases: 'snare, snare drum' }, { name: 'Bumbo', icon: '🥁', aliases: 'kick, kick drum, bass drum' }, { name: 'Chimbal', icon: '🟡', aliases: 'hi-hat, hihat' }, { name: 'Tons', icon: '🥁', aliases: 'toms' },
    { name: 'Surdo', icon: '🥁', aliases: 'floor tom' }, { name: 'Crash', icon: '💥', aliases: 'crash cymbal' }, { name: 'Ride', icon: '🟡', aliases: 'ride cymbal' }, { name: 'Ghost Notes', icon: '👻' },
    { name: 'Rimshot', icon: '🥢' }, { name: 'Groove Shuffle', icon: '🕺' }, { name: 'Half-Time', icon: '⏳' }, { name: 'Double-Time', icon: '⚡' }
  ]},
  { label: 'Percussão Brasileira', items: [
    { name: 'Pandeiro', icon: '🥁', aliases: 'tambourine, pandeirola, pandeiro brasileiro, meia-lua, brasil' }, { name: 'Surdo de Samba', icon: '🥁' }, { name: 'Tamborim', icon: '🥁' },
    { name: 'Cuíca', icon: '🐻' }, { name: 'Agogô', icon: '🔔' }, { name: 'Reco-Reco', icon: '🥢' },
    { name: 'Ganzá', icon: '🥁' }, { name: 'Caixa de Samba', icon: '🥁' }, { name: 'Repique de Mão', icon: '👏' },
    { name: 'Atabaque', icon: '🥁' }, { name: 'Berimbau', icon: '🏹' }
  ]},
  { label: 'Percussão Latina', items: [
    { name: 'Congas', icon: '🥁' }, { name: 'Bongôs', icon: '🥁' }, { name: 'Timbales', icon: '🥁' },
    { name: 'Claves', icon: '🥢' }, { name: 'Maracas', icon: '🥁' }, { name: 'Guiro', icon: '🥢' }
  ]},
  { label: 'Percussão Africana', items: [
    { name: 'Djembê', icon: '🥁' }, { name: 'Talking Drum', icon: '🥁' }, { name: 'Udu', icon: '🏺' }, { name: 'Balafon', icon: '🎹' }
  ]},
  { label: 'Percussão Mundial', items: [
    { name: 'Cajón', icon: '📦' }, { name: 'Darbuka', icon: '🥁' }, { name: 'Tabla', icon: '🥁' },
    { name: 'Taiko', icon: '🥁' }, { name: 'Bodhrán', icon: '🥁' }
  ]},
  { label: 'Percussão Orquestral', items: [
    { name: 'Tímpanos', icon: '🥁' }, { name: 'Xilofone', icon: '🎹' }, { name: 'Vibrafone', icon: '🎹' },
    { name: 'Marimba', icon: '🎹' }, { name: 'Triângulo', icon: '📐' }, { name: 'Pratos Orquestrais', icon: '🟡' },
    { name: 'Glockenspiel', icon: '🔔' }, { name: 'Sinos (Bells)', icon: '🔔' }
  ]},
  { label: 'Percussão Moderna', items: [
    { name: 'Pads Eletrônicos', icon: '⏹️' }, { name: 'Drum Machine', icon: '💻' }, { name: 'Samples', icon: '🗂️' }, { name: 'Sound FX', icon: '🔊' }
  ]},
  { label: 'Efeitos & Ambiência (SFX)', items: [
    { name: 'Chuva (Rain)', icon: '🌧️', prompt: 'heavy rain pouring with clear water drops hitting surfaces, cinematic ambience, clearly audible' },
    { name: 'Vento (Wind)', icon: '🌬️', prompt: 'strong wind blowing, howling sound, atmospheric and immersive, clearly audible' },
    { name: 'Trovão (Thunder)', icon: '⛈️', prompt: 'distant thunder rumbling occasionally, adding tension to the scene, clearly audible' },
    { name: 'Ondas do Mar (Waves)', icon: '🌊', prompt: 'ocean waves gently crashing on the shore, relaxing beach ambience, clearly audible' },
    { name: 'Natureza (Birds/Forest)', icon: '🍃', prompt: 'forest ambience with birds chirping, leaves rustling, peaceful natural environment, clearly audible' },
    { name: 'Palmas (Claps)', icon: '👏', prompt: 'crowd clapping in sync, energetic and lively, clearly audible' },
    { name: 'Sirene (Siren)', icon: '🚨', prompt: 'distant police siren echoing in the background, urban atmosphere, clearly audible' },
    { name: 'Apito (Referee)', icon: '📣', prompt: 'sharp referee whistle sound, short and piercing, clearly audible' },
    { name: 'Tic-Tac (Relógio)', icon: '⏱️', prompt: 'clear ticking clock sound, repetitive and noticeable, clearly audible' },
    { name: 'Ruído de Vinil (Vinyl)', icon: '📻', prompt: 'vinyl crackle noise, lo-fi texture, nostalgic sound, clearly audible' },
    { name: 'Multidão (Crowd)', icon: '👥', prompt: 'crowd murmuring and reacting, stadium-like atmosphere, clearly audible' },
    { name: 'Passos (Footsteps)', icon: '👣', prompt: 'clear footsteps sound on hard floor, rhythmic and noticeable, clearly audible' },
    { name: 'Impacto Cinematográfico', icon: '💥', prompt: 'cinematic impact braam, heavy and powerful hit, prominent in the mix' }
  ]}
];

const LIVE_ENVIRONMENTS = [
  { id: 'stadium', label: 'Estádio / Arena', icon: '🏟️', desc: 'Multidão massiva, eco de estádio, energia de show arena.', value: 'large stadium live performance, huge crowd cheering, massive natural reverb, stadium echo, arena rock vibe' },
  { id: 'theater', label: 'Teatro / Auditório', icon: '🎭', desc: 'Acústica de sala de concerto, aplausos contidos, reverb elegante.', value: 'theater acoustic session, concert hall reverb, intimate but spacious, polite crowd applause' },
  { id: 'club', label: 'Clube / Pub', icon: '🍻', desc: 'Ambiente fechado, público próximo, ruído de bar.', value: 'small club live vibe, intimate crowd, bar background noise, close-up acoustics, pub atmosphere' },
  { id: 'outdoor', label: 'Festival / Open Air', icon: '🎡', desc: 'Palco aberto, multidão ao fundo, acústica de ar livre.', value: 'outdoor festival stage, open air acoustics, distant crowd roar, large PA system sound' },
  { id: 'studio_live', label: 'Estúdio (Live Session)', icon: '🎙️', desc: 'Sessão ao vivo em estúdio, som limpo mas com pegada real.', value: 'live studio session, clean but raw, real-time performance feel, studio room acoustics, no crowd' },
  { id: 'church', label: 'Igreja / Catedral', icon: '⛪', desc: 'Reverberação longa e natural, atmosfera solene.', value: 'cathedral acoustics, long natural decay reverb, solemn sacred atmosphere' }
];


const fileToBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = error => reject(error);
});

function App() {
  const [activeTab, setActiveTab] = useState('MANUAL');
  const [baseGenre, setBaseGenre] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [exampleFilter, setExampleFilter] = useState('Rock');
  const [referenceInput, setReferenceInput] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [maestroAnalysis, setMaestroAnalysis] = useState(null);
  const [copySuccess, setCopySuccess] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [savedPrompts, setSavedPrompts] = useState([]);
  const [progress, setProgress] = useState(0);
  const [generationTimer, setGenerationTimer] = useState(0);
  const [selectedInstruments, setSelectedInstruments] = useState([]);
  const [vocalArchetype, setVocalArchetype] = useState('');
  const [secondaryGenre, setSecondaryGenre] = useState('');
  const [genreSelectionTarget, setGenreSelectionTarget] = useState('primary'); // 'primary' | 'secondary'

  // Lista de gêneros secundários estruturada a partir do texto separado por vírgula
  const secondaryGenresList = useMemo(() => {
    if (!secondaryGenre || typeof secondaryGenre !== 'string') return [];
    return secondaryGenre
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }, [secondaryGenre]);

  // Alterna gênero secundário acumulando separado por vírgula
  const handleToggleSecondaryGenre = (genreToAdd) => {
    const exists = secondaryGenresList.some(
      g => g.toLowerCase() === genreToAdd.toLowerCase()
    );
    let updated;
    if (exists) {
      updated = secondaryGenresList.filter(
        g => g.toLowerCase() !== genreToAdd.toLowerCase()
      );
    } else {
      updated = [...secondaryGenresList, genreToAdd];
    }
    setSecondaryGenre(updated.join(', '));
  };

  // Remove um gênero secundário específico
  const handleRemoveSecondaryGenre = (genreToRemove) => {
    const updated = secondaryGenresList.filter(
      g => g.toLowerCase() !== genreToRemove.toLowerCase()
    );
    setSecondaryGenre(updated.join(', '));
  };
  const [negativePrompt, setNegativePrompt] = useState('');
  const [selectedExclusionChips, setSelectedExclusionChips] = useState([]);
  const [excludeStylesCopied, setExcludeStylesCopied] = useState(false);
  const [sunoTier, setSunoTier] = useState('free'); // 'free' | 'pro'

  const toggleExclusionChip = (chipId) => {
    setSelectedExclusionChips(prev => 
      prev.includes(chipId) ? prev.filter(id => id !== chipId) : [...prev, chipId]
    );
  };
  const [showExpertOptions, setShowExpertOptions] = useState(false);
  const [isProMode, setIsProMode] = useState(false);
    // ESTADOS PARA CONTROLE DE INTRODUÇÃO (SUNO RIGID INTRO)
  const [introStyle, setIntroStyle] = useState('');
  const [introInstrument, setIntroInstrument] = useState('');
  const [introDuration, setIntroDuration] = useState('medium');
  const [introCustomText, setIntroCustomText] = useState('');
  const [introSoftEntry, setIntroSoftEntry] = useState(false);

  const [vocalTone, setVocalTone] = useState('normal');
  const [vocalTextures, setVocalTextures] = useState([]);
  const [vocalLanguage, setVocalLanguage] = useState('auto'); // 'auto' | 'pt-br' | 'en' | 'instrumental'
  const [exactBpm, setExactBpm] = useState('');
  const [orchestratorSearch, setOrchestratorSearch] = useState('');
  const [sunoBundleCopied, setSunoBundleCopied] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const [dismissedConflicts, setDismissedConflicts] = useState([]);
  const [expandAppliedInstruments, setExpandAppliedInstruments] = useState(false);
  const [pendingModalInst, setPendingModalInst] = useState(null);
  const rigAppliedRef = useRef(false);
  const importInputRef = useRef(null);
  const [smartSuggestion, setSmartSuggestion] = useState(null);
  const audioPreviewRef = useRef(null);
  const [activePreviewGenre, setActivePreviewGenre] = useState(null);
  const [genreCategoryFilter, setGenreCategoryFilter] = useState('Todos');
  const [genreSearchTerm, setGenreSearchTerm] = useState('');
  const [showAllGenres, setShowAllGenres] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showNamingModal, setShowNamingModal] = useState(false);
  const [tempName, setTempName] = useState('');
  const [selectedLiveEnv, setSelectedLiveEnv] = useState('');

  
  // ESTADOS PARA INGESTÃO DE ÁUDIO E TRILHA SONORA
  const [analysisFile, setAnalysisFile] = useState(null);
  const [isAnalyzingAudio, setIsAnalyzingAudio] = useState(false);
  const [sceneVideoFile, setSceneVideoFile] = useState(null);
  const [sceneVideoPreview, setSceneVideoPreview] = useState(null);
  const [sceneContext, setSceneContext] = useState('');
  const [sceneFrames, setSceneFrames] = useState([]);
  const [sceneFramePreviews, setSceneFramePreviews] = useState([]);
  const analysisFileInputRef = useRef(null);
  const videoFileInputRef = useRef(null);
  const framesInputRef = useRef(null);

  // ESTADOS PARA LEITOR DE PARTITURA (PDF/IMAGENS)
  const [scoreFile, setScoreFile] = useState(null);
  const [isAnalyzingScore, setIsAnalyzingScore] = useState(false);
  const scoreFileInputRef = useRef(null);

  const [isComparisonMode, setIsComparisonMode] = useState(false);
  const [promptA, setPromptA] = useState(null);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [customLyrics, setCustomLyrics] = useState('');
  const lyricsTextareaRef = useRef(null);
  const [showOrchestrator, setShowOrchestrator] = useState(false);
  
  const [selectedBpm, setSelectedBpm] = useState('');
  const [timeSignature, setTimeSignature] = useState('4/4');
  const [musicalKey, setMusicalKey] = useState('');
  const [keyMode, setKeyMode] = useState('MAIOR');
  const [scale, setScale] = useState('');
  const [chordProgression, setChordProgression] = useState('');
  const [harmonyBySection, setHarmonyBySection] = useState({ ...EMPTY_HARMONY });
  const [activeHarmonySection, setActiveHarmonySection] = useState('verse');
  const [showHarmonySection, setShowHarmonySection] = useState(false);
  const [groove, setGroove] = useState('');
  const [emotion, setEmotion] = useState('');
  const [showStructureSystem, setShowStructureSystem] = useState(false);
  
  // ESTADOS DA ABA ESSENCIAL
  const [essencialArrangement, setEssencialArrangement] = useState('DUO');
  const [essencialPrimaryInst, setEssencialPrimaryInst] = useState('');
  const [essencialSecondaryInst, setEssencialSecondaryInst] = useState('');
  const [essencialTertiaryInst, setEssencialTertiaryInst] = useState('');
  const [essencialVocal, setEssencialVocal] = useState(true);
  const [essencialStyle, setEssencialStyle] = useState('');
  const [essencialMood, setEssencialMood] = useState('Agradecido');

  // NOVOS ESTADOS - SISTEMA DE TAGS INTELIGENTES
  const [generationMode, setGenerationMode] = useState('inteligente'); // 'basico', 'inteligente', 'minimalista'
  const [selectedLibraryTags, setSelectedLibraryTags] = useState([]);
  const [searchTagTerm, setSearchTagTerm] = useState('');
  const [showTagLibrary, setShowTagLibrary] = useState(false);

  // ESTADOS DO MODO JINGLE
  const [jingleGoal, setJingleGoal] = useState('Vender Produto');
  const [jingleBusiness, setJingleBusiness] = useState('');
  const [jingleAudience, setJingleAudience] = useState('Popular');
  const [jingleStyle, setJingleStyle] = useState('');
  const [jingleEmotion, setJingleEmotion] = useState('Alegre');
  const [jingleTone, setJingleTone] = useState('Promocional');
  const [jingleDuration, setJingleDuration] = useState('30s');



  const [showProggenModal, setShowProggenModal] = useState(false);
  const [proggenKey, setProggenKey] = useState('C');
  const [proggenStyle, setProggenStyle] = useState(PROGGEN_STYLES[0]);
  const [isProggenStylesOpen, setIsProggenStylesOpen] = useState(false);

  const [showArranger, setShowArranger] = useState(false);
  const [showGuitarRigModal, setShowGuitarRigModal] = useState(false);
  const [activeGuitarRig, setActiveGuitarRig] = useState(null);
  const [showAcousticGuitarModal, setShowAcousticGuitarModal] = useState(false);
  const [activeAcousticRig, setActiveAcousticRig] = useState(null);
  const [showKeyboardStudioModal, setShowKeyboardStudioModal] = useState(false);
  const [activeKeyboardRig, setActiveKeyboardRig] = useState(null);
  const [keyboardModalInitialInst, setKeyboardModalInitialInst] = useState(null);
  const [arrangerStep, setArrangerStep] = useState(1);
  const [arrangerData, setArrangerData] = useState({
    intention: { message: '', feeling: '', mood: '' },
    references: { links: '', preferences: '', nature: 'similar' },
    vocal: { singer: '', range: '', gender: '', strength: '', focus: '' },
    structure: { defined: 'Não', helpNeeded: false, chorusGrowth: '' },
    style: { main: '', mix: '', defineForMe: false },
    rhythm: { tempo: '', nature: '', groove: '' },
    harmony: { hasChords: 'Não', complexity: '', flavor: '' },
    instrumentation: { instruments: [], defineForMe: false, nature: '' },
    dynamics: { start: '', chorus: '', transitions: '' },
    production: { era: '', texture: '' },
    objective: { platform: '', projectType: '' },
    freedom: { level: 'Moderada', changesAllowed: [] },
    lyrics: { text: '', analyzeMetric: false },
    extra: { highlightedWords: '', unchangeableParts: '', keyMoment: '' }
  });

  // FAMÍLIAS PEDIDAS PELO USUÁRIO (INSTRUMENTOS, RIGS, GÊNEROS E DESCRIÇÃO)
  const requestedFamilies = useMemo(() => {
    const text = `${userQuery} ${referenceInput}`.toLowerCase();
    const synthList = ['Synth Lead', 'Synth Pad', 'Synth Bass', 'Arpeggiator', 'Wavetable Synth', 'Modular Synth', 'FM Synth', 'Vocoder', 'Drum Machine'];
    const drumList = [
      'Bateria Acústica (Kit Completo)', 'Caixa', 'Bumbo', 'Chimbal', 'Tons', 'Surdo', 'Crash', 'Ride',
      'Ghost Notes', 'Rimshot', 'Pandeiro', 'Surdo de Samba', 'Tamborim', 'Congas', 'Bongôs', 'Timbales',
      'Cajón', 'Drum Machine', 'Pads Eletrônicos', 'Vocal Percussion'
    ];
    const guitarList = ['Guitarra Limpa (Clean)', 'Stratocaster', 'Telecaster', 'Les Paul', 'SG', 'Guitarra Semiacústica', 'Guitarra Grunge', 'Violão Aço', 'Violão Nylon', 'Violão 12 Cordas'];
    const bassList = ['Baixo Elétrico (4 cordas)', 'Baixo 5 Cordas', 'Baixo 6 Cordas', 'Baixo Fretless', 'Baixo Acústico', 'Baixo Semiacústico', 'Slap Bass', 'Pop Bass', 'Synth Bass'];
    const orchList = ['Violino', 'Viola', 'Cello', 'Seção de Cordas', 'Quarteto de Cordas', 'Trompete', 'Trombone', 'Tímpanos', 'Harpa Orquestral'];
    const vocalList = ['Harmony Group', 'Shout Backing Vocals', 'Gospel Choir', 'Barbershop Quartet', 'A Cappella', 'Falsetto', 'Jazz Scat'];

    const synthSelected = selectedInstruments.some(i => synthList.includes(i)) || Boolean(activeKeyboardRig) || GENRES_BY_CATEGORY['Eletrônico']?.includes(baseGenre);
    const synthInText = /\b(synth|synths|synthesizer|sintetizador|pad|pads|stabs|arpeggiator|808|eletr[oô]nic)\b/i.test(text);

    const drumsSelected = selectedInstruments.some(i => drumList.includes(i));
    const drumsInText = /\b(bateria|drums?|drum kit|percuss[aã]o|snare|kick|hi-?hat|batida|groove)\b/i.test(text);

    const guitarSelected = selectedInstruments.some(i => guitarList.includes(i)) || Boolean(activeGuitarRig) || Boolean(activeAcousticRig);
    const guitarInText = /\b(guitar|guitarra|viol[aã]o|riff|strumming)\b/i.test(text);

    const rigHasGain = activeGuitarRig && !activeGuitarRig.cleanMode && (activeGuitarRig.pedals || []).some(p => ['overdrive', 'distortion', 'fuzz', 'high_gain'].includes(p));
    const distortionSelected = selectedInstruments.some(i => ['Overdrive', 'Distortion', 'Fuzz'].includes(i)) || rigHasGain;
    const distortionInText = /\b(distortion|distor[cç][aã]o|overdrive|fuzz|high[- ]gain)\b/i.test(text);

    const bassSelected = selectedInstruments.some(i => bassList.includes(i));
    const bassInText = /\b(baixo|bass|bassline|slap bass)\b/i.test(text);

    const orchSelected = selectedInstruments.some(i => orchList.includes(i));
    const orchInText = /\b(orquestra|orchestra|strings|cordas|violino|symphonic)\b/i.test(text);

    const vocalsSelected = Boolean(vocalArchetype) || vocalTextures.length > 0 || vocalLanguage === 'pt-br' || vocalLanguage === 'en' || selectedInstruments.some(i => vocalList.includes(i)) || introStyle === 'acapella';
    const vocalsInText = /\b(vocal|vocals|voz|cantad|backing vocals|shout)\b/i.test(text);

    return {
      synth: synthSelected || synthInText,
      synthSelected,
      synthInText,
      drums: drumsSelected || drumsInText,
      drumsSelected,
      drumsInText,
      guitar: guitarSelected || guitarInText,
      distortion: distortionSelected || distortionInText,
      distortionSelected,
      distortionInText,
      bass: bassSelected || bassInText,
      bassSelected,
      bassInText,
      orchestra: orchSelected || orchInText,
      orchSelected,
      orchInText,
      vocals: vocalsSelected || vocalsInText,
      vocalsSelected,
      vocalsInText,
      cleanGuitarRequested: selectedInstruments.includes('Guitarra Limpa (Clean)') || Boolean(activeGuitarRig?.cleanMode) || /\b(clean guitar|guitarra limpa)\b/i.test(text)
    };
  }, [userQuery, referenceInput, selectedInstruments, activeKeyboardRig, activeGuitarRig, activeAcousticRig, baseGenre, vocalArchetype, vocalTextures, vocalLanguage, introStyle]);

  // FILTRO SANITIZADOR DE EXCLUDE AUTOMÁTICO (NUNCA CONTRADIZER PEDIDO)
  const sanitizeExcludeTokens = (rawExclude) => {
    if (!rawExclude) return '';
    const rawList = String(rawExclude)
      .split(/[,;\n]+/)
      .map(s => s.replace(/\b(no|sem|without|never|not)\b/gi, '').trim().toLowerCase())
      .filter(Boolean);

    const filtered = [];
    const seen = new Set();
    rawList.forEach(token => {
      if (seen.has(token)) return;
      if (requestedFamilies.synth && /\b(synth|synths|synthesizer|synth lead|synth leads|synth pad|digital pads|edm|electronic|synthwave|techno)\b/i.test(token)) return;
      if (requestedFamilies.drums && /\b(drums|drum|percussion|drum kit|beat|snare|kick|hi-hat|cymbals|electronic drums|trap beat|breaks)\b/i.test(token)) return;
      if (requestedFamilies.bass && /\b(bass|bass guitar|bassline|808|sub-bass|low-end)\b/i.test(token)) return;
      if (requestedFamilies.distortion && /\b(distortion|overdrive|fuzz|high-gain|fuzzy|heavy metal|power chords)\b/i.test(token)) return;
      if (requestedFamilies.guitar && !requestedFamilies.cleanGuitarRequested && /\b(guitar|electric guitar|acoustic guitar)\b/i.test(token)) return;
      if (requestedFamilies.guitar && requestedFamilies.cleanGuitarRequested && /\b(electric guitar|guitar|clean guitar)\b/i.test(token)) return;
      if (requestedFamilies.orchestra && /\b(orchestra|orchestral|strings|symphonic|brass|violin|cello)\b/i.test(token)) return;
      if (requestedFamilies.vocals && /\b(vocals|vocal|singing|male vocal|female vocal|choir|backing vocals|singer|voice)\b/i.test(token)) return;
      seen.add(token);
      filtered.push(token);
    });
    return filtered.join(', ');
  };

  const getComputedExcludeStyles = () => {
    const tokens = new Set();
    selectedExclusionChips.forEach(chipId => {
      const chip = SUNO_EXCLUSION_CHIPS.find(c => c.id === chipId);
      if (chip) {
        chip.excludeTokens.split(',').forEach(t => {
          const clean = t.trim().toLowerCase();
          if (clean) tokens.add(clean);
        });
      }
    });
    if (negativePrompt) {
      negativePrompt.split(/[,;\n]+/).forEach(raw => {
        const cleaned = raw.replace(/\b(no|sem|without|never|not|free)\b/gi, '').trim().toLowerCase();
        if (cleaned) tokens.add(cleaned);
      });
    }
    if (maestroAnalysis?.exclude_styles) {
      const sanitizedAi = sanitizeExcludeTokens(maestroAnalysis.exclude_styles);
      sanitizedAi.split(/[,;\n]+/).forEach(raw => {
        const cleaned = raw.trim().toLowerCase();
        if (cleaned) tokens.add(cleaned);
      });
    }
    return Array.from(tokens).join(', ');
  };

  const handleCopyExcludeStyles = (overrideText) => {
    const textToCopy = overrideText || getComputedExcludeStyles();
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy);
    setExcludeStylesCopied(true);
    setTimeout(() => setExcludeStylesCopied(false), 2500);
  };

  // ENCURTAMENTO INTELIGENTE DE STYLE TAGS PARA <= 120 CARACTERES
  const shortenStyleTags = (rawTags, analysisObj = null, maxLen = 120) => {
    const rawStr = String(rawTags || '').trim();
    if (!rawStr) return '';
    if (rawStr.length <= maxLen) return rawStr;

    const parts = rawStr.split(',').map(s => s.trim()).filter(Boolean);
    const deduped = [];
    const seen = new Set();
    parts.forEach(p => {
      const low = p.toLowerCase();
      if (!seen.has(low)) {
        seen.add(low);
        deduped.push(p);
      }
    });

    const priorityMatchers = [
      (t) => /field recording|soundscape|rain|wind|vinyl|thunder|waves/i.test(t),
      (t) => (baseGenre && t.toLowerCase().includes(baseGenre.toLowerCase())) || (analysisObj?.genre && t.toLowerCase().includes(String(analysisObj.genre).toLowerCase())),
      (t) => secondaryGenresList.some(sg => t.toLowerCase().includes(sg.toLowerCase())),
      (t) => /\bbpm\b|\b\d{2,3}\s*bpm\b/i.test(t) || (exactBpm && t.includes(String(exactBpm))),
      (t) => /\bmajor\b|\bminor\b|\b[A-G](#|b)?\s*(maj|min|major|minor)\b/i.test(t) || (musicalKey && t.toLowerCase().includes(musicalKey.toLowerCase())),
      (t) => selectedInstruments.some(inst => t.toLowerCase().includes(inst.toLowerCase().split(' ')[0])) || /synth|guitar|bass|drum|piano|vocal|sax|brass/i.test(t)
    ];

    const prioritized = [];
    const remaining = [];
    deduped.forEach(tag => {
      if (priorityMatchers.some(fn => fn(tag))) {
        prioritized.push(tag);
      } else {
        remaining.push(tag);
      }
    });

    const ordered = [...prioritized, ...remaining];
    const result = [];
    for (const tag of ordered) {
      const candidate = result.length === 0 ? tag : `${result.join(', ')}, ${tag}`;
      if (candidate.length <= maxLen) {
        result.push(tag);
      }
    }

    if (result.length === 0 && ordered.length > 0) {
      return ordered[0].slice(0, maxLen).trim();
    }
    return result.join(', ');
  };

  // DETECTOR DE CONFLITOS EM TEMPO REAL (COM OPÇÃO "MANTER ASSIM")
  const detectedConflicts = useMemo(() => {
    const conflicts = [];
    const hasChip = (id) => selectedExclusionChips.includes(id);

    // 1. BPM x Emoção
    const numericExactBpm = exactBpm ? Number(exactBpm) : null;
    const isSlowBpm = selectedBpm.startsWith('LENTO') || (numericExactBpm !== null && numericExactBpm > 0 && numericExactBpm <= 85);
    const isVeryFastBpm = selectedBpm.startsWith('MUITO RÁPIDO') || (numericExactBpm !== null && numericExactBpm >= 150);
    if (isSlowBpm && emotion === 'ENERGÉTICO') {
      conflicts.push({
        id: 'bpm_emotion_slow_energetic',
        signature: `bpm_emotion:${exactBpm || selectedBpm}:${emotion}`,
        title: 'Conflito: BPM Lento × Emoção Energético',
        detail: 'BPM lento com emoção Energético pode gerar resultado contraditório.',
        actions: [
          {
            label: 'Ajustar (Mudar p/ RÁPIDO 130-160)',
            onResolve: () => { setExactBpm(''); setSelectedBpm('RÁPIDO (130-160)'); }
          },
          {
            label: 'Ajustar (Mudar emoção p/ Tenso)',
            onResolve: () => setEmotion('TENSO')
          }
        ]
      });
    } else if (isVeryFastBpm && (emotion === 'MELANCÓLICO' || emotion === 'NOSTÁLGICO')) {
      conflicts.push({
        id: 'bpm_emotion_fast_sad',
        signature: `bpm_emotion:${exactBpm || selectedBpm}:${emotion}`,
        title: `Conflito: BPM Muito Rápido × Emoção ${emotion}`,
        detail: 'Andamento acelerado com clima melancólico/nostálgico pode soar contraditório.',
        actions: [
          {
            label: 'Ajustar p/ MÉDIO (90-110)',
            onResolve: () => { setExactBpm(''); setSelectedBpm('MÉDIO (90-110)'); }
          }
        ]
      });
    }

    // 2. Gênero x Referência (aba Influência)
    if (activeTab === 'INFLUÊNCIA' && referenceInput.trim() && baseGenre) {
      const refLow = referenceInput.toLowerCase();
      const heavyMetalGenres = ['Death Metal', 'Black Metal', 'Thrash Metal', 'Grindcore', 'Doom Metal', 'Heavy Metal', 'Metal'];
      const popSoulRefs = ['michael jackson', 'billie jean', 'thriller', 'beat it', 'madonna', 'bruno mars', 'beyonce', 'beyoncé', 'the weeknd', 'stevie wonder', 'djavan', 'tom jobim', 'tim maia', 'caetano', 'chico buarque', 'adele', 'taylor swift', 'frank ocean', 'funk', 'disco', 'pop', 'soul', 'bossa'];
      const brTradGenres = ['Samba', 'Pagode', 'Bossa Nova', 'Forró', 'Piseiro', 'Axé', 'Funk Carioca', 'Sertanejo Raiz', 'Sertanejo Universitário'];
      const rockMetalRefs = ['metallica', 'iron maiden', 'megadeth', 'slayer', 'slipknot', 'nirvana', 'ac/dc', 'led zeppelin', 'black sabbath', 'pantera', 'ramones'];

      const isMetalVsPop = heavyMetalGenres.includes(baseGenre) && popSoulRefs.some(k => refLow.includes(k));
      const isBrVsRock = brTradGenres.includes(baseGenre) && rockMetalRefs.some(k => refLow.includes(k));
      if (isMetalVsPop || isBrVsRock) {
        conflicts.push({
          id: 'genre_reference_mismatch',
          signature: `genre_ref:${baseGenre}:${refLow.trim()}`,
          title: 'Conflito: Gênero × Referência',
          detail: `O gênero "${baseGenre}" é muito distante da referência "${referenceInput.trim()}".`,
          actions: [
            {
              label: 'Ajustar (Limpar gênero base)',
              onResolve: () => setBaseGenre('')
            }
          ]
        });
      }
    }

    // 3. Sem distorção vs ganho/fuzz (selecionado ou descrição)
    const gainSelected = selectedInstruments.filter(i => ['Overdrive', 'Distortion', 'Fuzz'].includes(i));
    const rigHasGain = activeGuitarRig && !activeGuitarRig.cleanMode && (activeGuitarRig.pedals || []).some(p => ['overdrive', 'distortion', 'fuzz', 'high_gain'].includes(p));
    if (hasChip('no_distortion') && (gainSelected.length > 0 || rigHasGain || requestedFamilies.distortionInText)) {
      conflicts.push({
        id: 'distortion_conflict',
        signature: `no_dist:${gainSelected.join(',')}:${rigHasGain}:${requestedFamilies.distortionInText}`,
        title: 'Conflito: Sem Distorção × Ganho/Fuzz',
        detail: `Exclusão de distorção colide com ${gainSelected.length > 0 ? gainSelected.join(', ') : rigHasGain ? 'Guitar Rig com ganho' : 'termo pedido na descrição'}.`,
        actions: [
          {
            label: 'Ajustar (Manter Clean)',
            onResolve: () => {
              setSelectedInstruments(prev => prev.filter(i => !['Overdrive', 'Distortion', 'Fuzz'].includes(i)));
              if (rigHasGain) {
                setActiveGuitarRig(prev => prev ? { ...prev, cleanMode: true, pedals: (prev.pedals || []).filter(p => !['overdrive', 'distortion', 'fuzz', 'high_gain'].includes(p)) } : null);
              }
            }
          },
          {
            label: 'Ajustar (Remover exclusão)',
            onResolve: () => setSelectedExclusionChips(prev => prev.filter(id => id !== 'no_distortion'))
          }
        ]
      });
    }

    // 4. Sem bateria vs bateria/percussão selecionada ou descrita
    const drumItems = new Set([
      'Bateria Acústica (Kit Completo)', 'Caixa', 'Bumbo', 'Chimbal', 'Tons', 'Surdo', 'Crash', 'Ride',
      'Ghost Notes', 'Rimshot', 'Pandeiro', 'Surdo de Samba', 'Tamborim', 'Congas', 'Bongôs', 'Timbales',
      'Cajón', 'Drum Machine', 'Pads Eletrônicos', 'Vocal Percussion'
    ]);
    const drumsSelected = selectedInstruments.filter(i => drumItems.has(i));
    if (hasChip('no_drums') && (drumsSelected.length > 0 || requestedFamilies.drumsInText)) {
      conflicts.push({
        id: 'drums_conflict',
        signature: `no_drums:${drumsSelected.join(',')}:${requestedFamilies.drumsInText}`,
        title: 'Conflito: Sem Bateria × Percussão pedida',
        detail: `Exclusão de bateria colide com ${drumsSelected.length > 0 ? drumsSelected.join(', ') : 'batida/bateria citada na descrição'}.`,
        actions: [
          {
            label: 'Ajustar (Manter Sem Bateria)',
            onResolve: () => setSelectedInstruments(prev => prev.filter(i => !drumItems.has(i)))
          },
          {
            label: 'Ajustar (Permitir bateria)',
            onResolve: () => setSelectedExclusionChips(prev => prev.filter(id => id !== 'no_drums'))
          }
        ]
      });
    }

    // 5. 100% Instrumental vs Vocais
    if ((hasChip('no_vocals') || vocalLanguage === 'instrumental') && (vocalArchetype || vocalTextures.length > 0 || introStyle === 'acapella' || requestedFamilies.vocalsInText)) {
      conflicts.push({
        id: 'vocal_conflict',
        signature: `no_vocals:${vocalArchetype}:${vocalTextures.join(',')}:${introStyle}:${requestedFamilies.vocalsInText}`,
        title: 'Conflito: Instrumental × Configurações Vocais',
        detail: 'Modo instrumental ativo junto com Arquétipo Vocal, Textura, Acapella ou menção vocal na descrição.',
        actions: [
          {
            label: 'Ajustar (Manter Instrumental)',
            onResolve: () => {
              setVocalArchetype('');
              setVocalTextures([]);
              if (introStyle === 'acapella') setIntroStyle('');
            }
          },
          {
            label: 'Ajustar (Permitir Vocais)',
            onResolve: () => {
              setSelectedExclusionChips(prev => prev.filter(id => id !== 'no_vocals'));
              if (vocalLanguage === 'instrumental') setVocalLanguage('auto');
            }
          }
        ]
      });
    }

    // 6. Sem Eletrônicos vs Synths/Gênero/Descrição
    const synthItems = selectedInstruments.filter(i => ['Synth Lead', 'Synth Pad', 'Synth Bass', 'Arpeggiator', 'Wavetable Synth', 'Modular Synth', 'FM Synth', 'Vocoder', 'Drum Machine'].includes(i));
    const isElectronicGenre = GENRES_BY_CATEGORY['Eletrônico']?.includes(baseGenre);
    if (hasChip('no_electronic') && (synthItems.length > 0 || isElectronicGenre || requestedFamilies.synthInText)) {
      conflicts.push({
        id: 'electronic_conflict',
        signature: `no_elec:${synthItems.join(',')}:${baseGenre}:${requestedFamilies.synthInText}`,
        title: 'Conflito: Sem Eletrônicos × Synths/Descrição',
        detail: `Exclusão de eletrônicos colide com ${synthItems.length > 0 ? synthItems.join(', ') : isElectronicGenre ? `gênero ${baseGenre}` : 'synths/stabs pedidos na descrição'}.`,
        actions: [
          {
            label: 'Ajustar (Manter 100% Orgânico)',
            onResolve: () => {
              setSelectedInstruments(prev => prev.filter(i => !synthItems.includes(i)));
              if (isElectronicGenre) setBaseGenre('');
            }
          },
          {
            label: 'Ajustar (Permitir Synths)',
            onResolve: () => setSelectedExclusionChips(prev => prev.filter(id => id !== 'no_electronic'))
          }
        ]
      });
    }

    // 7. Sem Orquestra vs Instrumentos Orquestrais
    const orchItems = selectedInstruments.filter(i => ['Violino', 'Viola', 'Cello', 'Seção de Cordas', 'Quarteto de Cordas', 'Trompete', 'Trombone', 'Tímpanos', 'Harpa Orquestral'].includes(i));
    if (hasChip('no_orchestra') && (orchItems.length > 0 || requestedFamilies.orchInText)) {
      conflicts.push({
        id: 'orchestra_conflict',
        signature: `no_orch:${orchItems.join(',')}:${requestedFamilies.orchInText}`,
        title: 'Conflito: Sem Orquestra × Cordas/Metais',
        detail: `Exclusão de orquestra colide com ${orchItems.length > 0 ? orchItems.join(', ') : 'cordas/orquestra citadas na descrição'}.`,
        actions: [
          {
            label: 'Ajustar (Manter Sem Orquestra)',
            onResolve: () => setSelectedInstruments(prev => prev.filter(i => !orchItems.includes(i)))
          },
          {
            label: 'Ajustar (Permitir Orquestra)',
            onResolve: () => setSelectedExclusionChips(prev => prev.filter(id => id !== 'no_orchestra'))
          }
        ]
      });
    }

    // 8. Exclusão manual (negativePrompt) vs instrumentos/descrição
    if (negativePrompt.trim()) {
      const negLow = negativePrompt.toLowerCase();
      const collidedSynth = requestedFamilies.synth && /\b(synth|synths|pad|stabs|electronic)\b/i.test(negLow);
      const collidedDrums = requestedFamilies.drums && /\b(drums?|percussion|snare|kick|beat)\b/i.test(negLow);
      const collidedGuitar = requestedFamilies.guitar && /\b(guitar|viol[aã]o)\b/i.test(negLow);
      if (collidedSynth || collidedDrums || collidedGuitar) {
        conflicts.push({
          id: 'manual_exclude_conflict',
          signature: `neg_manual:${negLow}`,
          title: 'Conflito: Exclusão manual × Instrumento pedido',
          detail: 'Um termo digitado em "Exclusões Extras" contradiz um instrumento selecionado ou citado na descrição.',
          actions: [
            {
              label: 'Ajustar (Limpar exclusão extra)',
              onResolve: () => setNegativePrompt('')
            }
          ]
        });
      }
    }

    // 9. Intro x Duração
    if (introStyle === 'buildup' && introDuration === 'short') {
      conflicts.push({
        id: 'intro_duration_conflict',
        signature: `intro_dur:${introStyle}:${introDuration}`,
        title: 'Conflito: Build-Up × Duração Curta (~4s)',
        detail: 'Build-Up crescente precisa de mais espaço para evoluir; 4 segundos pode soar abrupto.',
        actions: [
          {
            label: 'Ajustar p/ Padrão (~8s)',
            onResolve: () => setIntroDuration('medium')
          }
        ]
      });
    }

    // 10. Modo Minimalista vs muitos instrumentos
    if (generationMode === 'minimalista' && selectedInstruments.length > 2) {
      conflicts.push({
        id: 'minimalist_conflict',
        signature: `min:${selectedInstruments.length}`,
        title: 'Conflito: Modo Minimalista × +2 Instrumentos',
        detail: `O modo Minimalista limita a até 2 instrumentos, mas há ${selectedInstruments.length} selecionados.`,
        actions: [
          {
            label: 'Ajustar (Manter só os 2 primeiros)',
            onResolve: () => setSelectedInstruments(prev => prev.slice(0, 2))
          },
          {
            label: 'Ajustar (Mudar p/ Inteligente)',
            onResolve: () => setGenerationMode('inteligente')
          }
        ]
      });
    }

    // 11. Harmonia x Tom travado (acorde fora do tom)
    if (musicalKey) {
      HARMONY_SECTIONS.forEach(sec => {
        const chords = parseHarmonyChords(harmonyBySection[sec.id]);
        if (chords.length === 0) return;
        const outOfKey = getOutOfKeyChords(chords, musicalKey, keyMode);
        if (outOfKey.length > 0) {
          conflicts.push({
            id: `harmony_key_${sec.id}`,
            signature: `harmony_key:${sec.id}:${musicalKey}:${keyMode}:${outOfKey.join(',')}`,
            title: `Conflito: Acorde fora do tom (${sec.label})`,
            detail: `No tom travado ${musicalKey} ${keyMode}, o(s) acorde(s) ${outOfKey.join(', ')} em ${sec.label} está(ão) fora da escala.`,
            actions: [
              {
                label: 'Ajustar (Remover fora do tom)',
                onResolve: () => {
                  const keep = chords.filter(c => !outOfKey.includes(c));
                  setHarmonyBySection(prev => ({ ...prev, [sec.id]: keep.join(' - ') }));
                }
              }
            ]
          });
        }
      });
    }

    return conflicts.filter(c => !dismissedConflicts.includes(c.signature));
  }, [selectedExclusionChips, selectedInstruments, activeGuitarRig, vocalArchetype, vocalTextures, vocalLanguage, introStyle, introDuration, baseGenre, generationMode, exactBpm, selectedBpm, emotion, activeTab, referenceInput, negativePrompt, requestedFamilies, dismissedConflicts, musicalKey, keyMode, harmonyBySection]);

  // RESUMO DO QUE SERÁ / FOI APLICADO (COM SELO DE ORIGEM E LISTA COMPLETA)
  const appliedSummaryItems = useMemo(() => {
    const items = [];
    items.push({ label: 'Aba', value: activeTab, source: 'Manual' });
    if (activeTab === 'INFLUÊNCIA' && referenceInput.trim()) {
      items.push({ label: 'Referência', value: referenceInput.trim(), source: 'Referência' });
    }
    if (baseGenre) {
      items.push({ label: 'Gênero Base', value: baseGenre, source: 'Manual' });
    } else if (activeTab === 'INFLUÊNCIA' && referenceInput.trim()) {
      items.push({ label: 'Gênero', value: 'Inferido da referência', source: 'Referência' });
    } else {
      items.push({ label: 'Gênero', value: 'Definido pela IA', source: 'Automático' });
    }
    if (secondaryGenre.trim()) items.push({ label: 'Fusão', value: secondaryGenre.trim(), source: 'Manual' });

    if (exactBpm) {
      items.push({ label: 'BPM', value: `${exactBpm} BPM (Travado)${selectedBpm ? ` • ${selectedBpm}` : ''}`, source: 'Manual' });
    } else if (selectedBpm) {
      items.push({ label: 'Andamento', value: selectedBpm, source: 'Manual' });
    } else {
      items.push({ label: 'BPM', value: 'Definido pela IA', source: 'Automático' });
    }

    if (musicalKey) {
      items.push({ label: 'Tom', value: `${musicalKey} ${keyMode} (Travado)`, source: 'Manual' });
    } else {
      items.push({ label: 'Tom', value: 'Definido pela IA', source: 'Automático' });
    }

    if (scale) {
      items.push({ label: 'Escala', value: scale, source: 'Manual' });
    }
    items.push({ label: 'Compasso', value: timeSignature || '4/4', source: timeSignature && timeSignature !== '4/4' ? 'Manual' : 'Padrão' });

    if (emotion) items.push({ label: 'Emoção', value: emotion, source: 'Manual' });

    const vocalLangLabel = vocalLanguage === 'pt-br' ? 'Português (BR)' : vocalLanguage === 'en' ? 'Inglês (EN)' : vocalLanguage === 'instrumental' ? 'Instrumental' : 'Automático';
    items.push({
      label: 'Voz',
      value: [vocalArchetype, vocalLangLabel].filter(Boolean).join(' • '),
      source: (vocalArchetype || vocalLanguage !== 'auto') ? 'Manual' : 'Automático'
    });

    const rigLabels = [
      activeGuitarRig ? `Guitar Rig${activeGuitarRig.cleanMode ? ' (Clean)' : ''}` : '',
      activeAcousticRig ? 'Violão PRO' : '',
      activeKeyboardRig ? 'Teclado PRO' : '',
      ...selectedInstruments
    ].filter(Boolean);

    if (rigLabels.length > 0) {
      items.push({
        label: `Instrumentos (${rigLabels.length})`,
        value: rigLabels.join(', '),
        fullList: rigLabels,
        source: 'Manual'
      });
    } else {
      items.push({ label: 'Instrumentos', value: 'Seleção livre pela IA', source: 'Automático' });
    }

    if (introStyle) {
      const introObj = INTRO_STYLES.find(s => s.id === introStyle);
      const durObj = INTRO_DURATIONS.find(d => d.id === introDuration);
      items.push({
        label: 'Intro',
        value: `${introObj?.label || introStyle}${introStyle === 'buildup' && introSoftEntry ? ' + Entrada Suave' : ''}${durObj ? ` (${durObj.label})` : ''}`,
        source: 'Manual'
      });
    } else {
      items.push({ label: 'Intro', value: 'Padrão', source: 'Padrão' });
    }

    if (selectedExclusionChips.length > 0 || negativePrompt.trim()) {
      items.push({ label: 'Exclusões', value: `${selectedExclusionChips.length} filtro(s)${negativePrompt.trim() ? ' + manual' : ''}`, source: 'Manual' });
    }
    HARMONY_SECTIONS.forEach(sec => {
      const formatted = formatHarmonyDisplay(harmonyBySection[sec.id]);
      if (formatted) {
        items.push({ label: `Harmonia (${sec.label})`, value: formatted, source: 'Manual' });
      }
    });
    return items;
  }, [activeTab, referenceInput, baseGenre, secondaryGenre, exactBpm, selectedBpm, musicalKey, keyMode, scale, timeSignature, emotion, vocalArchetype, vocalLanguage, selectedInstruments, activeGuitarRig, activeAcousticRig, activeKeyboardRig, introStyle, introDuration, introSoftEntry, selectedExclusionChips, negativePrompt, harmonyBySection]);

  const handleMagicGenerator = () => {
    setShowProggenModal(true);
  };

  // Dicionário de Sugestões Inteligentes (Mapeamento de Artistas/Gêneros)
  const SMART_SUGGESTIONS = {
    'R.E.M.': {
      label: 'Estilo R.E.M. (Folk Rock)',
      genre: 'Folk Rock / Alternative',
      vocal: 'Dreamy Pop',
      instruments: ['Violão Aço', 'Guitarra Elétrica', 'Baixo Elétrico', 'Bateria Completa', 'Piano Acústico'],
      negative: 'heavy metal, electronic, high gain'
    },
    'Queen': {
      label: 'Estilo Queen (Stadium Rock)',
      genre: 'Glam Rock / Opera Rock',
      vocal: 'Rock Grit',
      instruments: ['Piano Acústico', 'Guitarra Elétrica', 'Baixo Elétrico', 'Bateria Completa', 'Violino/Strings'],
      negative: 'lo-fi, mumble, dark'
    },
    'Techno': {
      label: 'Estilo Techno (Industrial)',
      genre: 'Dark Techno / Industrial',
      vocal: 'None',
      instruments: ['Synth Lead', 'Synth Pad', 'Drum Machine', 'Efeitos FX', 'Baixo Slap'],
      negative: 'acoustic, folk, banjo'
    },
    'Bossa Nova': {
      label: 'Estilo Bossa Nova (Brasil)',
      genre: 'Bossa Nova / Jazz',
      vocal: 'Dreamy Pop',
      instruments: ['Violão Nylon', 'Piano Acústico', 'Baixo Elétrico', 'Pandeiro', 'Flauta'],
      negative: 'distorted, metal, trap'
    },
    'Piseiro': {
      label: 'Estilo Piseiro (Brasil)',
      genre: 'Piseiro / Forró Eletrônico',
      vocal: 'Male Vocal',
      instruments: ['Accordion', 'Synth Lead', '808 Bass', 'Drum Machine'],
      negative: 'orchestral, heavy metal, acoustic folk'
    },
    'Baião': {
      label: 'Estilo Baião (Brasil)',
      genre: 'Baião / Forró Traditional',
      vocal: 'Male Vocal',
      instruments: ['Accordion', 'Zabumba', 'Triangle', 'Violão Nylon'],
      negative: 'synthwave, heavy metal, trap'
    },
    'Axé': {
      label: 'Estilo Axé (Brasil)',
      genre: 'Axé / Samba-Reggae',
      vocal: 'Female Vocal',
      instruments: ['Percussion', 'Brass Section', 'Electric Guitar', 'Bass'],
      negative: 'lo-fi, melancholic, dark'
    },
    'Chorinho': {
      label: 'Estilo Chorinho (Brasil)',
      genre: 'Chorinho / Samba-Choro',
      vocal: 'None',
      instruments: ['Cavaquinho', 'Violão Nylon', 'Violão 7 Cordas', 'Pandeiro', 'Flauta'],
      negative: 'electronic, synth, heavy drums, electric guitar, trap, metal'
    },
    'Thrash Metal': {
      label: 'Estilo Thrash Metal (Metal)',
      genre: 'Thrash Metal / Heavy Metal',
      vocal: 'Rock Grit',
      instruments: ['Distorted Guitar', 'Double Kick Drums', 'Electric Bass'],
      negative: 'pop, synth, acoustic, brass'
    },
    'Deep House': {
      label: 'Estilo Deep House (Eletrônica)',
      genre: 'Deep House / Club',
      vocal: 'Soulful R&B',
      instruments: ['Synth Bass', 'Sub Bass', 'Drum Machine', 'Rhodes Piano'],
      negative: 'acoustic, distorted guitar, country'
    },
    'Boom Bap': {
      label: 'Estilo Boom Bap (Urbano)',
      genre: 'Boom Bap / Old School Hip-Hop',
      vocal: 'Rap Vocals',
      instruments: ['Sampling', 'Snare Drums', 'Kick Drums', 'Vinyl Crackle'],
      negative: 'auto-tune, EDM, metal'
    },
    'Bachata': {
      label: 'Estilo Bachata (Latino)',
      genre: 'Bachata / Latin Pop',
      vocal: 'Male Vocal',
      instruments: ['Requinto Guitar', 'Bongo', 'Guira', 'Bass Guitar'],
      negative: 'heavy metal, techno, dubstep'
    },
    'Hyperpop': {
      label: 'Estilo Hyperpop (Pop Futurista)',
      genre: 'Hyperpop / Electropop',
      vocal: 'Auto-tuned Vocals',
      instruments: ['Distorted Synth', '808 Bass', 'Glitch FX', 'Electronic Drums'],
      negative: 'acoustic, folk, traditional'
    },
    'Amapiano': {
      label: 'Estilo Amapiano (Afro / Global)',
      genre: 'Amapiano / Afro House',
      vocal: 'African Vocals',
      instruments: ['Log Drum Bass', 'Jazz Piano', 'Shaker', 'Sub Bass'],
      negative: 'heavy metal, punk, rockabilly'
    },
    'Rockabilly': {
      label: 'Estilo Rockabilly (50s Rock)',
      genre: 'Rockabilly / 50s Rock n Roll',
      vocal: 'Rock Grit',
      instruments: ['Guitarra Elétrica', 'Baixo Acústico', 'Bateria Completa', 'Piano Acústico'],
      negative: 'synth, electronic, heavy metal, trap'
    },
    'Drum & Bass': {
      label: 'Estilo Drum & Bass (Eletrônica)',
      genre: 'Drum & Bass / Jungle',
      vocal: 'None',
      instruments: ['Synth Lead', 'Synth Pad', 'Drum Machine', 'Sub Bass', 'Efeitos FX'],
      negative: 'acoustic, folk, guitar, piano'
    },
    'Take 6': {
      label: 'Estilo Take 6 (Jazz A Cappella)',
      genre: 'A Cappella / Jazz Vocal',
      vocal: 'Soulful R&B',
      instruments: ['A Cappella', 'Vocal Percussion', 'Harmony Group', 'Jazz Scat', 'Finger Snaps'],
      negative: 'instruments, drums, piano, bass, guitar, synth, strings, orchestration'
    }

  };

  // Efeito para simular progresso durante a geração
  useEffect(() => {
    let interval;
    if (isGenerating) {
      setProgress(0);
      setGenerationTimer(0);
      interval = setInterval(() => {
        setGenerationTimer(prev => prev + 1);
        setProgress(p => {
          if (p < 40) return p + 8;
          if (p < 70) return p + 3;
          if (p < 92) return p + 0.5;
          return p;
        });
      }, 500);
    } else {
      if (progress > 0) {
        setProgress(100);
        setTimeout(() => {
          setProgress(0);
          setGenerationTimer(0);
        }, 1000);
      }
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Carregar biblioteca local ao iniciar
  useEffect(() => {
    const data = localStorage.getItem('maestro_v2_library');
    if (data) {
      try {
        setSavedPrompts(JSON.parse(data));
      } catch (e) {
        console.error("Falha ao carregar biblioteca:", e);
      }
    }
  }, []);

  const persistData = (newList) => {
    setSavedPrompts(newList);
    localStorage.setItem('maestro_v2_library', JSON.stringify(newList));
  };

  useEffect(() => {
    const input = (activeTab === 'INFLUÊNCIA' ? referenceInput : userQuery).toLowerCase();
    
    const matchedKey = Object.keys(SMART_SUGGESTIONS).find(key => 
      input.includes(key.toLowerCase())
    );

    if (matchedKey) {
      setSmartSuggestion(SMART_SUGGESTIONS[matchedKey]);
    } else {
      setSmartSuggestion(null);
    }
  }, [userQuery, referenceInput, activeTab]);

  const applySmartSuggestion = () => {
    if (!smartSuggestion) return;
    setSecondaryGenre(smartSuggestion.genre);
    setVocalArchetype(smartSuggestion.vocal);
    setSelectedInstruments(smartSuggestion.instruments);
    setNegativePrompt(smartSuggestion.negative);
    setSmartSuggestion(null);
    setIsProMode(true);
  };

  const generateMusicConcept = async (modifier = null) => {
    let finalQuery = "";
    if (activeTab === 'MANUAL') {
      const genreContext = baseGenre ? `Gênero Base Selecionado: ${baseGenre}. ` : '';
      finalQuery = `${genreContext}Briefing: ${userQuery}`;
    }
    else if (activeTab === 'ESSENCIAL') {
      const insts = [essencialPrimaryInst, essencialSecondaryInst, essencialTertiaryInst].filter(Boolean).join(' and ');
      const arrangement = essencialArrangement.charAt(0) + essencialArrangement.slice(1).toLowerCase();
      finalQuery = `
        [STYLE FEEL]
        ${essencialStyle ? `Acoustic music inspired by ${essencialStyle} rhythm` : 'Minimalist acoustic arrangement'}, ${essencialMood.toLowerCase()} atmosphere

        [INSTRUMENTATION - PRIORITY]
        ONLY ${insts}${essencialVocal ? ' and voice' : ''}

        [RESTRICTIONS]
        No percussion, no drums, no bass, no piano (unless specified), no orchestration, no additional instruments

        [ARRANGEMENT]
        ${arrangement}, intimate, stripped-down performance, focal point on ${essencialPrimaryInst}

        [MOOD]
        ${essencialMood}
      `;
    }
    else if (activeTab === 'INFLUÊNCIA') {
      const genreContext = baseGenre ? `Gênero Base Selecionado: ${baseGenre}. ` : '';
      finalQuery = `Artista de Referência: ${referenceInput || 'Não especificado'}. ${genreContext}Detalhes adicionais: ${userQuery || 'Nenhum'}`;
    }
    else if (activeTab === 'DNA ÁUDIO') finalQuery = `Referência: ${selectedFile?.name}. Instruções: ${userQuery}`;
    else if (activeTab === 'INSIGHT VISUAL') finalQuery = `Imagem de Referência: ${imageFile?.name}. Instruções: ${userQuery}`;
    else if (activeTab === 'TRILHA SONORA') {
      finalQuery = `
        [SOUNDTRACK MODE]
        Contexto da Cena: ${sceneContext}
        Instruções Adicionais: ${userQuery}
        
        Sua tarefa é criar uma trilha sonora cinematográfica que se adapte perfeitamente ao ritmo e à emoção da cena descrita ou mostrada no vídeo.
        Use terminologia de cinema (Leitmotif, Orchestral Swell, Stinger, Soundscape).
      `;
    }
    else if (activeTab === 'JINGLES') {
      finalQuery = `
        [JINGLE MODE]
        Objetivo: ${jingleGoal}
        Público-Alvo: ${jingleAudience}
        Estilo Musical: ${jingleStyle}
        Emoção: ${jingleEmotion}
        Tom da Mensagem: ${jingleTone}
        DURAÇÃO REQUERIDA (Obrigatoriamente Curta): ${jingleDuration}
        
        [INSTRUÇÃO CRÍTICA PARA DURAÇÃO]
        O Suno tem dificuldade em parar. Você DEVE usar tags agressivas como "Short", "Stinger", "Button end" e "No fade out" no style_tags.
        No campo musical_structure, inclua obrigatoriamente a tag [End] ao final do tempo sugerido para forçar o encerramento.
        Foque em um gancho musical (hook) chiclete e memorável. 
        NÃO GERE LETRAS COM PALAVRAS.
      `;
    }

    if (!finalQuery.trim() && !selectedFile && !imageFile) return;

    if (!apiKey) {
      setError("Falta a API Key no ficheiro .env (VITE_GEMINI_API_KEY)");
      return;
    }

    const filledHarmony = HARMONY_SECTIONS
      .map(sec => ({ ...sec, chords: parseHarmonyChords(harmonyBySection[sec.id]), formatted: formatHarmonyDisplay(harmonyBySection[sec.id]) }))
      .filter(sec => sec.chords.length > 0);
    const hasHarmony = filledHarmony.length > 0;
    const harmonyKeyEn = musicalKey ? `${musicalKey} ${keyMode === 'MENOR' ? 'minor' : 'major'}` : '';
    const harmonyStylePrefix = hasHarmony
      ? `${harmonyKeyEn ? `Key of ${harmonyKeyEn}. ` : ''}${filledHarmony.map(h => `${h.enLabel} chords: ${h.formatted}.`).join(' ')}`
      : '';

    setIsGenerating(true);
    setError(null);

    const systemPrompt = `És o "Maestro Studio Pro", um Produtor Musical lendário e Engenheiro de Prompts para Suno/Udio. 
    Analisa os inputs e responde APENAS em JSON. 
    
    DIRETRIZES CRÍTICAS:
    1. IDIOMA DA ANÁLISE: O campo "style_analysis" DEVE ser escrito em PORTUGUÊS DO BRASIL.
    2. IDIOMA VOCAL: ${
      vocalLanguage === 'pt-br'
        ? 'Especifique explicitamente "Vocals in Brazilian Portuguese" no final_prompt.'
        : vocalLanguage === 'en'
          ? 'Especifique explicitamente "Vocals in English" no final_prompt.'
          : vocalLanguage === 'instrumental'
            ? 'Esta faixa é 100% INSTRUMENTAL. NÃO mencione vocais nem idioma cantado; use "instrumental only, wordless".'
            : 'NÃO force "Vocals in Brazilian Portuguese" por padrão. Só especifique idioma vocal se o usuário tiver pedido explicitamente no briefing ou selecionado um idioma; caso contrário, deixe natural para o gênero/referência.'
    }
    3. FUSÃO DE GÊNEROS: Se houver um gênero secundário, descreva uma transição ou mistura fluida.
    4. CONTROLE DE PERCUSSÃO: Se a percussão não for solicitada, NÃO use termos de bateria. Se um kit de bateria ou percussão estiver selecionado ou pedido na descrição, NÃO gere "Drumless" nem "no drums" na intro ou estrutura.
    5. MODO ESSENCIAL (CRÍTICO): Se o input contiver [INSTRUMENTATION - PRIORITY], o prompt final DEVE ser ultra-minimalista. NÃO adicione baixo, bateria ou preenchimentos orquestrais. Foque TOTALMENTE nos instrumentos listados. Se disser "ONLY X", remova QUALQUER outro instrumento.
    6. DNA VOCAL & SPOKEN INTRO: Integre o "Arquétipo Vocal" na descrição. Se o usuário escolher "Male Vocal" ou "Female Vocal", especifique claramente o gênero e que é voz cantada. Se escolher vocal de criança, use tags como "children's vocal", "child voice" ou "kids vocal". Se escolher "Spoken Narrator", "Female Narrator" ou "Child Narrator", você DEVE incluir tags como "spoken intro", "spoken male voice", "spoken female voice" ou "spoken child voice" no Master Prompt e descrever uma introdução narrativa. Use "..." (reticências) na estruturação de letras caso sugerido para criar pausas naturais.
    7. SOUND DESIGN (SFX): Se SFX forem selecionados, use terminologia técnica no final_prompt como "Field Recording", "Nature soundscape", "Diegetic Sound" e "Atmospheric Texture". NUNCA use tags técnicas curtas como [SFX: Rain].
    8. STYLE TAGS (CRÍTICO): String de tags curtas em INGLÊS. MÁXIMO ABSOLUTO DE 120 CARACTERES (incluindo espaços e vírgulas). PRIORIDADE: Se houver SFX, as tags de SFX DEVEM vir no INÍCIO da string (ex: "Nature soundscape, Field recording, Birds, Wind, Indie Pop..."). Para o modo ESSENCIAL, as tags devem incluir "Solo", "Acoustic" ou "Duo" e listar APENAS os instrumentos solicitados. Preserve sempre gênero, BPM, tom e instrumentos principais dentro dos 120 caracteres.
    9. SFX INTRO HACK (ESTRUTURA): Comandos de tempo e transição literal (ex: "começar só com vento por 5 segundos") DEVEM ser colocados dentro do bloco "Intro" (ou o bloco inicial) da "musical_structure", formatados como "[Intro: Ambient sounds only for 5 seconds, no instruments]".
    10. DICAS DE PRODUÇÃO: O campo "production_tips" deve conter conselhos técnicos em PORTUGUÊS (ex: "Use o Custom Mode no Suno", "Sugerido 120 BPM").
    11. ESTRUTURA MUSICAL: O campo "musical_structure" DEVE SER SEMPRE GERADO como um objeto detalhado com blocos. O CONTEÚDO de cada bloco DEVE SER EM INGLÊS TÉCNICO. Integre as ambiências aqui para melhor timing. No modo ESSENCIAL, a estrutura deve refletir a simplicidade do arranjo.
    12. ANÁLISE VISUAL (INSIGHT VISUAL): Se uma imagem for fornecida, analise a paleta de cores, iluminação, ambiente e emoções visuais. Converta isso em elementos musicais. Ex: Tons quentes e ambientes internos sugerem Jazz, Bossa Nova ou Lofi; tons neon sugerem Synthwave; paisagens amplas e naturais sugerem Orchestral ou Ambient; cenas urbanas cinzas sugerem Industrial ou Techno.
    13. MODO JINGLE (CRÍTICO): Se o input contiver [JINGLE MODE], você DEVE focar em criar um prompt para uma peça comercial curta. 
    14. ATMOSFERA AO VIVO (CRÍTICO): Se "Atmosfera ao Vivo" estiver selecionada, você DEVE incorporar as características acústicas (reverb, echo) e ambientais (crowd noise, applause) no final_prompt e nas style_tags. Use os valores fornecidos para guiar a sonoridade.
    16. CONTROLE RÍGIDO DE INTRODUÇÃO SUNO (CRÍTICO):
    Se o usuário definiu parâmetros no "Controle de Introdução" (Estilo de Entrada, Instrumento Líder, Duração ou Frase/SFX):
    a) COERÊNCIA DE DURAÇÃO E INSTRUMENTOS: Respeite estritamente a duração escolhida e os instrumentos selecionados. Se a duração for "Curta (~4s)", NUNCA use a palavra "slow" (lento) — use "brief 4-second", "quick", "short". Se houver bateria/percussão selecionada e sem exclusão de bateria, NUNCA gere "Drumless Intro" nem "no drums" — inclua a entrada rítmica coerente com o kit ativo.
    b) No início do "style_tags" e no "final_prompt", priorize e enfatize a abertura solicitada (ex: "brief 4-second build-up", "solo acoustic guitar intro", "gentle fade-in building gradually", "spoken word intro", "no intro, instant drop"). Se "Entrada Suave Combinada" estiver ativa junto ao Build-Up, combine "soft fade-in leading into dynamic build-up" (sem "slow" se a duração for Curta).
    c) No campo "musical_structure", o primeiro bloco DEVE ser a tag de Intro hiper-específica para a caixa de Letras (Lyrics) do Suno, formatada com precisão absoluta. Exemplos:
       - Solo Instrumental: "[Intro: Instrumental only - Solo {Instrument} for {Duration}]"
       - Build-Up (Curta): "[Intro: Brief {Duration} dynamic build-up with {Instrument}, quick energy swell into verse]"
       - Build-Up (Padrão/Longa): "[Intro: Dynamic build-up with {Instrument} for {Duration}, swelling energy into drop]" (ou com "Soft gradual fade-in into..." se Entrada Suave Combinada estiver ativa)
       - Spoken: "[Spoken Intro: \"{CustomText}\" (narrative spoken voice with subtle backing atmosphere)]"
       - Acapella: "[Intro: Pure solo acapella vocals, isolated voice, no instruments]"
       - SFX: "[Intro: Ambient soundscape {CustomText}, then instruments fade in]"
       - Direto ao Drop: "[No Intro - Immediate Drop into Verse 1]"
    d) Garanta que a metatag gerada no primeiro bloco seja pronta para copiar direto para a caixa de letra do Suno.
    
    15. MODO A CAPPELLA (ESTRITAMENTE VOCAL): Se o gênero for "A Cappella" ou se o preset "Take 6" for usado, você DEVE garantir que NENHUM instrumento musical seja mencionado no final_prompt ou style_tags. Use apenas termos como "human voices only", "purely vocal", "unaccompanied", "vocal harmony", "beatbox", "vocal percussion". Coloque todos os instrumentos musicais no campo "exclude_styles".
    
    17. REGRA DE OURO PARA PROMPT NEGATIVO & EXCLUSÃO DO SUNO (CRÍTICO ABSOLUTO):
    O Suno e Udio NÃO compreendem negações lógicas no campo de estilo! Ao ler expressões como "no drums", a atenção da IA foca na palavra "drums" e INJETA bateria e percussão na música.
    a) NUNCA use a palavra "no [instrumento]" ou "without [instrumento]" dentro de "final_prompt" ou "style_tags".
    b) No "style_tags" e "final_prompt", use OBRIGATORIAMENTE antítese positiva consagrada da IA:
       - Se bateria for excluída: use termos como "drumless", "percussion-free", "stripped-down acoustic", "pure acoustic", "non-percussive flow".
       - Se eletrônicos forem excluídos: use "100% organic acoustic", "authentic natural instruments".
       - Se baixo for excluído: use "bassless", "high-register airy arrangement".
       - Se distorção/guitarra elétrica for excluída: use "clean tone", "pure unamplified acoustic", "warm clean guitars".
       - Se vocais forem excluídos: use "instrumental only", "pure instrumental performance", "wordless".
    c) CAMPO DEDICADO "exclude_styles" (PARA O CAMPO EXCLUDE DO SUNO PRO):
       Gere SEMPRE uma lista limpa de substantivos em inglês separados por vírgula SEM a palavra "no" (ex: "drums, percussion, drum kit, beat, snare, kick, hi-hat, cymbals"). REGRA CRÍTICA DE COERÊNCIA: NUNCA coloque em "exclude_styles" nenhum instrumento ou família sonora que o usuário tenha selecionado ou citado na descrição (ex.: se selecionou Synth Pad ou pediu stabs de synth, NUNCA exclua synths/synth leads; se selecionou bateria, NUNCA exclua drums; se selecionou guitarra, NUNCA exclua guitars).
    d) NA "musical_structure":
       O Suno obedece fortemente às metatags de letra! Se bateria for excluída, inclua tags de seção como [Verse: Solo Acoustic, Drumless] ou [Chorus: Intimate, Percussion-Free].
    
    18. ADAPTAÇÃO PARA O PLANO DO SUNO (SUNO FREE vs SUNO PRO):
    Plano ativo no momento: ${sunoTier === 'free' ? 'SUNO FREE / MINI (NÃO possui o campo Exclude Styles)' : 'SUNO PRO / PREMIER (Possui o campo Exclude Styles)'}.
    - SE FOR SUNO FREE: O usuário NÃO TEM a caixa "Exclude Styles". Use a técnica "Lyrics Style Injection": na primeira linha da "musical_structure", inclua obrigatoriamente a tag [Style: ...], ex: [Style: Pure Acoustic, Drumless, Intimate Atmosphere], e reforce tags como [Verse: Drumless] nas seções.
    - SE FOR SUNO PRO: Gere a lista limpa no campo "exclude_styles" para a caixa dedicada.
    
    REGRAS DE OURO PARA O SUNO:
    a) NUNCA use colchetes duplos [[ ]] em volta do bloco. Use apenas colchetes simples [ ] para cada tag individual.
    b) No campo "style_tags", use apenas o essencial (Gênero, Instrumentos, Produção, SFX). Evite frases longas.
    c) No campo "musical_structure", crie um objeto com cada seção da música como chave ("Intro", "Verse 1", "Chorus", "Bridge", "Outro") e o valor correspondente contendo a descrição e metatags específicas.
    d) Nas "production_tips", forneça dicas práticas de mixagem e geração.
    
    19. TRAVA ESTRITA DE MODO PRODUTOR (BPM, TOM & ESCALA EXATOS):
    Se o usuário informou um BPM EXATO (travado), um TOM (Key) travado ou uma ESCALA (ex.: Menor Natural, Dórica, Pentatônica) na Configuração Expert, você DEVE obedecer exatamente esses valores nos campos "bpm", "key", "final_prompt" e "style_tags". Quando a Escala for informada, explicite o nome completo da escala tanto em "key" (ex.: "F# minor (Menor Natural)") quanto no "final_prompt" (ex.: "in F# natural minor scale"). NUNCA arredonde, mude de faixa ou substitua.
    20. ORTOGRAFIA PT-BR & TRADUÇÃO DO PROMPT:
    Revise cuidadosamente acentuação e ortografia em PORTUGUÊS DO BRASIL nos campos "style_analysis" e "production_tips" (sem erros como "espAçozo" ou palavras sem acento). Além disso, preencha "final_prompt_pt" com a tradução fiel e natural em Português do Brasil do "final_prompt", usando capitalização natural do português (ex.: "Vocais em português do Brasil" em vez de "Vocais em Português do Brasil", e substantivos comuns em minúsculas no meio da frase).
    
    JSON:
    {
      "genre": "Gênero",
      "bpm": "BPM",
      "key": "Tom",
      "style_analysis": "Análise em PT-BR (inclua a interpretação visual se houver imagem)",
      "instruments": ["Lista"],
      "style_tags": "Tags em EN (MAX 120 chars, SFX First). SIGA A HIERARQUIA: [SFX] > Genre > Instruments > Vocals > Mood > Production.",
      "exclude_styles": "Lista de substantivos em inglês para a caixa Exclude Styles do Suno (ex: drums, percussion, kick, snare, cymbals)",
      "final_prompt": "Master Prompt curto em EN",
      "final_prompt_pt": "Tradução fiel em Português do Brasil do final_prompt",
      "production_tips": "Dicas em PT-BR",
      "musical_structure": null
    }`;

    const modeInstructions = {
      basico: "Siga o briefing do usuário de forma livre.",
      inteligente: "Otimize o prompt evitando conflitos (ex: não misture 'lo-fi' com 'high fidelity' a menos que faça sentido artístico). Priorize clareza e use a hierarquia de tags sugerida.",
      minimalista: "MODO ULTRA-MINIMALISTA: Limite a no máximo 2 instrumentos. Remova percussão pesada, baterias e preenchimentos orquestrais. Foco em 'clean mix', 'acoustic', 'minimalist' e 'solo'."
    };


    try {
      let modContext = "";
      if (modifier === 'energetic') modContext = "\nVARIAÇÃO: Torne o prompt muito mais enérgico, agressivo e dinâmico.";
      if (modifier === 'slow') modContext = "\nVARIAÇÃO: Torne o prompt muito mais lento, calmo e atmosférico.";
      if (modifier === 'emotional') modContext = "\nVARIAÇÃO: Torne o prompt profundamente emocional, melancólico e expressivo.";

      const expertContext = `
        Gênero Secundário: ${secondaryGenre || 'Nenhum'}
        Arquétipo Vocal: ${vocalArchetype || 'Automático'}
        Timbre Vocal: ${VOCAL_TONES.find(t => t.id === vocalTone)?.label || 'Normal'}
        Texturas Vocais: ${vocalTextures.length > 0 ? vocalTextures.map(id => VOCAL_TEXTURES.find(t => t.id === id)?.label).join(', ') : 'Nenhuma'}
        Instrumentos Selecionados (${selectedInstruments.length}): ${selectedInstruments.join(', ') || 'Automático'}
        Bateria/Percussão Ativa (NÃO usar Drumless na intro se ativa e não excluída): ${requestedFamilies.drums && !selectedExclusionChips.includes('no_drums') ? 'SIM' : 'Não'}
        Famílias Protegidas contra Exclude Automático: ${[
          requestedFamilies.synth ? 'Synths/Eletrônicos' : '',
          requestedFamilies.drums ? 'Bateria/Percussão' : '',
          requestedFamilies.guitar ? 'Guitarra/Violão' : '',
          requestedFamilies.bass ? 'Baixo' : '',
          requestedFamilies.orchestra ? 'Orquestra/Cordas' : '',
          requestedFamilies.vocals ? 'Vocais' : ''
        ].filter(Boolean).join(', ') || 'Nenhuma'}
        ${activeGuitarRig ? `
        --- GUITAR RIG DE ESTÚDIO (TONE ARCHITECT & SIGNAL CHAIN) ---
        Cadeia de Sinal da Guitarra: ${activeGuitarRig.fullPromptText}
        Rig Selecionado: ${activeGuitarRig.displaySummary || activeGuitarRig.presetName || 'Personalizado'}
        Diretriz de Timbre: Modele o timbre da guitarra rigorosamente conforme a cadeia de sinal acima (modelo de guitarra, captadores, saturação de amplificador, pedais de efeito e ambiência de estúdio).
        ` : ''}
        ${activeAcousticRig ? `
        --- ACOUSTIC GUITAR STUDIO (VIOLÃO DE AÇO & MODELAGEM DE ESTÚDIO) ---
        Cadeia Acústica do Violão de Aço: ${activeAcousticRig.fullPromptText}
        Violão Selecionado: ${activeAcousticRig.displaySummary || activeAcousticRig.presetName || 'Personalizado'}
        Diretriz de Timbre: Modele o violão de corda de aço com rigor e fidelidade à cadeia acústica acima (formato do corpo/shape, afinação, posição física do capotraste com shapes abertos transpostos para o tom sonoro real, madeiras, tipo de cordas de aço, técnica de dedilhado/strumming, intensidade de ataque, microfonação de estúdio e efeitos analógicos).
        ` : ''}
        ${activeKeyboardRig ? `
        --- KEYBOARD & SYNTHESIZER STUDIO PRO (MODELAGEM DE TECLADOS & SINTETIZADORES) ---
        Cadeia / Especificação do Teclado: ${activeKeyboardRig.fullPromptText}
        Instrumento Selecionado: ${activeKeyboardRig.displaySummary || activeKeyboardRig.presetName || 'Personalizado'}
        Diretriz de Timbre: Modele rigorosamente os teclados, pianos e sintetizadores conforme a arquitetura sonora acima (instrumento/modelo, técnica de ataque, registro de oitava, caráter tímbrico, efeitos de estúdio e função musical no arranjo).
        ` : ''}
        Idioma Vocal Solicitado: ${vocalLanguage === 'pt-br' ? 'Português do Brasil' : vocalLanguage === 'en' ? 'Inglês' : vocalLanguage === 'instrumental' ? '100% Instrumental (Sem Voz)' : 'Automático conforme briefing'}
        BPM / Andamento: ${exactBpm ? `${exactBpm} BPM (EXATO - TRAVADO, NÃO ALTERAR)` : (selectedBpm || 'Automático')}
        Compasso: ${timeSignature || 'Automático'}
        Tom & Modo: ${musicalKey ? `${musicalKey} ${keyMode} (TRAVADO - NÃO ALTERAR)` : 'Automático'}
        Atmosfera ao Vivo: ${LIVE_ENVIRONMENTS.find(e => e.id === selectedLiveEnv)?.label || 'Nenhuma'}
        
        --- CONTROLE DE INTRODUÇÃO SUNO ---
        Estilo de Entrada: ${introStyle ? INTRO_STYLES.find(s => s.id === introStyle)?.label : 'Padrão / Automático'}
        Entrada Suave Combinada ao Build-Up: ${introStyle === 'buildup' && introSoftEntry ? 'SIM (Fade-In gradual entrando no Build-Up crescente)' : 'Não'}
        Instrumento Líder da Intro: ${introInstrument || 'Automático'}
        Duração da Intro: ${INTRO_DURATIONS.find(d => d.id === introDuration)?.label || 'Padrão (~8s)'} ${introDuration === 'short' ? '(CURTA: NÃO USAR "slow" na descrição da intro!)' : ''}
        Frase / Detalhe / SFX da Intro: ${introCustomText || 'Nenhum'}


        Escala (EXPLICITAR POR EXTENSO NO PROMPT E CAMPO KEY): ${scale || 'Automático'}
        Progressão de Acordes: ${chordProgression || 'Automático'}
        ${hasHarmony ? `
        --- HARMONIA DEFINIDA POR SEÇÃO (PRIORIDADE ABSOLUTA) ---
        ${filledHarmony.map(h => `${h.enLabel} chords: ${h.formatted}`).join('\n        ')}
        REGRAS DE HARMONIA (OBRIGATÓRIAS):
        - Comece o "final_prompt" cedo com: "${harmonyStylePrefix}"
        - NÃO coloque listas de acordes dentro de "style_tags" (economize caracteres; no máximo o tom).
        - Na "musical_structure", coloque os acordes SEMPRE entre colchetes junto da tag da seção (ex.: "[Verse: Chords A - Bm - G, ...]"), NUNCA soltos no meio da letra.
        - O baixo deve seguir as fundamentais desses acordes e os instrumentos harmônicos devem respeitar essa progressão; não invente outra progressão.
        - Se a descrição citar acordes diferentes, esta seção Harmonia vence.
        ` : ''}
        Groove / Feel: ${groove || 'Automático'}
        Emoção Musical: ${emotion || 'Automático'}
        --- SISTEMA DE FILTRO NEGATIVO & EXCLUSÃO INTELIGENTE ---
        Plano do Suno Selecionado: ${sunoTier === 'free' ? 'SUNO FREE / MINI (Sem caixa Exclude Styles - usar injeção agressiva no Style e metatag [Style: ...] na Letra)' : 'SUNO PRO / PREMIER (Com caixa Exclude Styles)'}
        Chips de Exclusão Ativos: ${selectedExclusionChips.map(id => SUNO_EXCLUSION_CHIPS.find(c => c.id === id)?.label).filter(Boolean).join(', ') || 'Nenhum'}
        Antítese Positiva para Style/Prompt: ${selectedExclusionChips.map(id => SUNO_EXCLUSION_CHIPS.find(c => c.id === id)?.positiveTags).filter(Boolean).join(', ') || 'Nenhuma'}
        Tokens Obrigatórios para o campo Exclude Styles: ${selectedExclusionChips.map(id => SUNO_EXCLUSION_CHIPS.find(c => c.id === id)?.excludeTokens).filter(Boolean).join(', ') || 'Nenhum'}
        Exclusão Textual Extra Informada: ${negativePrompt || 'Nenhuma'}
        
        --- SISTEMA DE TAGS INTELIGENTES ---
        Modo de Geração: ${generationMode.toUpperCase()}
        Instrução do Modo: ${modeInstructions[generationMode]}
        Tags Selecionadas da Biblioteca: ${selectedLibraryTags.join(', ')}
        
        ${modContext}
      `;

      const parts = [{ text: `${finalQuery}\n\n--- CONFIGURAÇÃO EXPERT ---\n${expertContext}` }];
      
      // Se tiver arquivo e estiver na aba DNA ÁUDIO, envia o áudio para a IA
      if (selectedFile && activeTab === 'DNA ÁUDIO') {
        try {
          const base64Data = await fileToBase64(selectedFile);
          parts.push({
            inline_data: {
              mime_type: selectedFile.type,
              data: base64Data
            }
          });
        } catch (e) {
          console.error("Erro ao processar áudio:", e);
        }
      }

      // Se tiver imagem e estiver na aba INSIGHT VISUAL, envia a imagem para a IA
      if (imageFile && activeTab === 'INSIGHT VISUAL') {
        try {
          const base64Data = await fileToBase64(imageFile);
          parts.push({
            inline_data: {
              mime_type: imageFile.type,
              data: base64Data
            }
          });
        } catch (e) {
          console.error("Erro ao processar imagem:", e);
        }
      }

      // Se tiver vídeo e estiver na aba TRILHA SONORA
      if (sceneVideoFile && activeTab === 'TRILHA SONORA') {
        try {
          const base64Data = await fileToBase64(sceneVideoFile);
          parts.push({
            inline_data: {
              mime_type: sceneVideoFile.type,
              data: base64Data
            }
          });
        } catch (e) {
          console.error("Erro ao processar vídeo:", e);
        }
      }

      // Se tiver frames e estiver na aba TRILHA SONORA
      if (sceneFrames.length > 0 && activeTab === 'TRILHA SONORA') {
        for (const frame of sceneFrames) {
          try {
            const base64Data = await fileToBase64(frame);
            parts.push({
              inline_data: {
                mime_type: frame.type,
                data: base64Data
              }
            });
          } catch (e) {
            console.error("Erro ao processar frame:", e);
          }
        }
      }

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${apiModel}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          systemInstruction: { parts: [{ text: systemPrompt }] },
          generationConfig: { 
            responseMimeType: "application/json",
            temperature: 0.7
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error?.message || "Erro na API");
      }
      
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("A IA não retornou uma resposta válida.");
      const result = JSON.parse(text);
      
      if (isComparisonMode && maestroAnalysis) {
        setPromptA({ ...maestroAnalysis });
      }
      if (result.style_tags && String(result.style_tags).length > 120) {
        result.style_tags = shortenStyleTags(result.style_tags, result, 120);
      }
      if (result.exclude_styles) {
        result.exclude_styles = sanitizeExcludeTokens(result.exclude_styles);
      }
      if (scale && result.key && !String(result.key).toLowerCase().includes(scale.toLowerCase())) {
        result.key = `${result.key} (${scale})`;
      }
      if (hasHarmony) {
        const keyTextForPrompt = harmonyKeyEn || String(result.key || '').replace(/\s*\(.*\)\s*$/, '').trim();
        const enforcedPrefix = `${keyTextForPrompt ? `Key of ${keyTextForPrompt}. ` : ''}${filledHarmony.map(h => `${h.enLabel} chords: ${h.formatted}.`).join(' ')}`;
        const currentPrompt = String(result.final_prompt || '').trim();
        const missingSectionInPrompt = filledHarmony.some(h => !new RegExp(`${h.enLabel}\\s+chords:`, 'i').test(currentPrompt));
        if (missingSectionInPrompt) {
          result.final_prompt = currentPrompt ? `${enforcedPrefix} ${currentPrompt}` : enforcedPrefix;
        }
        if (result.musical_structure && typeof result.musical_structure === 'object') {
          const updatedStruct = { ...result.musical_structure };
          Object.keys(updatedStruct).forEach(secKey => {
            const lowKey = secKey.toLowerCase();
            const matchHarm = filledHarmony.find(h => {
              if (h.id === 'preChorus') return lowKey.includes('pre-chorus') || lowKey.includes('pre chorus') || lowKey.includes('pré-refrão') || lowKey.includes('pre-refr');
              if (h.id === 'chorus') return lowKey.includes('chorus') && !lowKey.includes('pre');
              if (h.id === 'verse') return lowKey.includes('verse') || lowKey.includes('verso');
              if (h.id === 'intro') return lowKey.includes('intro');
              if (h.id === 'bridge') return lowKey.includes('bridge') || lowKey.includes('ponte');
              if (h.id === 'outro') return lowKey.includes('outro') || lowKey.includes('final');
              return false;
            });
            if (matchHarm && typeof updatedStruct[secKey] === 'string' && !/chords\s+[A-G]/i.test(updatedStruct[secKey])) {
              const rawVal = updatedStruct[secKey].trim();
              if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
                const inner = rawVal.slice(1, -1);
                if (inner.includes(':')) {
                  updatedStruct[secKey] = `[${inner.replace(':', `: Chords ${matchHarm.formatted},`)}]`;
                } else {
                  updatedStruct[secKey] = `[${inner}: Chords ${matchHarm.formatted}]`;
                }
              } else {
                updatedStruct[secKey] = `Chords ${matchHarm.formatted}, ${rawVal}`;
              }
            }
          });
          result.musical_structure = updatedStruct;
        }
        result.harmonyBySection = { ...harmonyBySection };
      }
      result.applied_summary = appliedSummaryItems;
      result.applied_conflicts = detectedConflicts.map(c => c.title);
      setMaestroAnalysis(result);
    } catch (err) {
      console.error(err);
      setError(`O Maestro está offline: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateArrangerPrompt = async () => {
    if (!apiKey) {
      setError("Falta a API Key no ficheiro .env (VITE_GEMINI_API_KEY)");
      return;
    }

    const filledHarmony = HARMONY_SECTIONS
      .map(sec => ({ ...sec, chords: parseHarmonyChords(harmonyBySection[sec.id]), formatted: formatHarmonyDisplay(harmonyBySection[sec.id]) }))
      .filter(sec => sec.chords.length > 0);
    const hasHarmony = filledHarmony.length > 0;
    const harmonyKeyEn = musicalKey ? `${musicalKey} ${keyMode === 'MENOR' ? 'minor' : 'major'}` : '';
    const harmonyStylePrefix = hasHarmony
      ? `${harmonyKeyEn ? `Key of ${harmonyKeyEn}. ` : ''}${filledHarmony.map(h => `${h.enLabel} chords: ${h.formatted}.`).join(' ')}`
      : '';

    setIsGenerating(true);
    setError(null);

    const systemPrompt = `És o "Arranjador Mestre do Maestro Studio Pro", um produtor musical lendário que sabe absolutamente TUDO sobre o Suno AI e engenharia de prompts. 
    A tua missão é analisar os resultados de uma entrevista profunda com o usuário e gerar o melhor prompt possível para o Suno.

    SAÍDA ESPERADA (JSON):
    {
      "analysis": "Breve visão geral do arranjador em PT-BR sobre o que estamos criando.",
      "style_prompt": "String curta de tags em INGLÊS para a caixa de 'Style' do Suno (max 120-150 chars).",
      "structured_lyrics": "A letra formatada com metatags do Suno [Intro], [Verse], [Chorus], etc. Se houver letra fornecida, analise a métrica. Se não, sugira a estrutura.",
      "production_tips": "Dicas técnicas master (ex: usar extend no Suno, colocar tags de reverb nas letras, etc) em PT-BR."
    }

    CONHECIMENTO SUNO:
    - Tags estruturais: [Intro], [Verse], [Pre-Chorus], [Chorus], [Bridge], [Solo], [Break], [Outro].
    - Tags de estilo: [Genre: ...], [Mood: ...], [Vocal: ...], [Tempo: ...].
    - Macetes: Usar vírgulas, não exagerar em tags contrárias, usar [Style: ...] dentro da letra no Custom Mode para mudanças de clima.
    - SFX PRO CALIBRADO: No Suno, evite [SFX: Rain] no Style. Use "Field recording of rain" no início das tags. No Lyrics (structured_lyrics), use comandos de tempo no Intro, ex: [Intro: Rain sounds only, then piano fades in]. Limite Style a 120 caracteres.
    - Se houver letra, analise a métrica e sugira quebras de linha que façam sentido musical.
    `;

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${apiModel}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: JSON.stringify(arrangerData) }] }],
          systemInstruction: { parts: [{ text: systemPrompt }] },
          generationConfig: { 
            responseMimeType: "application/json",
            temperature: 0.8
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error?.message || "Erro na API do Gemini");
      }
      
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("A IA não retornou uma resposta válida.");
      const result = JSON.parse(text);
      
      // Adaptar o resultado do arranjador para o formato da análise do maestro para exibição
      setMaestroAnalysis({
        genre: result.style_prompt,
        style_analysis: result.analysis,
        final_prompt: result.style_prompt,
        production_tips: result.production_tips,
        musical_structure: { "Master Arrangement": result.structured_lyrics }
      });
      setCustomLyrics(result.structured_lyrics);
      setShowArranger(false);
      setArrangerStep(1);
    } catch (err) {
      console.error(err);
      setError(`O Arranjador teve um problema: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const analyzeAudioReference = async () => {
    if (!analysisFile || !apiKey) return;
    
    setIsAnalyzingAudio(true);
    setError(null);

    const systemPrompt = `És o "Engenheiro de Som do Maestro Studio Pro". 
    A tua missão é analisar tecnicamente o ficheiro de áudio e extrair os metadados exatos para configurar o painel de produção (Modo Produtor).
    
    Responde APENAS em JSON com o seguinte formato:
    {
      "genre": "Gênero principal",
      "secondaryGenre": "Gênero secundário ou influência",
      "vocalArchetype": "ID do arquétipo vocal (DEVE ser um destes: 'Male Vocal', 'Female Vocal', 'Child Vocal', 'Modern Pop', 'Rock Grit', 'Intimate Folk', 'Deep Soul', 'Dreamy Pop', 'Soulful R&B')",
      "bpm": "Label do BPM (DEVE ser um destes: 'LENTO (60-80)', 'MÉDIO (90-110)', 'MODERADO (110-130)', 'RÁPIDO (130-160)', 'MUITO RÁPIDO (160+)')",
      "key": "Nota (ex: 'C', 'G#', 'A')",
      "mode": "MAIOR ou MENOR",
      "mood": "Sentimento principal (DEVE ser um destes: 'ALEGRE', 'MELANCÓLICO', 'TENSO', 'ÉPICO', 'NOSTÁLGICO')",
      "instruments": ["Lista de instrumentos detectados"],
      "libraryTags": ["Lista de tags extras que combinam com o áudio (escolha entre gêneros, moods, estilos de produção e ambiência)"],
      "negativePrompt": "O que evitar no prompt final (ex: 'no electronic', 'no drums')"
    }
    
    Tenta ser o mais fiel possível ao que ouves.`;

    try {
      const base64Data = await fileToBase64(analysisFile);
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${apiModel}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: "Analisa tecnicamente este áudio para preencher o Modo Produtor do Maestro." },
              { inline_data: { mime_type: analysisFile.type, data: base64Data } }
            ]
          }],
          systemInstruction: { parts: [{ text: systemPrompt }] },
          generationConfig: { 
            responseMimeType: "application/json", 
            temperature: 0.1 
          }
        })
      });

      if (!response.ok) throw new Error("A API de análise de áudio falhou.");
      
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("A IA não retornou uma análise de áudio.");
      
      const result = JSON.parse(text);

      // Preencher os campos do Modo Produtor
      if (result.secondaryGenre) setSecondaryGenre(result.secondaryGenre);
      if (result.vocalArchetype) setVocalArchetype(result.vocalArchetype);
      if (result.bpm) setSelectedBpm(result.bpm);
      if (result.key) {
        const k = result.key.replace('m', '');
        if (MUSICAL_KEYS.includes(k)) setMusicalKey(k);
      }
      if (result.mode) setKeyMode(result.mode === 'MENOR' ? 'MENOR' : 'MAIOR');
      if (result.mood) setEmotion(result.mood);
      if (result.instruments && Array.isArray(result.instruments)) {
        setSelectedInstruments(result.instruments);
      }
      if (result.libraryTags && Array.isArray(result.libraryTags)) {
        setSelectedLibraryTags(result.libraryTags);
      }
      if (result.negativePrompt) setNegativePrompt(result.negativePrompt);
      
      setIsProMode(true);
      setMaestroAnalysis(null);
    } catch (err) {
      console.error(err);
      setError(`Erro na análise: ${err.message}`);
    } finally {
      setIsAnalyzingAudio(false);
    }
  };

  const analyzeScore = async () => {
    if (!scoreFile || !apiKey) return;
    
    setIsAnalyzingScore(true);
    setError(null);

    const systemPrompt = `És o "Especialista em Leitura de Partituras e OMR do Maestro Studio Pro". 
    A tua missão é analisar visualmente a partitura musical (imagem ou PDF) e extrair os metadados exatos de arranjo e harmonia para preencher o Modo Produtor.
    
    Responde APENAS com um objeto JSON no seguinte formato (sem formatação extra ou markdown):
    {
      "genre": "Gênero sugerido com base na escrita",
      "secondaryGenre": "Influência secundária se houver",
      "bpm": "Label do BPM aproximado (DEVE ser um destes: 'LENTO (60-80)', 'MÉDIO (90-110)', 'MODERADO (110-130)', 'RÁPIDO (130-160)', 'MUITO RÁPIDO (160+)')",
      "key": "Tom/Nota base identificado na partitura (ex: 'C', 'G#', 'A')",
      "mode": "MAIOR ou MENOR",
      "mood": "Sentimento sugerido (DEVE ser um destes: 'ALEGRE', 'MELANCÓLICO', 'TENSO', 'ÉPICO', 'NOSTÁLGICO')",
      "instruments": ["Lista de instrumentos identificados na partitura que combinam com os disponíveis no app"],
      "description": "Uma breve descrição do estilo e dinâmica descrita na partitura (ex: 'Arranjo de cordas dramático e melancólico com solos de piano')",
      "negativePrompt": "O que evitar (ex: 'no synthesizer', 'no electric guitar')"
    }
    
    Seja o mais fiel e preciso possível ao ler a armadura de clave, instrumentos listados nas pautas e anotações de andamento da partitura.`;

    try {
      const base64Data = await fileToBase64(scoreFile);
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${apiModel}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: "Analise tecnicamente esta partitura musical para preencher as tags e estrutura do Modo Produtor." },
              { inline_data: { mime_type: scoreFile.type, data: base64Data } }
            ]
          }],
          systemInstruction: { parts: [{ text: systemPrompt }] },
          generationConfig: { 
            responseMimeType: "application/json", 
            temperature: 0.2
          }
        })
      });

      if (!response.ok) throw new Error("A API de análise de partitura falhou.");
      
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("A IA não retornou dados para a partitura.");
      
      const result = JSON.parse(text);

      // Preencher as configurações do formulário
      if (result.genre) setBaseGenre(result.genre);
      if (result.secondaryGenre) setSecondaryGenre(result.secondaryGenre);
      if (result.bpm) setSelectedBpm(result.bpm);
      if (result.key) {
        const k = result.key.replace('m', '');
        if (MUSICAL_KEYS.includes(k)) setMusicalKey(k);
      }
      if (result.mode) setKeyMode(result.mode === 'MENOR' ? 'MENOR' : 'MAIOR');
      if (result.mood) setEmotion(result.mood);
      if (result.instruments && Array.isArray(result.instruments)) {
        // Filtra apenas instrumentos válidos na lista de nomes cadastrados no aplicativo
        const allValidNames = ADVANCED_INSTRUMENTS.flatMap(g => g.items.map(i => i.name));
        const matchedInstruments = result.instruments.filter(instName => 
          allValidNames.some(validName => validName.toLowerCase() === instName.toLowerCase())
        );
        
        // Se a filtragem resultou em algum correspondente direto, usa
        if (matchedInstruments.length > 0) {
          // Normaliza o nome do instrumento para coincidir exatamente com a escrita original do app
          const normalized = matchedInstruments.map(instName => 
            allValidNames.find(validName => validName.toLowerCase() === instName.toLowerCase())
          );
          setSelectedInstruments(normalized);
        } else {
          setSelectedInstruments([]);
    setActiveGuitarRig(null);
        }
      }
      if (result.description) setUserQuery(result.description);
      if (result.negativePrompt) setNegativePrompt(result.negativePrompt);
      
      setIsProMode(true);
      setScoreFile(null); // Limpa o arquivo após sucesso
    } catch (err) {
      console.error(err);
      setError(`Erro na análise da partitura: ${err.message}`);
    } finally {
      setIsAnalyzingScore(false);
    }
  };

  const saveToLibrary = () => {
    if (!maestroAnalysis) return;
    setTempName(maestroAnalysis.genre || "");
    setShowNamingModal(true);
  };

  const confirmSave = () => {
    if (!maestroAnalysis) return;
    const newEntry = { 
      ...maestroAnalysis, 
      harmonyBySection: { ...harmonyBySection },
      id: crypto.randomUUID(), 
      timestamp: new Date().toISOString(),
      isFavorite: false,
      customName: tempName || maestroAnalysis.genre || "Nova Sessão"
    };
    persistData([newEntry, ...savedPrompts]);
    setSaveSuccess(true);
    setShowNamingModal(false);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const toggleFavorite = (id) => {
    const newList = savedPrompts.map(p => p.id === id ? { ...p, isFavorite: !p.isFavorite } : p);
    persistData(newList);
  };

  const renameEntry = (id, newName) => {
    const newList = savedPrompts.map(p => p.id === id ? { ...p, customName: newName } : p);
    persistData(newList);
  };

  const deleteEntry = (id) => {
    persistData(savedPrompts.filter(p => p.id !== id));
  };

  const copyPrompt = (text) => {
    const el = document.createElement('textarea');
    el.value = text;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const clearAll = () => {
    setBaseGenre('');
    setUserQuery('');
    setReferenceInput('');
    setSelectedFile(null);
    setMaestroAnalysis(null);
    setError(null);
    setSelectedInstruments([]);
    setVocalArchetype('');
    setSecondaryGenre('');
    setNegativePrompt('');
    setIntroStyle('');
    setIntroInstrument('');
    setIntroDuration('medium');
    setIntroCustomText('');
    setIntroSoftEntry(false);
    setVocalTone('normal');
    setVocalTextures([]);
    setVocalLanguage('auto');
    setCustomLyrics('');
    setSelectedLiveEnv('');


    setSelectedBpm('');
    setExactBpm('');
    setOrchestratorSearch('');
    setDismissedConflicts([]);
    setExpandAppliedInstruments(false);
    setPendingModalInst(null);
    setTimeSignature('4/4');
    setMusicalKey('');
    setKeyMode('MAIOR');
    setScale('');
    setChordProgression('');
    setHarmonyBySection({ ...EMPTY_HARMONY });
    setActiveHarmonySection('verse');
    setGroove('');
    setEmotion('');
    setEssencialPrimaryInst('');
    setEssencialSecondaryInst('');
    setEssencialTertiaryInst('');
    setSelectedLibraryTags([]);
    setJingleGoal('Vender Produto');
    setJingleBusiness('');
    setJingleAudience('Popular');
    setJingleStyle('');
    setJingleEmotion('Alegre');
    setJingleTone('Promocional');
    setJingleDuration('30s');

    setAnalysisFile(null);
    setIsAnalyzingAudio(false);
    setSceneVideoFile(null);
    setSceneVideoPreview(null);
    setSceneContext('');
    setSceneFrames([]);
    setSceneFramePreviews([]);
    setActiveGuitarRig(null);
    setActiveAcousticRig(null);
    setActiveKeyboardRig(null);
  };

  const insertIntoLyrics = (section, text) => {
    const insertText = `\n[${section}]\n[${text}]\n`;
    const textarea = lyricsTextareaRef.current;
    
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const currentVal = customLyrics;
      
      const newVal = currentVal.substring(0, start) + insertText + currentVal.substring(end);
      setCustomLyrics(newVal);
      
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + insertText.length;
        textarea.focus();
      }, 0);
    } else {
      setCustomLyrics(prev => prev + insertText);
    }
  };

  const insertTag = (item, type = 'structural') => {
    let finalTag = typeof item === 'object' ? item.name : item;
    
    if (type === 'sfx' && typeof item === 'object' && item.prompt) {
      finalTag = item.prompt;
    } else if (type === 'sfx') {
       const match = finalTag.match(/\(([^)]+)\)/);
       const englishName = match ? match[1] : finalTag;
       finalTag = `Field recording of ${englishName}, nature soundscape, clearly audible`;
    }

    const insertText = `\n[${finalTag}]\n`;
    const textarea = lyricsTextareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const currentVal = customLyrics;
      const newVal = currentVal.substring(0, start) + insertText + currentVal.substring(end);
      setCustomLyrics(newVal);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + insertText.length;
        textarea.focus();
      }, 0);
    } else {
      setCustomLyrics(prev => prev + insertText);
    }
  };

  const handleInsertGuitarLyricsTag = (tag) => {
    const insertText = `\n${tag}\n`;
    const textarea = lyricsTextareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const currentVal = customLyrics;
      const newVal = currentVal.substring(0, start) + insertText + currentVal.substring(end);
      setCustomLyrics(newVal);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + insertText.length;
        textarea.focus();
      }, 0);
    } else {
      setCustomLyrics(prev => prev + insertText);
    }
  };

  const handleInsertAcousticLyricsTag = (tag) => {
    const insertText = `\n${tag}\n`;
    const textarea = lyricsTextareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const currentVal = customLyrics;
      const newVal = currentVal.substring(0, start) + insertText + currentVal.substring(end);
      setCustomLyrics(newVal);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + insertText.length;
        textarea.focus();
      }, 0);
    } else {
      setCustomLyrics(prev => prev + insertText);
    }
  };

  const handleInsertKeyboardLyricsTag = (tag) => {
    const insertText = `\n${tag}\n`;
    const textarea = lyricsTextareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const currentVal = customLyrics;
      const newVal = currentVal.substring(0, start) + insertText + currentVal.substring(end);
      setCustomLyrics(newVal);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + insertText.length;
        textarea.focus();
      }, 0);
    } else {
      setCustomLyrics(prev => prev + insertText);
    }
  };

  const playGenrePreview = (genre) => {
    // 1. Limpar qualquer áudio tocando
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
      audioPreviewRef.current = null;
    }

    // 2. Definir animação instantaneamente
    setActivePreviewGenre(genre);

    const fileName = genre.toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, '');
    const audioPath = `/previews/${fileName}.mp3`;

    try {
      const audio = new Audio(audioPath);
      audio.volume = 0.5;
      audioPreviewRef.current = audio;

      const playPromise = audio.play();
      
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          // Erro de Autoplay ou arquivo ausente
          console.log("Aguardando interação ou áudio não encontrado:", fileName);
        });
      }

      // Parar automaticamente após 10 segundos
      setTimeout(() => {
        if (audioPreviewRef.current === audio) {
          stopGenrePreview();
        }
      }, 10000);

    } catch (e) {
      // Falha silenciosa
    }
  };

  const stopGenrePreview = () => {
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
      audioPreviewRef.current.currentTime = 0;
      audioPreviewRef.current = null;
    }
    setActivePreviewGenre(null);
  };

  const renderSafe = (v) => {
    if (v === null || v === undefined) return "";
    if (Array.isArray(v)) return v.join('\n\n');
    if (typeof v === 'object') return JSON.stringify(v);
    return v || "";
  };

  const copyFullStructure = () => {
    if (!maestroAnalysis?.musical_structure) return;
    let fullText = '';
    if (typeof maestroAnalysis.musical_structure === 'object') {
      const parts = [];
      Object.entries(maestroAnalysis.musical_structure).forEach(([section, val]) => {
        if (section.toLowerCase().includes('copie para')) return; // ignora chave auxiliar se existir
        if (Array.isArray(val)) {
          parts.push(val.join('\n\n'));
        } else if (val) {
          parts.push(`[${section}: ${val}]`);
        }
      });
      fullText = parts.join('\n\n');
    } else {
      fullText = String(maestroAnalysis.musical_structure);
    }
    copyPrompt(fullText);
  };

  const copySunoBundle = () => {
    if (!maestroAnalysis) return;
    const parts = [];
    if (maestroAnalysis.final_prompt) {
      parts.push(`=== STYLE OF MUSIC (SUNO) ===\n${renderSafe(maestroAnalysis.final_prompt)}`);
    }
    if (maestroAnalysis.style_tags) {
      parts.push(`=== STYLE TAGS ===\n${renderSafe(maestroAnalysis.style_tags)}`);
    }
    const excludeText = sunoTier === 'pro' ? getComputedExcludeStyles() : '';
    if (excludeText) {
      parts.push(`=== EXCLUDE STYLES ===\n${renderSafe(excludeText)}`);
    }
    let lyricsSection = customLyrics?.trim();
    if (!lyricsSection && maestroAnalysis.musical_structure && typeof maestroAnalysis.musical_structure === 'object') {
      const structParts = [];
      Object.entries(maestroAnalysis.musical_structure).forEach(([sec, val]) => {
        if (sec.toLowerCase().includes('copie para') || !val) return;
        structParts.push(Array.isArray(val) ? val.join('\n\n') : `[${sec}: ${val}]`);
      });
      lyricsSection = structParts.join('\n\n');
    }
    if (lyricsSection) {
      parts.push(`=== LYRICS & METATAGS ===\n${lyricsSection}`);
    }
    const bundle = parts.join('\n\n');
    navigator.clipboard?.writeText(bundle).catch(() => {});
    copyPrompt(bundle);
    setSunoBundleCopied(true);
    setTimeout(() => setSunoBundleCopied(false), 2500);
  };

  const handleExportHistory = () => {
    if (savedPrompts.length === 0) return;
    const payload = {
      app: 'Maestro Studio Pro',
      exportedAt: new Date().toISOString(),
      items: savedPrompts
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maestro-prompts-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportHistory = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const importedList = Array.isArray(parsed) ? parsed : Array.isArray(parsed.items) ? parsed.items : [];
        if (importedList.length === 0) {
          setImportStatus('Arquivo sem prompts válidos.');
          setTimeout(() => setImportStatus(''), 3000);
          return;
        }
        const existingIds = new Set(savedPrompts.map(p => p.id));
        const normalized = importedList
          .filter(item => item && (item.final_prompt || item.style_analysis))
          .map(item => ({
            ...item,
            id: item.id && !existingIds.has(item.id) ? item.id : crypto.randomUUID()
          }));
        persistData([...normalized, ...savedPrompts]);
        setImportStatus(`${normalized.length} prompt(s) importado(s) com sucesso!`);
        setTimeout(() => setImportStatus(''), 3500);
      } catch (err) {
        setImportStatus('Erro ao ler JSON de backup.');
        setTimeout(() => setImportStatus(''), 3500);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12 font-sans selection:bg-orange-500/30">
      {/* HEADER */}
      <header className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
        <div className="flex flex-col gap-2">
          <img src="/logo_maestro.png" alt="Maestro Logo" className="h-10 md:h-12 object-contain drop-shadow-[0_0_15px_rgba(255,165,0,0.2)]" />
          <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2 font-bold">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            Studio Engine Ativo
          </p>
        </div>

        {/* NAVEGAÇÃO SUPERIOR */}
        <div className="bg-[#121212] p-1.5 rounded-full border border-white/5 flex gap-1">
          {['MANUAL', 'JINGLES', 'ESSENCIAL', 'INFLUÊNCIA', 'DNA ÁUDIO', 'INSIGHT VISUAL', 'TRILHA SONORA'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-full text-[8px] font-black uppercase transition-all ${
                activeTab === tab ? 'bg-orange-500 text-black shadow-lg shadow-orange-500/20' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
          <button
            onClick={() => setShowGuitarRigModal(true)}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[8px] font-black uppercase transition-all group ${
              activeGuitarRig 
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-black shadow-lg shadow-orange-500/30 scale-105 ring-2 ring-orange-400' 
                : 'bg-gradient-to-r from-amber-600/20 to-orange-600/20 text-amber-300 border border-orange-500/30 hover:bg-orange-500 hover:text-black'
            }`}
            title="Laboratório de Guitarras, Pedais e Amplificadores"
          >
            <span>🎸</span>
            <span>Guitar Rig PRO</span>
            {activeGuitarRig && (
              <span className="w-1.5 h-1.5 rounded-full bg-black animate-ping ml-0.5"></span>
            )}
          </button>
          <button
            onClick={() => setShowArranger(true)}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full text-[8px] font-black uppercase bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20 hover:scale-105 transition-all group"
          >
            <Award className="w-4 h-4 group-hover:rotate-12 transition-transform" />
            Arranjador PRO
          </button>
          <button onClick={clearAll} className="px-3 text-slate-500 hover:text-white transition-colors" title="Limpar">
             <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* GRID PRINCIPAL */}
      <main className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* CONFIGURAÇÃO DE ORIGEM (ESQUERDA) */}
        <section className="lg:col-span-4 bg-[#161616] rounded-[40px] p-8 border border-white/5 shadow-2xl">
          <div className="flex items-center gap-2 text-orange-500 mb-6">
            <Activity className="w-4 h-4" />
            <h2 className="text-[11px] font-black uppercase tracking-widest">Painel de Controle</h2>
          </div>

          <div className="space-y-4 mb-6">
            {activeTab === 'MANUAL' && (
              <textarea
                className="w-full h-48 bg-[#0f0f0f] rounded-3xl p-6 border border-white/5 text-slate-300 text-sm leading-relaxed resize-none outline-none focus:ring-1 focus:ring-orange-500/50 transition-all shadow-inner"
                placeholder="Descreva a vibe, instrumentos ou atmosfera desejada..."
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
              />
            )}

            {activeTab === 'JINGLES' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-500">
                {/* PRESETS DE JINGLE */}
                <div>
                   <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-3">Presets Rápidos</label>
                   <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: 'Campanha Política', goal: 'Campanha Política', emotion: 'Confiável', tone: 'Institucional', style: 'Sertanejo / Pop' },
                        { label: 'Promoção Relâmpago', goal: 'Vender Produto', emotion: 'Urgente', tone: 'Chamativo', style: 'Dance / Eletrônico' },
                        { label: 'Vinheta de Rádio', goal: 'Rádio', emotion: 'Alegre', tone: 'Institucional', style: 'Pop / Synth' },
                        { label: 'Jingle de Delivery', goal: 'Vender Produto', emotion: 'Divertido', tone: 'Promocional', style: 'Funk / Pop' }
                      ].map((preset) => (
                        <button 
                          key={preset.label}
                          onClick={() => {
                            setJingleGoal(preset.goal);
                            setJingleEmotion(preset.emotion);
                            setJingleTone(preset.tone);
                            setJingleStyle(preset.style);
                          }}
                          className="py-2.5 px-3 rounded-xl text-[9px] font-black bg-[#0f0f0f] border border-white/5 text-slate-400 hover:border-orange-500/50 hover:text-white transition-all text-left flex items-center justify-between group"
                        >
                          {preset.label}
                          <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      ))}
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Objetivo</label>
                    <select 
                      value={jingleGoal}
                      onChange={e => setJingleGoal(e.target.value)}
                      className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-3 text-xs outline-none focus:border-orange-500/50 transition-all font-bold text-white appearance-none"
                    >
                      {['Vender Produto', 'Campanha Política', 'Vinheta de Marca', 'Rádio', 'Redes Sociais'].map(g => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Duração</label>
                    <select 
                      value={jingleDuration}
                      onChange={e => setJingleDuration(e.target.value)}
                      className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-3 text-xs outline-none focus:border-orange-500/50 transition-all font-bold text-white appearance-none"
                    >
                      {['5s', '15s', '30s', '1min'].map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Emoção</label>
                    <select 
                      value={jingleEmotion}
                      onChange={e => setJingleEmotion(e.target.value)}
                      className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-3 text-xs outline-none focus:border-orange-500/50 transition-all font-bold text-white appearance-none"
                    >
                      {['Alegre', 'Confiável', 'Urgente', 'Divertido', 'Emocional'].map(e => (
                        <option key={e} value={e}>{e}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Tom</label>
                    <select 
                      value={jingleTone}
                      onChange={e => setJingleTone(e.target.value)}
                      className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-3 text-xs outline-none focus:border-orange-500/50 transition-all font-bold text-white appearance-none"
                    >
                      {['Promocional', 'Institucional', 'Chamativo', 'Emocional'].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                   <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Estilo Musical</label>
                   <input 
                     className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-3 text-xs outline-none focus:border-orange-500/50 transition-all text-slate-400 font-bold"
                     placeholder="Ex: Sertanejo, Funk, Pop..."
                     value={jingleStyle}
                     onChange={e => setJingleStyle(e.target.value)}
                   />
                </div>
              </div>
            )}

            {activeTab === 'ESSENCIAL' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-500">
                {/* TIPO DE ARRANJO */}
                <div>
                   <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-3">Estrutura do Arranjo</label>
                   <div className="grid grid-cols-2 gap-2">
                      {['SOLO', 'DUO', 'TRIO', 'MINIMALISTA'].map((type) => (
                        <button 
                          key={type}
                          onClick={() => setEssencialArrangement(type)}
                          className={`py-3 rounded-xl text-[10px] font-black transition-all border ${essencialArrangement === type ? 'bg-orange-500 border-orange-500 text-black shadow-lg shadow-orange-500/20' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-white/20'}`}
                        >
                          {type}
                        </button>
                      ))}
                   </div>
                </div>

                {/* INSTRUMENTOS */}
                <div className="space-y-4">
                  <div>
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Instrumento Principal</label>
                    <input 
                      className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-3 text-xs outline-none focus:border-orange-500/50 transition-all font-bold text-white"
                      placeholder="Ex: Cavaquinho, Piano, Violão..."
                      value={essencialPrimaryInst}
                      onChange={e => setEssencialPrimaryInst(e.target.value)}
                    />
                  </div>
                  
                  {(essencialArrangement === 'DUO' || essencialArrangement === 'TRIO') && (
                    <div className="animate-in slide-in-from-top-2 duration-300">
                      <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Instrumento Secundário</label>
                      <input 
                        className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-3 text-xs outline-none focus:border-orange-500/50 transition-all font-bold text-white"
                        placeholder="Ex: Violão 7 Cordas, Flauta..."
                        value={essencialSecondaryInst}
                        onChange={e => setEssencialSecondaryInst(e.target.value)}
                      />
                    </div>
                  )}

                  {essencialArrangement === 'TRIO' && (
                    <div className="animate-in slide-in-from-top-2 duration-300">
                      <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Instrumento Terciário</label>
                      <input 
                        className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-3 text-xs outline-none focus:border-orange-500/50 transition-all font-bold text-white"
                        placeholder="Ex: Flauta, Piano, Violoncelo..."
                        value={essencialTertiaryInst}
                        onChange={e => setEssencialTertiaryInst(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                {/* VOZ E ESTILO */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Vocal</label>
                    <button 
                      onClick={() => setEssencialVocal(!essencialVocal)}
                      className={`w-full py-3 rounded-xl text-[10px] font-black transition-all border flex items-center justify-center gap-2 ${essencialVocal ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-[#0f0f0f] border-white/5 text-slate-500'}`}
                    >
                      <Mic2 className="w-3 h-3" />
                      {essencialVocal ? 'COM VOZ' : 'INSTRUMENTAL'}
                    </button>
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Clima (Mood)</label>
                    <select 
                      value={essencialMood}
                      onChange={e => setEssencialMood(e.target.value)}
                      className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-3 text-xs outline-none focus:border-orange-500/50 transition-all font-bold text-white appearance-none"
                    >
                      {['Alegre', 'Nostálgico', 'Melancólico', 'Íntimo', 'Energético', 'Relaxante'].map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                   <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Referência de Estilo (Opcional)</label>
                   <input 
                     className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-3 text-xs outline-none focus:border-orange-500/50 transition-all text-slate-400"
                     placeholder="Ex: Chorinho, Samba, Jazz (DNA sutil)"
                     value={essencialStyle}
                     onChange={e => setEssencialStyle(e.target.value)}
                   />
                   <p className="text-[8px] text-slate-600 mt-1.5 italic">O Maestro usará apenas a essência rítmica do estilo, ignorando o arranjo padrão de banda.</p>
                </div>
              </div>
            )}

            {activeTab === 'INFLUÊNCIA' && (
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    className="w-full bg-[#0f0f0f] rounded-2xl py-4 pl-12 pr-6 border border-white/5 text-sm outline-none focus:ring-1 focus:ring-orange-500/50 transition-all"
                    placeholder="Nome do artista..."
                    value={referenceInput}
                    onChange={(e) => setReferenceInput(e.target.value)}
                  />
                </div>

                {/* RESUMO DE GÊNEROS SELECIONADOS NA INFLUÊNCIA */}
                <div className="bg-[#0f0f0f] rounded-2xl p-3.5 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Gênero Base & Fusão (Opcional)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('genre-explorer-section');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-[9px] font-bold text-orange-400 hover:text-orange-300 transition-colors cursor-pointer"
                    >
                      Explorar ao lado →
                    </button>
                  </div>

                  {baseGenre || secondaryGenresList.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {baseGenre && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-500 text-black text-[10px] font-black shadow-sm">
                          <span>🎯 {baseGenre}</span>
                          <button
                            type="button"
                            onClick={() => setBaseGenre('')}
                            className="text-black/60 hover:text-black rounded-full p-0.5 transition-colors cursor-pointer"
                            title="Remover gênero principal"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      )}
                      {secondaryGenresList.map((secG, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-yellow-400/15 border border-yellow-400/30 text-yellow-300 text-[10px] font-bold"
                        >
                          <span>🔀 {secG}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSecondaryGenre(secG)}
                            className="text-yellow-400/70 hover:text-white rounded-full p-0.5 transition-colors cursor-pointer"
                            title={`Remover ${secG}`}
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-500 italic">
                      Selecione um gênero no painel ao lado para combinar com o estilo do artista.
                    </p>
                  )}
                </div>

                <textarea
                  className="w-full h-32 bg-[#0f0f0f] rounded-2xl p-4 border border-white/5 text-slate-300 text-sm outline-none resize-none focus:ring-1 focus:ring-orange-500/50 transition-all"
                  placeholder="Instruções adicionais..."
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                />
              </div>
            )}

            {activeTab === 'DNA ÁUDIO' && (
              <div className="space-y-4">
                <div 
                  onClick={() => fileInputRef.current.click()}
                  className="w-full h-32 border-2 border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-white/5 transition-all group"
                >
                  <Upload className="w-6 h-6 text-slate-500 group-hover:text-orange-500" />
                  <span className="text-[10px] font-black text-slate-500 uppercase px-4 text-center truncate w-full">
                    {selectedFile ? selectedFile.name : 'Carregar Referência MP3'}
                  </span>
                  <input type="file" ref={fileInputRef} className="hidden" accept="audio/*" onChange={e => setSelectedFile(e.target.files[0])} />
                </div>
                <textarea
                  className="w-full h-24 bg-[#0f0f0f] rounded-2xl p-4 border border-white/5 text-slate-300 text-sm outline-none"
                  placeholder="Instruções para análise..."
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                />
              </div>
            )}

            {activeTab === 'INSIGHT VISUAL' && (
              <div className="space-y-4">
                <div 
                  onClick={() => imageInputRef.current.click()}
                  className="w-full h-48 border-2 border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-white/5 transition-all group relative overflow-hidden"
                >
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center opacity-5">
                       <Music className="w-24 h-24 rotate-12" />
                    </div>
                  )}
                  <div className="relative z-10 flex flex-col items-center p-4">
                    <Upload className="w-6 h-6 text-slate-500 group-hover:text-orange-500 mb-1" />
                    <span className="text-[10px] font-black text-slate-500 uppercase px-4 text-center truncate w-full">
                      {imageFile ? imageFile.name : 'Carregar Imagem de Referência'}
                    </span>
                    <p className="text-[8px] text-slate-600 mt-1 uppercase font-bold tracking-tighter">JPG, PNG, WEBP</p>
                  </div>
                  <input type="file" ref={imageInputRef} className="hidden" accept="image/*" onChange={e => {
                    const file = e.target.files[0];
                    if (file) {
                      setImageFile(file);
                      const reader = new FileReader();
                      reader.onloadend = () => setImagePreview(reader.result);
                      reader.readAsDataURL(file);
                    }
                  }} />
                </div>
                {imageFile && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); setImageFile(null); setImagePreview(null); }}
                    className="w-full py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-[9px] font-black uppercase rounded-xl transition-all"
                  >
                    Remover Imagem
                  </button>
                )}
                <textarea
                  className="w-full h-20 bg-[#0f0f0f] rounded-2xl p-4 border border-white/5 text-slate-300 text-sm outline-none"
                  placeholder="Descreva o que a imagem deve inspirar..."
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                />
              </div>
            )}

            {activeTab === 'TRILHA SONORA' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-500">
                <div className="grid grid-cols-2 gap-4">
                   {/* UPLOAD VÍDEO */}
                   <div 
                    onClick={() => videoFileInputRef.current.click()}
                    className="h-32 border-2 border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-white/5 transition-all group relative overflow-hidden"
                  >
                    {sceneVideoPreview ? (
                      <video src={sceneVideoPreview} className="absolute inset-0 w-full h-full object-cover opacity-40" />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center opacity-5">
                         <Play className="w-12 h-12 rotate-12" />
                      </div>
                    )}
                    <div className="relative z-10 flex flex-col items-center p-2 text-center">
                      <Upload className="w-5 h-5 text-slate-500 group-hover:text-orange-500 mb-1" />
                      <span className="text-[8px] font-black text-slate-500 uppercase px-2 truncate w-full">
                        {sceneVideoFile ? sceneVideoFile.name : 'Subir Vídeo'}
                      </span>
                    </div>
                    <input type="file" ref={videoFileInputRef} className="hidden" accept="video/*" onChange={e => {
                      const file = e.target.files[0];
                      if (file) {
                        setSceneVideoFile(file);
                        setSceneVideoPreview(URL.createObjectURL(file));
                        setSceneFrames([]); // Limpar frames se subir vídeo
                        setSceneFramePreviews([]);
                      }
                    }} />
                   </div>

                   {/* UPLOAD FRAMES */}
                   <div 
                    onClick={() => framesInputRef.current.click()}
                    className="h-32 border-2 border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-white/5 transition-all group relative overflow-hidden"
                  >
                    <div className="absolute inset-0 flex items-center justify-center opacity-5">
                       <Layers className="w-12 h-12 -rotate-12" />
                    </div>
                    <div className="relative z-10 flex flex-col items-center p-2 text-center">
                      <Upload className="w-5 h-5 text-slate-500 group-hover:text-orange-500 mb-1" />
                      <span className="text-[8px] font-black text-slate-500 uppercase px-2 truncate w-full">
                        {sceneFrames.length > 0 ? `${sceneFrames.length} Frames` : 'Subir Frames'}
                      </span>
                    </div>
                    <input type="file" ref={framesInputRef} className="hidden" accept="image/*" multiple onChange={e => {
                      const files = Array.from(e.target.files);
                      if (files.length > 0) {
                        setSceneFrames(files);
                        const previews = files.map(f => URL.createObjectURL(f));
                        setSceneFramePreviews(previews);
                        setSceneVideoFile(null); // Limpar vídeo se subir frames
                        setSceneVideoPreview(null);
                      }
                    }} />
                   </div>
                </div>

                {/* PREVIEW DE FRAMES */}
                {sceneFramePreviews.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                    {sceneFramePreviews.map((src, i) => (
                      <div key={i} className="flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border border-white/10 shadow-lg">
                        <img src={src} className="w-full h-full object-cover" alt={`Frame ${i}`} />
                      </div>
                    ))}
                  </div>
                )}

                <div>
                   <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Contexto da Cena</label>
                   <textarea
                     className="w-full h-32 bg-[#0f0f0f] rounded-2xl p-4 border border-white/5 text-slate-300 text-sm outline-none resize-none"
                     placeholder="Descreva o que acontece na cena, as emoções e o clima desejado..."
                     value={sceneContext}
                     onChange={(e) => setSceneContext(e.target.value)}
                   />
                </div>
              </div>
            )}
          </div>

          {/* ANALISADOR DE REFERÊNCIA (INGESTÃO) - APENAS NO MODO MANUAL */}
          {activeTab === 'MANUAL' && (
            <div className="space-y-4">
              <div className="p-4 bg-orange-500/5 border border-orange-500/20 rounded-3xl group transition-all hover:bg-orange-500/10">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-[9px] font-black text-orange-500 uppercase tracking-widest block">Analisador de Referência de Áudio</label>
                  {isAnalyzingAudio && <div className="w-3 h-3 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>}
                </div>
                
                <div 
                  onClick={() => analysisFileInputRef.current.click()}
                  className={`w-full py-4 px-4 border-2 border-dashed rounded-2xl flex items-center gap-3 cursor-pointer transition-all ${analysisFile ? 'border-orange-500/50 bg-orange-500/10' : 'border-white/5 hover:bg-white/5'}`}
                >
                  <div className={`p-2 rounded-lg ${analysisFile ? 'bg-orange-500 text-black' : 'bg-white/5 text-slate-500'}`}>
                      <FileAudio className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                      <p className={`text-[10px] font-black uppercase truncate ${analysisFile ? 'text-white' : 'text-slate-500'}`}>
                        {analysisFile ? analysisFile.name : 'Subir Áudio (MP3/WAV)'}
                      </p>
                      <p className="text-[8px] text-slate-600 font-bold uppercase">Maestro irá ler as tags</p>
                  </div>
                  <input type="file" ref={analysisFileInputRef} className="hidden" accept="audio/*" onChange={e => setAnalysisFile(e.target.files[0])} />
                </div>

                {analysisFile && (
                  <button 
                    onClick={analyzeAudioReference}
                    disabled={isAnalyzingAudio}
                    className="w-full mt-3 py-2.5 bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-black text-[10px] font-black uppercase rounded-xl transition-all shadow-lg active:scale-95"
                  >
                    {isAnalyzingAudio ? 'O Maestro está ouvindo...' : 'Configurar Modo Produtor'}
                  </button>
                )}
              </div>

              {/* ANALISADOR DE PARTITURA (PDF/IMAGENS) */}
              <div className="p-4 bg-violet-500/5 border border-violet-500/20 rounded-3xl group transition-all hover:bg-violet-500/10">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-[9px] font-black text-violet-400 uppercase tracking-widest block flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-400"></span>
                    Leitor de Partitura (BETA)
                  </label>
                  {isAnalyzingScore && <div className="w-3 h-3 border-2 border-violet-500 border-t-transparent rounded-full animate-spin"></div>}
                </div>
                
                <div 
                  onClick={() => scoreFileInputRef.current.click()}
                  className={`w-full py-4 px-4 border-2 border-dashed rounded-2xl flex items-center gap-3 cursor-pointer transition-all ${scoreFile ? 'border-violet-500/50 bg-violet-500/10' : 'border-white/5 hover:bg-white/5'}`}
                >
                  <div className={`p-2 rounded-lg ${scoreFile ? 'bg-violet-600 text-white' : 'bg-white/5 text-slate-500'}`}>
                    <Music className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-[10px] font-black uppercase truncate ${scoreFile ? 'text-white' : 'text-slate-500'}`}>
                      {scoreFile ? scoreFile.name : 'Subir Partitura (PDF ou Imagem)'}
                    </p>
                    <p className="text-[8px] text-slate-600 font-bold uppercase">Maestro lerá notas, tom e instrumentos</p>
                  </div>
                  <input 
                    type="file" 
                    ref={scoreFileInputRef} 
                    className="hidden" 
                    accept="application/pdf,image/*" 
                    onChange={e => setScoreFile(e.target.files[0])} 
                  />
                </div>

                {scoreFile && (
                  <button 
                    onClick={analyzeScore}
                    disabled={isAnalyzingScore}
                    className="w-full mt-3 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white disabled:opacity-50 text-[10px] font-black uppercase rounded-xl transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                  >
                    {isAnalyzingScore ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Escaneando partitura...
                      </>
                    ) : 'Escanear Partitura com IA'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* SMART SUGGESTION BADGE */}
          {smartSuggestion && (
            <div className="mb-6 p-4 bg-orange-500/10 border border-orange-500/20 rounded-2xl flex items-center justify-between animate-in zoom-in-95 duration-300">
              <div className="flex flex-col">
                <span className="text-[8px] font-black text-orange-500 uppercase tracking-widest">Sugestão Maestro</span>
                <span className="text-[10px] font-bold text-white uppercase">{smartSuggestion.label}</span>
              </div>
              <button 
                onClick={applySmartSuggestion}
                className="bg-orange-500 hover:bg-orange-400 text-black text-[9px] font-black px-4 py-2 rounded-xl transition-all shadow-lg active:scale-95"
              >
                CONFIGURAR PRO
              </button>
            </div>
          )}


          {/* SELEÇÃO DE MODO DE GERAÇÃO (SISTEMA DE TAGS) */}
          <div className="mb-6 p-4 bg-white/5 border border-white/5 rounded-3xl">
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-3">Modo de Composição</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'basico', label: 'Básico', icon: <Play className="w-3 h-3" /> },
                { id: 'inteligente', label: 'Inteligente', icon: <Sparkles className="w-3 h-3" /> },
                { id: 'minimalista', label: 'Minimalista', icon: <Layers className="w-3 h-3" /> }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setGenerationMode(m.id)}
                  className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border text-[9px] font-black uppercase transition-all ${
                    generationMode === m.id 
                    ? 'bg-orange-500 border-orange-500 text-black shadow-lg shadow-orange-500/20' 
                    : 'bg-black border-white/5 text-slate-500 hover:border-white/20'
                  }`}
                >
                  {m.icon}
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-[8px] text-slate-600 mt-2.5 px-1 italic leading-tight">
              {generationMode === 'basico' && 'Fluxo livre baseado no seu briefing.'}
              {generationMode === 'inteligente' && 'Otimização de tags e hierarquia profissional.'}
              {generationMode === 'minimalista' && 'Foco em pureza, acústico e poucos instrumentos.'}
            </p>
          </div>

          {/* TOGGLE MODO PRO */}


          <div className="bg-[#121212] p-1.5 rounded-2xl border border-white/5 flex gap-1 mb-6 relative overflow-hidden group">
            <div 
              className={`absolute top-1.5 bottom-1.5 w-[calc(50%-4px)] rounded-xl transition-all duration-500 ease-out ${isProMode ? 'left-[calc(50%+2px)] bg-gradient-to-r from-orange-600 to-amber-500' : 'left-1.5 bg-white/10'}`}
            />
            <button 
              onClick={() => setIsProMode(false)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-black uppercase transition-all z-10 ${!isProMode ? 'text-white' : 'text-slate-500'}`}
            >
              Modo Simples
            </button>
            <button 
              onClick={() => setIsProMode(true)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-black uppercase transition-all z-10 ${isProMode ? 'text-black' : 'text-slate-500'}`}
            >
              <Wand2 className={`w-3 h-3 ${isProMode ? 'animate-pulse' : ''}`} />
              Modo Produtor
            </button>
          </div>

          {/* PAINEL PRODUTOR */}
          {isProMode && (
            <div className="space-y-8 mb-8 p-6 bg-orange-500/5 rounded-[32px] border border-orange-500/10 animate-in fade-in slide-in-from-top-4 duration-500 relative overflow-hidden">
               <div className="absolute top-0 right-0 p-4 opacity-5">
                 <Settings2 className="w-20 h-20 rotate-12" />
               </div>

               {/* FUSÃO DE GÊNERO */}
               <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[9px] font-black text-yellow-400 uppercase tracking-widest flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span>
                      Gênero Secundário
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setGenreSelectionTarget('secondary');
                          const el = document.getElementById('genre-explorer-section');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="text-[8px] font-bold text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20 border border-yellow-400/30 px-2 py-0.5 rounded-md transition-all flex items-center gap-1 cursor-pointer"
                        title="Escolher estilos direto no menu"
                      >
                        <Plus className="w-2.5 h-2.5" /> Escolher no Menu
                      </button>
                      <span className="text-[8px] font-bold text-orange-500/50 uppercase">Fusão Híbrida</span>
                    </div>
                  </div>
                  <input 
                    className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl px-4 py-2.5 text-xs outline-none focus:border-yellow-500/50 transition-all text-white placeholder:text-slate-600"
                    placeholder="Ex: Trap, Melodic Pop (ou selecione no menu)..."
                    value={secondaryGenre}
                    onChange={e => setSecondaryGenre(e.target.value)}
                  />
                  {/* Tags/Chips acumulados de gênero secundário */}
                  {secondaryGenresList.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {secondaryGenresList.map((genreItem, idx) => (
                        <span 
                          key={idx} 
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-yellow-400/10 border border-yellow-400/30 text-yellow-300 text-[10px] font-bold animate-in fade-in duration-200"
                        >
                          <span>{genreItem}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSecondaryGenre(genreItem)}
                            className="text-yellow-400/70 hover:text-white ml-0.5 transition-colors p-0.5 rounded cursor-pointer"
                            title={`Remover ${genreItem}`}
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      ))}
                      <button
                        type="button"
                        onClick={() => setSecondaryGenre('')}
                        className="text-[8px] font-bold text-slate-500 hover:text-red-400 underline transition-colors ml-1 cursor-pointer"
                      >
                        Limpar
                      </button>
                    </div>
                  )}
                  <p className="text-[8px] text-slate-600 mt-1.5 italic">Cria uma transição fluida entre estilos musicais distintos. Clique nos estilos no menu para acumular aqui.</p>
               </div>

               {/* ARQUITETO DE INTRODUÇÃO (SUNO RIGID INTRO) */}
               <div className="pt-6 border-t border-white/5 space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-[9px] font-black text-yellow-400 uppercase tracking-widest flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span>
                      Arquiteto de Introdução (Suno Rigid Intro)
                    </label>
                    <span className="text-[8px] font-bold text-orange-500/60 uppercase">Controle de Entrada</span>
                  </div>
                  <p className="text-[8px] text-slate-500 italic -mt-2">
                    Força o Suno a obedecer a abertura da música através de dupla ancoragem (Style + Metatag na Letra).
                  </p>

                  {/* ESTILOS DE INTRODUÇÃO */}
                  <div className="grid grid-cols-2 gap-2">
                    {INTRO_STYLES.map(style => {
                      const isSelected = introStyle === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => setIntroStyle(isSelected ? '' : style.id)}
                          title={`${style.label} — ${style.desc}`}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[62px] relative group ${
                            isSelected 
                              ? 'bg-yellow-400 border-yellow-400 text-black shadow-lg shadow-yellow-400/20 scale-[1.01] ring-2 ring-yellow-400/40' 
                              : 'bg-[#0f0f0f] border-white/5 text-slate-300 hover:border-yellow-400/40 hover:bg-white/[0.02]'
                          }`}
                        >
                          <div className="flex items-start gap-1.5">
                            <span className="text-sm shrink-0 leading-none mt-0.5">{style.icon}</span>
                            <span className={`text-[10px] font-bold leading-tight ${isSelected ? 'text-black font-extrabold' : 'text-slate-200 group-hover:text-yellow-400'}`}>
                              {style.label}
                            </span>
                          </div>
                          <div className={`text-[8px] mt-1.5 leading-snug line-clamp-2 ${isSelected ? 'text-black/85 font-medium' : 'text-slate-500'}`}>
                            {style.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* OPÇÕES ADICIONAIS QUANDO UMA INTRO FOR SELECIONADA */}
                  {introStyle && introStyle !== 'direct_drop' && (
                    <div className="bg-black/30 p-3.5 rounded-2xl border border-yellow-400/10 space-y-3 animate-in fade-in duration-300">
                      {/* INSTRUMENTO LÍDER (Se não for acapella pura) */}
                      {introStyle !== 'acapella' && (
                        <div>
                          <p className="text-[8px] font-black text-yellow-400/80 uppercase tracking-widest mb-1.5">
                            Instrumento Líder da Abertura:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {INTRO_LEAD_INSTRUMENTS.map(inst => (
                              <button
                                key={inst}
                                type="button"
                                onClick={() => setIntroInstrument(introInstrument === inst ? '' : inst)}
                                className={`px-2.5 py-1 rounded-lg text-[8px] font-bold border transition-all cursor-pointer ${
                                  introInstrument === inst
                                    ? 'bg-orange-500 border-orange-500 text-black'
                                    : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                                }`}
                              >
                                {inst}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* ENTRADA SUAVE COMBINADA AO BUILD-UP */}
                      {introStyle === 'buildup' && (
                        <button
                          type="button"
                          onClick={() => setIntroSoftEntry(!introSoftEntry)}
                          className={`w-full py-2 px-3 rounded-xl border text-[9px] font-bold transition-all flex items-center justify-between cursor-pointer ${
                            introSoftEntry
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-amber-500/30 hover:text-white'
                          }`}
                        >
                          <span>⏳ Combinar com Entrada Suave (Fade-In gradual)</span>
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${introSoftEntry ? 'bg-amber-400 text-black' : 'bg-white/5 text-slate-500'}`}>
                            {introSoftEntry ? 'Ativo' : 'Off'}
                          </span>
                        </button>
                      )}

                      {/* DURAÇÃO DA INTRO */}
                      <div>
                        <p className="text-[8px] font-black text-yellow-400/80 uppercase tracking-widest mb-1.5">
                          Duração / Compassos da Intro:
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {INTRO_DURATIONS.map(dur => (
                            <button
                              key={dur.id}
                              type="button"
                              onClick={() => setIntroDuration(dur.id)}
                              className={`py-1.5 px-2 rounded-lg text-[8px] font-bold border transition-all text-center cursor-pointer ${
                                introDuration === dur.id
                                  ? 'bg-yellow-400 border-yellow-400 text-black shadow'
                                  : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:bg-white/5'
                              }`}
                            >
                              <div>{dur.label}</div>
                              <div className={`text-[6.5px] opacity-60 ${introDuration === dur.id ? 'text-black' : 'text-slate-500'}`}>
                                {dur.desc}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* FRASE / SFX / DETALHE PERSONALIZADO */}
                      {(introStyle === 'spoken' || introStyle === 'sfx_soundscape' || introStyle === 'acapella') && (
                        <div>
                          <p className="text-[8px] font-black text-yellow-400/80 uppercase tracking-widest mb-1">
                            {introStyle === 'spoken' ? 'Frase / Fala Inicial:' : introStyle === 'sfx_soundscape' ? 'Descrição do Efeito / Ambiência:' : 'Frase de Abertura Acapella:'}
                          </p>
                          <input
                            type="text"
                            value={introCustomText}
                            onChange={(e) => setIntroCustomText(e.target.value)}
                            placeholder={
                              introStyle === 'spoken' 
                                ? 'Ex: "1, 2, 3, vai...", "Bem-vindos ao espetáculo...", "Yeah, check this out..."' 
                                : introStyle === 'sfx_soundscape'
                                ? 'Ex: Som de chuva distante e trovão, ruído de vinil lofi, passos na água...'
                                : 'Ex: "Oh yeah...", vocalise suave, harmonia solo...'
                            }
                            className="w-full bg-[#0f0f0f] border border-white/10 rounded-xl px-3 py-2 text-[10px] text-white outline-none focus:border-yellow-400/50 transition-all placeholder:text-slate-600"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {introStyle && (() => {
                    const selectedObj = INTRO_STYLES.find(s => s.id === introStyle);
                    if (!selectedObj) return null;
                    return (
                      <div className="p-3 bg-yellow-400/10 border border-yellow-400/30 rounded-2xl flex items-start justify-between gap-2.5 animate-in fade-in duration-200">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <span className="text-xl shrink-0 mt-0.5">{selectedObj.icon}</span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[9px] font-black uppercase tracking-wider text-yellow-400">
                                Intro Ativa:
                              </span>
                              <span className="text-[10px] font-bold text-white truncate">
                                {selectedObj.label}
                              </span>
                            </div>
                            <p className="text-[8.5px] text-slate-300 mt-0.5 leading-snug">
                              {selectedObj.desc}
                            </p>
                            {(introInstrument || introDuration || introCustomText) && (
                              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                {introInstrument && (
                                  <span className="text-[7.5px] font-bold bg-orange-500/20 text-orange-300 border border-orange-500/30 px-1.5 py-0.5 rounded">
                                    Líder: {introInstrument}
                                  </span>
                                )}
                                {introDuration && (
                                  <span className="text-[7.5px] font-bold bg-yellow-400/20 text-yellow-300 border border-yellow-400/30 px-1.5 py-0.5 rounded">
                                    {INTRO_DURATIONS.find(d => d.id === introDuration)?.label}
                                  </span>
                                )}
                                {introCustomText && (
                                  <span className="text-[7.5px] font-bold bg-white/10 text-slate-200 px-1.5 py-0.5 rounded truncate max-w-[160px]" title={introCustomText}>
                                    "{introCustomText}"
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIntroStyle('');
                            setIntroInstrument('');
                            setIntroCustomText('');
                          }}
                          className="text-[8px] font-bold text-slate-400 hover:text-red-400 underline transition-colors cursor-pointer shrink-0 ml-1"
                        >
                          Limpar
                        </button>
                      </div>
                    );
                  })()}
               </div>

               {/* DNA VOCAL */}
               <div className="pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-[9px] font-black text-yellow-400 uppercase tracking-widest flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span>
                      DNA Vocal (Arquétipo)
                    </label>
                    <span className="text-[8px] font-bold text-orange-500/50 uppercase">Textura Visual</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {VOCAL_ARCHETYPES.map(arc => (
                      <button 
                        key={arc.id}
                        type="button"
                        onClick={() => setVocalArchetype(vocalArchetype === arc.id ? '' : arc.id)}
                        className={`p-2 rounded-xl border text-[9px] font-bold text-left transition-all ${vocalArchetype === arc.id ? 'bg-orange-500 border-orange-500 text-black shadow-lg shadow-orange-500/20' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-orange-500/30'}`}
                      >
                        <div className="truncate">{arc.label}</div>
                        <div className={`text-[7px] mt-0.5 opacity-60 ${vocalArchetype === arc.id ? 'text-black' : 'text-slate-500'}`}>{arc.desc}</div>
                      </button>
                    ))}
                  </div>

               {/* REFINAMENTO DE VOZ */}
               <div className="space-y-4 pt-6 border-t border-white/5">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-[9px] font-black text-yellow-400 uppercase tracking-widest flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span>
                      Refinamento de Voz
                    </label>
                    <span className="text-[8px] font-bold text-orange-500/50 uppercase">Timbre & Textura</span>
                  </div>

                  {/* TIMBRE (TONE) */}
                  <div className="bg-black/20 p-3 rounded-2xl border border-white/5">
                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-2">Timbre (Pitch)</p>
                    <div className="flex gap-1.5">
                      {VOCAL_TONES.map(t => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setVocalTone(t.id)}
                          className={`flex-1 py-1.5 rounded-lg text-[9px] font-bold transition-all border ${vocalTone === t.id ? 'bg-orange-500 border-orange-500 text-black shadow-lg shadow-orange-500/20' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-orange-500/30'}`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* TEXTURAS (TEXTURES) - MULTI SELECTION */}
                  <div className="bg-black/20 p-3 rounded-2xl border border-white/5">
                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-2">Texturas (Múltipla Escolha)</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {VOCAL_TEXTURES.map(t => {
                        const isSelected = vocalTextures.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              if (isSelected) setVocalTextures(vocalTextures.filter(id => id !== t.id));
                              else setVocalTextures([...vocalTextures, t.id]);
                            }}
                            className={`py-1.5 px-2 rounded-lg text-[9px] font-bold transition-all border ${isSelected ? 'bg-white border-white text-black shadow-md' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-white/20'}`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* IDIOMA VOCAL EXPLÍCITO */}
                  <div className="bg-black/20 p-3 rounded-2xl border border-white/5">
                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-2">Idioma do Vocal</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'auto', label: 'Automático (Briefing)' },
                        { id: 'pt-br', label: 'Português (BR)' },
                        { id: 'en', label: 'Inglês (EN)' },
                        { id: 'instrumental', label: 'Sem Voz (Instrumental)' }
                      ].map(lang => (
                        <button
                          key={lang.id}
                          type="button"
                          onClick={() => setVocalLanguage(lang.id)}
                          className={`py-1.5 px-2 rounded-lg text-[8.5px] font-bold transition-all border cursor-pointer ${
                            vocalLanguage === lang.id
                              ? 'bg-orange-500 border-orange-500 text-black shadow-sm'
                              : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-white/20'
                          }`}
                        >
                          {lang.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

               {/* ATMOSFERA AO VIVO */}
               <div className="pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-[9px] font-black text-yellow-400 uppercase tracking-widest flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span>
                      Atmosfera ao Vivo
                    </label>
                    <span className="text-[8px] font-bold text-orange-500/50 uppercase">Ambiente & Acústica</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {LIVE_ENVIRONMENTS.map(env => (
                      <button 
                        key={env.id}
                        type="button"
                        onClick={() => setSelectedLiveEnv(selectedLiveEnv === env.id ? '' : env.id)}
                        className={`p-2.5 rounded-xl border text-[9px] font-bold text-left transition-all flex flex-col gap-1 ${selectedLiveEnv === env.id ? 'bg-orange-500 border-orange-500 text-black shadow-lg shadow-orange-500/20' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-orange-500/30'}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{env.icon}</span>
                          <span className="truncate uppercase tracking-tighter">{env.label}</span>
                        </div>
                        <div className={`text-[7px] leading-tight opacity-60 ${selectedLiveEnv === env.id ? 'text-black' : 'text-slate-500'}`}>{env.desc}</div>
                      </button>
                    ))}
                  </div>
               </div>
                </div>


               {/* SISTEMA DE ESTRUTURA MUSICAL */}
               <div className="pt-4 border-t border-white/5">
                  <button 
                    type="button"
                    onClick={() => setShowStructureSystem(!showStructureSystem)}
                    className="w-full flex items-center justify-between p-4 bg-black/40 border border-white/5 rounded-2xl hover:bg-orange-500/10 hover:border-orange-500/30 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <Music className="w-5 h-5 text-orange-500" />
                      <div className="text-left">
                        <span className="block text-[10px] font-black text-slate-300 uppercase tracking-widest group-hover:text-orange-500 transition-colors">Sistema de Estrutura Musical (Maestro)</span>
                        <span className="block text-[8px] text-slate-500 mt-0.5">BPM, Compasso, Escalas, Acordes, Groove e mais</span>
                      </div>
                    </div>
                    {showStructureSystem ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                  </button>

                  <div className={`transition-all duration-300 overflow-hidden ${showStructureSystem ? 'max-h-[1200px] opacity-100 mt-3' : 'max-h-0 opacity-0'}`}>
                    <div className="bg-black/40 p-5 rounded-2xl border border-white/5 grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* LADO ESQUERDO */}
                      <div className="space-y-6">
                        {/* BPM */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <p className="text-[9px] font-black tracking-[0.2em] text-yellow-400 uppercase flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span>
                              Andamento (BPM)
                            </p>
                            {exactBpm && (
                              <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500 text-black shadow-sm">
                                🔒 Travado: {exactBpm} BPM
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col gap-2">
                            {BPM_RANGES.map(b => (
                              <button key={b.id} type="button" onClick={() => setSelectedBpm(selectedBpm === b.label ? '' : b.label)} className={`py-2 px-3 rounded-xl border text-[9px] font-bold transition-all flex items-center justify-between ${selectedBpm === b.label ? (exactBpm ? 'bg-orange-500/25 text-orange-300 border-orange-500 ring-1 ring-orange-500/50' : 'bg-orange-500 text-black border-orange-500 shadow-md shadow-orange-500/20') : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-orange-500/30 hover:text-white'}`}>
                                <span>{b.label}</span>
                                {selectedBpm === b.label && exactBpm && <span className="text-[7.5px] uppercase font-black text-amber-300">Faixa ativa</span>}
                              </button>
                            ))}
                            <div className="mt-1 relative">
                              <input
                                type="number"
                                min="40"
                                max="240"
                                placeholder="🔒 Travar BPM exato (ex: 98)"
                                value={exactBpm}
                                onChange={(e) => setExactBpm(e.target.value)}
                                className={`w-full rounded-xl px-3 py-2 text-[10px] font-bold text-white outline-none placeholder:text-slate-500 transition-all ${
                                  exactBpm
                                    ? 'bg-amber-500/15 border-2 border-amber-400 pr-8'
                                    : 'bg-[#0f0f0f] border border-white/10 focus:border-orange-500'
                                }`}
                              />
                              {exactBpm && (
                                <button
                                  type="button"
                                  onClick={() => setExactBpm('')}
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-300 hover:text-white"
                                  title="Destravar BPM exato"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* COMPASSO */}
                        <div>
                          <p className="text-[9px] font-black tracking-[0.2em] text-yellow-400 mb-3 uppercase flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span>
                            Compasso
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {TIME_SIGNATURES.map(t => (
                              <button key={t} type="button" onClick={() => setTimeSignature(t)} className={`py-2 px-4 rounded-xl border text-[9px] font-bold transition-all ${timeSignature === t ? 'bg-white text-black border-white shadow-md' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-white/30 hover:text-white'}`}>
                                {t}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* TOM */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <p className="text-[9px] font-black tracking-[0.2em] text-yellow-400 uppercase flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span> Tom (Key) & Modo
                            </p>
                            {musicalKey && (
                              <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500 text-black shadow-sm">
                                🔒 Travado: {musicalKey} {keyMode}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {MUSICAL_KEYS.map(k => (
                              <button key={k} type="button" onClick={() => setMusicalKey(musicalKey === k ? '' : k)} className={`w-9 h-9 rounded-xl border flex items-center justify-center text-[10px] font-black transition-all ${musicalKey === k ? 'bg-orange-500 text-black border-orange-500 shadow-md shadow-orange-500/20' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-orange-500/30 hover:text-white'}`}>
                                {k}
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => setKeyMode('MAIOR')} className={`flex-1 py-2 rounded-lg border text-[9px] font-black transition-all ${keyMode === 'MAIOR' ? 'bg-orange-500 text-black border-orange-400 shadow-md shadow-orange-500/20' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:text-white'}`}>MAIOR</button>
                            <button type="button" onClick={() => setKeyMode('MENOR')} className={`flex-1 py-2 rounded-lg border text-[9px] font-black transition-all ${keyMode === 'MENOR' ? 'bg-orange-500 text-black border-orange-400 shadow-md shadow-orange-500/20' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:text-white'}`}>MENOR</button>
                          </div>
                        </div>
                      </div>

                      {/* LADO DIREITO */}
                      <div className="space-y-6">
                        {/* ESCALAS */}
                        <div>
                          <p className="text-[9px] font-black tracking-[0.2em] text-yellow-400 mb-3 uppercase flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span> Escalas
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {SCALES.map(s => (
                              <button key={s} type="button" onClick={() => setScale(scale === s ? '' : s)} className={`py-1.5 px-3 rounded-xl border text-[8px] font-bold transition-all ${scale === s ? 'bg-white text-black border-white shadow-sm' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-white/30 hover:text-white'}`}>
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* PROGRESSÕES */}
                        <div>
                          <div className="flex flex-wrap items-center justify-between mb-3 gap-3">
                            <p className="text-[9px] font-black tracking-[0.2em] text-yellow-400 uppercase flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50 flex-shrink-0"></span> Progressões de Acordes
                            </p>
                            <button type="button" onClick={handleMagicGenerator} className="flex-1 min-w-fit flex items-center justify-center gap-1.5 px-3 py-2 bg-[#121212] border border-orange-500/20 text-orange-500 rounded-lg text-[8px] font-black hover:bg-orange-500 hover:text-black transition-all shadow-md active:scale-95">
                              <Sparkles className="w-2.5 h-2.5 flex-shrink-0" /> GERADOR MÁGICO
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {CHORD_PROGRESSIONS.map(p => (
                              <button key={p.id} type="button" onClick={() => setChordProgression(chordProgression === p.label ? '' : p.label)} className={`py-1.5 px-3 rounded-xl border text-[8px] font-bold transition-all ${chordProgression === p.label ? 'bg-white text-black border-white shadow-sm' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-white/30 hover:text-white'}`}>
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* GROOVE / FEEL */}
                        <div>
                          <p className="text-[9px] font-black tracking-[0.2em] text-yellow-400 mb-3 uppercase flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span> Groove / Feel
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {GROOVES.map(g => (
                              <button key={g} type="button" onClick={() => setGroove(groove === g ? '' : g)} className={`py-1.5 px-3 rounded-xl border text-[8px] font-bold transition-all ${groove === g ? 'bg-white text-black border-white shadow-sm' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-white/30 hover:text-white'}`}>
                                {g}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* EMOÇÃO MUSICAL */}
                        <div>
                          <p className="text-[9px] font-black tracking-[0.2em] text-yellow-400 mb-3 uppercase flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span> Emoção Musical
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {EMOTIONS.map(e => (
                              <button key={e} type="button" onClick={() => setEmotion(emotion === e ? '' : e)} className={`py-1.5 px-3 rounded-xl border text-[8px] font-bold transition-all ${emotion === e ? 'bg-white text-black border-white shadow-sm' : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-white/30 hover:text-white'}`}>
                                {e}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Tags Selecionadas */}
                  {!showStructureSystem && (exactBpm || selectedBpm || musicalKey || scale || chordProgression || groove || emotion) && (
                    <div className="flex flex-wrap gap-1.5 mt-3 p-3 bg-black/20 rounded-xl border border-white/5">
                      {exactBpm && <span className="text-[8px] font-black px-2 py-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-lg flex items-center gap-1.5">
                        🔒 {exactBpm} BPM (Travado)
                        <button onClick={() => setExactBpm('')} className="hover:text-red-400 opacity-70 hover:opacity-100 transition-all"><X className="w-3 h-3"/></button>
                      </span>}
                      {selectedBpm && <span className="text-[8px] font-bold px-2 py-1.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 rounded-lg flex items-center gap-1.5">
                        {selectedBpm}
                        <button onClick={() => setSelectedBpm('')} className="hover:text-red-400 opacity-60 hover:opacity-100 transition-all"><X className="w-3 h-3"/></button>
                      </span>}
                      {musicalKey && <span className="text-[8px] font-black px-2 py-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-lg flex items-center gap-1.5">
                        🔒 Tom: {musicalKey} {keyMode}
                        <button onClick={() => setMusicalKey('')} className="hover:text-red-400 opacity-70 hover:opacity-100 transition-all"><X className="w-3 h-3"/></button>
                      </span>}
                      {scale && <span className="text-[8px] font-bold px-2 py-1.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 rounded-lg flex items-center gap-1.5">
                        Escala: {scale}
                        <button onClick={() => setScale('')} className="hover:text-red-400 opacity-60 hover:opacity-100 transition-all"><X className="w-3 h-3"/></button>
                      </span>}
                      {chordProgression && <span className="text-[8px] font-bold px-2 py-1.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 rounded-lg flex items-center gap-1.5">
                        {chordProgression}
                        <button onClick={() => setChordProgression('')} className="hover:text-red-400 opacity-60 hover:opacity-100 transition-all"><X className="w-3 h-3"/></button>
                      </span>}
                      {groove && <span className="text-[8px] font-bold px-2 py-1.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 rounded-lg flex items-center gap-1.5">
                        {groove}
                        <button onClick={() => setGroove('')} className="hover:text-red-400 opacity-60 hover:opacity-100 transition-all"><X className="w-3 h-3"/></button>
                      </span>}
                      {emotion && <span className="text-[8px] font-bold px-2 py-1.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 rounded-lg flex items-center gap-1.5">
                        {emotion}
                        <button onClick={() => setEmotion('')} className="hover:text-red-400 opacity-60 hover:opacity-100 transition-all"><X className="w-3 h-3"/></button>
                      </span>}
                      {selectedLiveEnv && <span className="text-[8px] font-bold px-2 py-1.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 rounded-lg flex items-center gap-1.5">
                        {LIVE_ENVIRONMENTS.find(e => e.id === selectedLiveEnv)?.label}
                        <button onClick={() => setSelectedLiveEnv('')} className="hover:text-red-400 opacity-60 hover:opacity-100 transition-all"><X className="w-3 h-3"/></button>
                      </span>}
                    </div>
                  )}
               </div>

                {/* HARMONIA (MVP TEXTO - SUNO FREE) */}
                <div className="pt-4 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => setShowHarmonySection(!showHarmonySection)}
                    className="w-full flex items-center justify-between p-4 bg-black/40 border border-white/5 rounded-2xl hover:bg-orange-500/10 hover:border-orange-500/30 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <Layers className="w-5 h-5 text-orange-500" />
                      <div className="text-left">
                        <span className="block text-[10px] font-black text-slate-300 uppercase tracking-widest group-hover:text-orange-500 transition-colors">Harmonia (Acordes por Seção)</span>
                        <span className="block text-[8px] text-slate-500 mt-0.5">Opcional • Direção harmônica em texto para Suno Free</span>
                      </div>
                    </div>
                    {showHarmonySection ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                  </button>

                  {showHarmonySection && (
                    <div className="mt-3 bg-black/40 p-5 rounded-2xl border border-white/5 space-y-4 animate-in fade-in duration-300">
                      <p className="text-[9.5px] text-slate-300 bg-orange-500/10 border border-orange-500/20 rounded-xl p-3 leading-relaxed">
                        Os acordes entram no prompt como direção harmônica. O Suno tende a seguir o clima e o tom, mas pode variar os acordes exatos entre gerações.
                      </p>

                      {/* BOTÕES RÁPIDOS DO TOM TRAVADO */}
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[8.5px] font-black uppercase tracking-widest text-yellow-400">
                            Acordes rápidos {musicalKey ? `(${musicalKey} ${keyMode})` : '(sem tom travado)'}
                          </span>
                          <span className="text-[8px] text-slate-500">
                            Insere em: <strong className="text-orange-400">{HARMONY_SECTIONS.find(s => s.id === activeHarmonySection)?.label}</strong>
                          </span>
                        </div>
                        {musicalKey ? (
                          <div className="flex flex-wrap gap-1.5">
                            {getDiatonicChordsForKey(musicalKey, keyMode).map(chord => (
                              <button
                                key={chord}
                                type="button"
                                onClick={() => {
                                  setHarmonyBySection(prev => {
                                    const current = parseHarmonyChords(prev[activeHarmonySection]);
                                    return { ...prev, [activeHarmonySection]: [...current, chord].join(' - ') };
                                  });
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#0f0f0f] border border-white/10 hover:bg-orange-500 hover:border-orange-500 hover:text-black text-[10px] font-bold text-slate-200 transition-all cursor-pointer"
                              >
                                {chord}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[9px] text-slate-500 italic">
                            Trave um Tom no Sistema de Estrutura Musical acima para ver os acordes rápidos do tom.
                          </p>
                        )}
                      </div>

                      {/* CAMPOS POR SEÇÃO */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {HARMONY_SECTIONS.map(sec => {
                          const rawVal = harmonyBySection[sec.id] || '';
                          const chords = parseHarmonyChords(rawVal);
                          const formatted = chords.join(' - ');
                          const outOfKey = musicalKey ? getOutOfKeyChords(chords, musicalKey, keyMode) : [];
                          const isActive = activeHarmonySection === sec.id;
                          return (
                            <div key={sec.id} className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <label className={`text-[9px] font-black uppercase tracking-wider ${isActive ? 'text-orange-400' : 'text-slate-400'}`}>
                                  {sec.label}
                                </label>
                                {formatted && (
                                  <button
                                    type="button"
                                    onClick={() => setHarmonyBySection(prev => ({ ...prev, [sec.id]: '' }))}
                                    className="text-[8px] text-slate-500 hover:text-red-400 cursor-pointer"
                                  >
                                    Limpar
                                  </button>
                                )}
                              </div>
                              <input
                                type="text"
                                value={rawVal}
                                onFocus={() => setActiveHarmonySection(sec.id)}
                                onChange={(e) => setHarmonyBySection(prev => ({ ...prev, [sec.id]: e.target.value }))}
                                onBlur={() => {
                                  if (rawVal.trim()) {
                                    setHarmonyBySection(prev => ({ ...prev, [sec.id]: formatHarmonyDisplay(rawVal) }));
                                  }
                                }}
                                placeholder="Ex: A Bm G"
                                className={`w-full bg-[#0f0f0f] border rounded-xl px-3 py-2 text-xs text-white outline-none transition-all font-mono placeholder:text-slate-600 ${
                                  outOfKey.length > 0
                                    ? 'border-amber-400/70 focus:border-amber-400'
                                    : isActive
                                      ? 'border-orange-500/70'
                                      : 'border-white/10 focus:border-orange-500/50'
                                }`}
                              />
                              {formatted && formatted !== rawVal.trim() && (
                                <p className="text-[8.5px] text-slate-400 font-mono">→ {formatted}</p>
                              )}
                              {outOfKey.length > 0 && (
                                <p className="text-[8.5px] text-amber-300">
                                  ⚠️ Fora de {musicalKey} {keyMode}: {outOfKey.join(', ')}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {!showHarmonySection && HARMONY_SECTIONS.some(s => formatHarmonyDisplay(harmonyBySection[s.id])) && (
                    <div className="flex flex-wrap gap-1.5 mt-3 p-3 bg-black/20 rounded-xl border border-white/5">
                      {HARMONY_SECTIONS.map(sec => {
                        const fmt = formatHarmonyDisplay(harmonyBySection[sec.id]);
                        if (!fmt) return null;
                        return (
                          <span key={sec.id} className="text-[8.5px] font-bold px-2 py-1 bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded-lg flex items-center gap-1.5">
                            <span>{sec.label}: {fmt}</span>
                            <button type="button" onClick={() => setHarmonyBySection(prev => ({ ...prev, [sec.id]: '' }))} className="hover:text-red-400">
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* ORQUESTRADOR AVANÇADO */}
                <div className="pt-4 border-t border-white/5 space-y-3">
                  {/* BANNER ATIVO GUITAR RIG PRO */}
                  {activeGuitarRig && (
                    <div className="flex items-center justify-between gap-2.5 p-3 bg-gradient-to-r from-orange-500/15 via-amber-500/10 to-black/80 border border-orange-500/30 rounded-2xl animate-in fade-in duration-300 w-full overflow-hidden">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="text-lg shrink-0">🎸</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-black uppercase tracking-wider text-orange-400 truncate">Guitar Rig Ativo</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse shrink-0"></span>
                          </div>
                          <span 
                            className="text-[10px] text-slate-200 font-bold block truncate w-full"
                            title={activeGuitarRig.displaySummary || activeGuitarRig.presetName || 'Cadeia Customizada'}
                          >
                            {activeGuitarRig.displaySummary || activeGuitarRig.presetName || 'Cadeia Customizada'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowGuitarRigModal(true)}
                          className="px-2.5 py-1 bg-orange-500 hover:bg-orange-400 text-black font-black text-[9px] uppercase rounded-lg transition-all shadow-sm shrink-0 whitespace-nowrap cursor-pointer active:scale-95"
                        >
                          Ajustar
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveGuitarRig(null)}
                          className="p-1 text-slate-400 hover:text-red-400 transition-colors shrink-0 cursor-pointer"
                          title="Desativar Rig de Guitarra"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* BANNER ATIVO ACOUSTIC GUITAR STUDIO */}
                  {activeAcousticRig && (
                    <div className="flex items-center justify-between gap-2.5 p-3 bg-gradient-to-r from-amber-500/20 via-orange-500/10 to-black/80 border border-amber-500/40 rounded-2xl animate-in fade-in duration-300 w-full overflow-hidden shadow-lg shadow-amber-500/5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="text-lg shrink-0">🎸</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-black uppercase tracking-wider text-amber-400 truncate">Violão de Aço Ativo</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0"></span>
                          </div>
                          <span 
                            className="text-[10px] text-slate-200 font-bold block truncate w-full"
                            title={activeAcousticRig.displaySummary || activeAcousticRig.presetName || 'Cadeia Acústica Personalizada'}
                          >
                            {activeAcousticRig.displaySummary || activeAcousticRig.presetName || 'Cadeia Acústica Personalizada'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowAcousticGuitarModal(true)}
                          className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-black font-black text-[9px] uppercase rounded-lg transition-all shadow-sm shrink-0 whitespace-nowrap cursor-pointer active:scale-95"
                        >
                          Ajustar
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveAcousticRig(null)}
                          className="p-1 text-slate-400 hover:text-red-400 transition-colors shrink-0 cursor-pointer"
                          title="Desativar Violão de Aço"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* BANNER ATIVO KEYBOARD STUDIO */}
                  {activeKeyboardRig && (
                    <div className="flex items-center justify-between gap-2.5 p-3 bg-gradient-to-r from-cyan-500/20 via-blue-500/10 to-black/80 border border-cyan-500/40 rounded-2xl animate-in fade-in duration-300 w-full overflow-hidden shadow-lg shadow-cyan-500/5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="text-lg shrink-0">🎹</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-black uppercase tracking-wider text-cyan-400 truncate">Teclado / Synth Ativo</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shrink-0"></span>
                          </div>
                          <span 
                            className="text-[10px] text-slate-200 font-bold block truncate w-full"
                            title={activeKeyboardRig.displaySummary || activeKeyboardRig.presetName || 'Cadeia de Teclado Personalizada'}
                          >
                            {activeKeyboardRig.displaySummary || activeKeyboardRig.presetName || 'Cadeia de Teclado Personalizada'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowKeyboardStudioModal(true)}
                          className="px-2.5 py-1 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-[9px] uppercase rounded-lg transition-all shadow-sm shrink-0 whitespace-nowrap cursor-pointer active:scale-95"
                        >
                          Ajustar
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveKeyboardRig(null)}
                          className="p-1 text-slate-400 hover:text-red-400 transition-colors shrink-0 cursor-pointer"
                          title="Desativar Teclado"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                  <button 
                    type="button"
                    onClick={() => setShowOrchestrator(!showOrchestrator)}
                    className="w-full flex items-center justify-between p-4 bg-black/40 border border-white/5 rounded-2xl hover:bg-orange-500/10 hover:border-orange-500/30 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <Wand2 className="w-5 h-5 text-orange-500" />
                      <div className="text-left">
                        <span className="block text-[10px] font-black text-slate-300 uppercase tracking-widest group-hover:text-orange-500 transition-colors">Orquestrador de Instrumentos & Técnicas</span>
                        <span className="block text-[8px] text-slate-500 mt-0.5">Explore violões, guitarras, teclados, efeitos e dezenas de percussões</span>
                      </div>
                    </div>
                    {showOrchestrator ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowGuitarRigModal(true)}
                    className="p-3.5 bg-gradient-to-br from-orange-500/20 to-amber-600/10 border border-orange-500/30 hover:border-orange-500 text-orange-400 hover:text-white rounded-2xl transition-all flex flex-col items-center justify-center shrink-0 group"
                    title="Abrir Laboratório de Guitarras e Pedais"
                  >
                    <span className="text-base group-hover:scale-110 transition-transform">🎸</span>
                    <span className="text-[7px] font-black uppercase tracking-tighter mt-0.5 text-orange-300">Rig PRO</span>
                  </button>
                </div>

                  <div className={`transition-all duration-300 overflow-hidden ${showOrchestrator ? 'max-h-[680px] opacity-100 mt-3' : 'max-h-0 opacity-0'}`}>
                    <div className="space-y-4 max-h-[540px] overflow-y-auto pr-2 custom-scrollbar bg-black/40 p-5 rounded-2xl border border-white/5">
                      <div className="relative sticky top-0 z-10 bg-[#0d0d0d] pb-2">
                        <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
                        <input
                          type="text"
                          value={orchestratorSearch}
                          onChange={(e) => setOrchestratorSearch(e.target.value)}
                          placeholder="Buscar instrumento ou sinônimo (ex: tambourine, shout backing vocals, kit acústico)..."
                          className="w-full bg-black/80 border border-white/10 rounded-xl py-2 pl-9 pr-8 text-[10px] text-white outline-none focus:border-orange-500/50 placeholder:text-slate-500"
                        />
                        {orchestratorSearch && (
                          <button
                            type="button"
                            onClick={() => setOrchestratorSearch('')}
                            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {ADVANCED_INSTRUMENTS.map(group => {
                        const q = orchestratorSearch.trim().toLowerCase();
                        const visibleItems = q
                          ? group.items.filter(item =>
                              item.name.toLowerCase().includes(q) ||
                              (item.aliases && item.aliases.toLowerCase().includes(q))
                            )
                          : group.items;
                        if (visibleItems.length === 0) return null;
                        return (
                        <div key={group.label} className="mb-2">
                          <p className="text-[9px] font-black tracking-[0.2em] text-yellow-400 mb-3 uppercase flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400/50"></span>
                            {group.label}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {visibleItems.map(item => {
                              const isSelected = selectedInstruments.includes(item.name);
                              const isAcousticSteel = item.name === 'Violão Aço' || item.name === 'Violão 12 Cordas';
                              const isAcousticRigActive = isAcousticSteel && activeAcousticRig;

                              const KEYBOARD_STUDIO_INSTRUMENTS = [
                                'Piano Acústico', 'Piano de Cauda', 'Piano Elétrico (Rhodes)', 
                                'Wurlitzer', 'Órgão Hammond', 'Órgão de Tubos', 'Clavinete', 
                                'Synth Lead', 'Synth Pad', 'Synth Bass', 'FM Synth'
                              ];
                              const isKeyboardStudioInst = KEYBOARD_STUDIO_INSTRUMENTS.includes(item.name);
                              const isKeyboardRigActive = isKeyboardStudioInst && activeKeyboardRig && (activeKeyboardRig.targetInstrumentName === item.name);

                              return (
                                <div key={item.name} className="flex items-center gap-1">
                                  <button 
                                    type="button"
                                    onClick={() => {
                                      if (isSelected) {
                                        setSelectedInstruments(selectedInstruments.filter(i => i !== item.name));
                                        if (isKeyboardRigActive) {
                                          setActiveKeyboardRig(null);
                                        }
                                      } else {
                                        setSelectedInstruments([...selectedInstruments, item.name]);
                                        if (isAcousticSteel && !activeAcousticRig) {
                                          rigAppliedRef.current = false;
                                          setPendingModalInst(item.name);
                                          setShowAcousticGuitarModal(true);
                                        } else if (isKeyboardStudioInst && !activeKeyboardRig) {
                                          const instId = getDefaultInstrumentForOrchestratorName(item.name);
                                          rigAppliedRef.current = false;
                                          setPendingModalInst(item.name);
                                          setKeyboardModalInitialInst(instId);
                                          setShowKeyboardStudioModal(true);
                                        }
                                      }
                                    }}
                                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[9px] font-bold transition-all cursor-pointer ${
                                      isKeyboardRigActive
                                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-black border-cyan-400 shadow-md shadow-cyan-500/30 ring-1 ring-cyan-300'
                                        : isAcousticRigActive
                                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black border-amber-400 shadow-md shadow-amber-500/30 ring-1 ring-amber-300'
                                          : isSelected 
                                            ? 'bg-orange-500 text-black border-orange-500 shadow-md shadow-orange-500/20' 
                                            : 'bg-[#0f0f0f] border-white/5 text-slate-400 hover:border-orange-500/30 hover:text-white'
                                    }`}
                                  >
                                    <span className="text-xs">{item.icon}</span>
                                    <span>{item.name}</span>
                                    {(isAcousticRigActive || isKeyboardRigActive) && (
                                      <span className="w-1.5 h-1.5 rounded-full bg-black animate-ping ml-0.5"></span>
                                    )}
                                  </button>

                                  {/* BOTÃO PRO PARA ABRIR O LABORATÓRIO DE VIOLÃO DE AÇO */}
                                  {isAcousticSteel && (
                                    <button
                                      type="button"
                                      onClick={() => setShowAcousticGuitarModal(true)}
                                      className={`px-2 py-2 rounded-xl border transition-all text-[8px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                                        activeAcousticRig
                                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 hover:bg-amber-500 hover:text-black'
                                          : 'bg-white/5 border-white/10 text-amber-400/80 hover:bg-amber-500/20 hover:text-amber-300'
                                      }`}
                                      title="Abrir Laboratório de Violão de Aço PRO (Modelagem de Estúdio)"
                                    >
                                      <span>PRO</span>
                                      <Sliders className="w-2.5 h-2.5" />
                                    </button>
                                  )}

                                  {/* BOTÃO PRO PARA ABRIR O LABORATÓRIO DE TECLADOS & SYNTHS */}
                                  {isKeyboardStudioInst && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const instId = isKeyboardRigActive && activeKeyboardRig?.instrumentId 
                                          ? activeKeyboardRig.instrumentId 
                                          : getDefaultInstrumentForOrchestratorName(item.name);
                                        setKeyboardModalInitialInst(instId);
                                        setShowKeyboardStudioModal(true);
                                      }}
                                      className={`px-2 py-2 rounded-xl border transition-all text-[8px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                                        isKeyboardRigActive
                                          ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 hover:bg-cyan-500 hover:text-black'
                                          : 'bg-white/5 border-white/10 text-cyan-400/80 hover:bg-cyan-500/20 hover:text-cyan-300'
                                      }`}
                                      title={`Abrir Laboratório de ${item.name} PRO`}
                                    >
                                      <span>PRO</span>
                                      <Sliders className="w-2.5 h-2.5" />
                                    </button>
                                  )}

                                  {isProMode && (
                                    <button 
                                      onClick={() => insertTag(item, group.label.includes('SFX') ? 'sfx' : 'structural')}
                                      className="p-2 bg-white/5 hover:bg-orange-500 hover:text-black rounded-xl border border-white/5 transition-all cursor-pointer"
                                      title="Inserir na Letra"
                                    >
                                      <ArrowRight className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  </div>
                  
                  {/* Tags Selecionadas */}
                  {!showOrchestrator && selectedInstruments.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3 p-3 bg-black/20 rounded-xl border border-white/5">
                      {selectedInstruments.map(inst => (
                        <span key={inst} className="text-[9px] font-bold px-2 py-1.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 rounded-lg flex items-center gap-1.5">
                          {inst}
                          <button onClick={() => setSelectedInstruments(selectedInstruments.filter(i => i !== inst))} className="hover:text-red-400 opacity-60 hover:opacity-100 transition-all">
                            <X className="w-3 h-3"/>
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* BIBLIOTECA DE TAGS SUNO (SISTEMA DO USUÁRIO) */}
                <div className="pt-4 border-t border-white/5">
                  <button 
                    type="button"
                    onClick={() => setShowTagLibrary(!showTagLibrary)}
                    className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-orange-600/10 to-amber-500/10 border border-orange-500/20 rounded-2xl hover:bg-orange-500/20 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <Search className="w-5 h-5 text-orange-500" />
                      <div className="text-left">
                        <span className="block text-[10px] font-black text-white uppercase tracking-widest group-hover:text-orange-400 transition-colors">Biblioteca de Tags Suno (350+)</span>
                        <span className="block text-[8px] text-orange-500/50 mt-0.5">Explore Gêneros, Vocais, Moods e Produção</span>
                      </div>
                    </div>
                    {showTagLibrary ? <ChevronUp className="w-4 h-4 text-orange-500" /> : <ChevronDown className="w-4 h-4 text-orange-500" />}
                  </button>

                  {showTagLibrary && (
                    <div className="animate-in slide-in-from-top-2 duration-300 mt-3">
                      <div className="bg-black/60 p-5 rounded-2xl border border-orange-500/10 space-y-6">
                        
                        {/* Busca Interna de Tags */}
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500" />
                          <input 
                            type="text"
                            placeholder="Buscar tag específica..."
                            className="w-full bg-black/40 border border-white/5 rounded-xl py-2 pl-8 pr-4 text-[10px] outline-none focus:border-orange-500/50"
                            value={searchTagTerm}
                            onChange={(e) => setSearchTagTerm(e.target.value)}
                          />
                        </div>

                        <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                          {Object.entries(tagsData).map(([category, tags]) => {
                            const filteredTags = tags.filter(t => t.toLowerCase().includes(searchTagTerm.toLowerCase()));
                            if (filteredTags.length === 0) return null;

                            return (
                              <div key={category}>
                                <p className="text-[8px] font-black text-orange-500/70 uppercase tracking-widest mb-2 flex items-center gap-2">
                                  <span className="w-1 h-1 rounded-full bg-orange-500"></span>
                                  {category.replace('_', ' ')}
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {filteredTags.map(tag => {
                                    const isSelected = selectedLibraryTags.includes(tag);
                                    return (
                                      <button
                                        key={tag}
                                        type="button"
                                        onClick={() => {
                                          if (isSelected) setSelectedLibraryTags(selectedLibraryTags.filter(t => t !== tag));
                                          else setSelectedLibraryTags([...selectedLibraryTags, tag]);
                                        }}
                                        className={`px-2 py-1.5 rounded-lg border text-[9px] font-bold transition-all ${
                                          isSelected 
                                          ? 'bg-orange-500 border-orange-500 text-black shadow-md' 
                                          : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/20 hover:text-white'
                                        }`}
                                      >
                                        {tag}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Visualização de Tags Selecionadas da Biblioteca */}
                  {selectedLibraryTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3 p-3 bg-orange-500/5 rounded-xl border border-orange-500/10">
                      {selectedLibraryTags.map(tag => (
                        <span key={tag} className="text-[8px] font-black px-2 py-1.5 bg-orange-500 text-black rounded-lg flex items-center gap-1.5 shadow-sm">
                          {tag.toUpperCase()}
                          <button onClick={() => setSelectedLibraryTags(selectedLibraryTags.filter(t => t !== tag))} className="hover:scale-110 transition-transform">
                            <X className="w-3 h-3"/>
                          </button>
                        </span>
                      ))}
                      <button 
                        type="button"
                        onClick={() => setSelectedLibraryTags([])}
                        className="text-[8px] font-black text-slate-500 hover:text-red-500 uppercase ml-auto"
                      >
                        Limpar Tudo
                      </button>
                    </div>
                  )}
                </div>


               {/* FILTRO DE EXCLUSÃO INTELIGENTE (SUNO EXCLUDE ENGINE) */}
               <div className="p-3.5 bg-gradient-to-b from-red-950/25 to-black/70 rounded-2xl border border-red-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      <label className="text-[9px] font-black text-red-400 uppercase tracking-wider">
                        Filtro de Exclusão (Anti-Token)
                      </label>
                    </div>
                    <span className="text-[8px] font-bold px-2 py-0.5 rounded bg-red-500/10 text-red-300 border border-red-500/20">
                      {selectedExclusionChips.length} ativos
                    </span>
                  </div>

                  {/* SELETOR DE PLANO DO SUNO (FREE vs PRO) */}
                  <div className="flex items-center gap-1.5 p-1 bg-black/60 rounded-xl border border-white/5">
                    <button
                      type="button"
                      onClick={() => setSunoTier('free')}
                      className={`flex-1 py-1.5 px-2 rounded-lg text-[9px] font-black uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        sunoTier === 'free'
                          ? 'bg-amber-500 text-black shadow-sm'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                      title="Suno Free / V6 mini: Não possui caixa Exclude Styles. O Maestro injeta antíteses no Style e na Letra."
                    >
                      <span>🎁</span>
                      <span>Suno Free / Mini</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSunoTier('pro')}
                      className={`flex-1 py-1.5 px-2 rounded-lg text-[9px] font-black uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        sunoTier === 'pro'
                          ? 'bg-red-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                      title="Suno Pro / Premier: Possui caixa oficial Exclude Styles. O Maestro gera a lista de tokens para colar."
                    >
                      <span>💎</span>
                      <span>Suno Pro (Exclude)</span>
                    </button>
                  </div>

                  <p className="text-[8.5px] text-slate-400 leading-snug">
                    {sunoTier === 'free' ? (
                      <>
                        <strong className="text-amber-400">Modo Suno Free ativo:</strong> Como a versão gratuita não tem a caixa <em>"Exclude Styles"</em>, o Maestro injeta termos como <code className="text-amber-300 font-mono">drumless</code> no estilo e tags <code className="text-amber-300 font-mono">[Style: ...]</code> no topo da letra.
                      </>
                    ) : (
                      <>
                        <strong className="text-red-400">Modo Suno Pro ativo:</strong> O Maestro gera a lista pura de tokens negativos para você copiar e colar diretamente no campo oficial <em>"Exclude Styles"</em> do Suno.
                      </>
                    )}
                  </p>

                  {/* Chips de Exclusão Rápida */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {SUNO_EXCLUSION_CHIPS.map((chip) => {
                      const isSelected = selectedExclusionChips.includes(chip.id);
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => toggleExclusionChip(chip.id)}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-1.5 group ${
                            isSelected
                              ? 'bg-red-500/20 border-red-500 text-white shadow-sm ring-1 ring-red-500/50'
                              : 'bg-black/50 border-white/5 text-slate-400 hover:border-red-500/30 hover:text-white'
                          }`}
                          title={chip.desc}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs shrink-0">{chip.icon}</span>
                            <span className="text-[9px] font-bold truncate">
                              {chip.label}
                            </span>
                          </div>
                          <span className={`w-3.5 h-3.5 rounded-md border flex items-center justify-center shrink-0 text-[8px] font-black ${
                            isSelected ? 'bg-red-500 border-red-500 text-black' : 'border-white/20'
                          }`}>
                            {isSelected ? '✓' : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Exclusão Textual Extra */}
                  <div className="pt-1.5 border-t border-white/5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[8px] font-bold text-slate-400 uppercase">
                        Exclusões Extras por Texto:
                      </span>
                      {(selectedExclusionChips.length > 0 || negativePrompt) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedExclusionChips([]);
                            setNegativePrompt('');
                          }}
                          className="text-[7.5px] font-bold text-red-400 hover:text-red-300 uppercase cursor-pointer"
                        >
                          Limpar Filtros
                        </button>
                      )}
                    </div>
                    <input 
                      className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white outline-none focus:border-red-500/50 transition-all font-mono"
                      placeholder="Ex: screaming, trumpet, accordion..."
                      value={negativePrompt}
                      onChange={e => setNegativePrompt(e.target.value)}
                    />
                    <div className="text-[7.5px] text-slate-500 mt-1 flex items-center gap-1 font-mono truncate">
                      <span>➔ Exclude Styles:</span>
                      <span className="text-red-300/80 truncate">
                        {getComputedExcludeStyles() || 'Nenhum token ativo'}
                      </span>
                    </div>
                  </div>
               </div>
            </div>
          )}

          {/* AVISOS DE CONFLITO & RESUMO ANTES DE GERAR */}
          {detectedConflicts.length > 0 && (
            <div className="mb-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 space-y-3 animate-in fade-in duration-300">
              <div className="flex items-center gap-2 text-amber-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="text-[10px] font-black uppercase tracking-wider">
                  {detectedConflicts.length} Conflito(s) Detectado(s) — Escolha qual manda:
                </span>
              </div>
              <div className="space-y-2.5">
                {detectedConflicts.map(conflict => (
                  <div key={conflict.id} className="bg-black/50 p-3 rounded-xl border border-amber-500/20 space-y-2">
                    <p className="text-[10px] font-bold text-white">{conflict.title}</p>
                    <p className="text-[9px] text-slate-400 leading-snug">{conflict.detail}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {conflict.actions.map((act, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={act.onResolve}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black text-[9px] font-bold transition-all cursor-pointer border border-amber-500/30"
                        >
                          {act.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setDismissedConflicts(prev => [...prev, conflict.signature])}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white text-[9px] font-bold transition-all cursor-pointer border border-white/10"
                      >
                        Manter assim
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {appliedSummaryItems.length > 0 && (
            <div className="mb-4 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
              <span className="text-[8.5px] font-black uppercase tracking-widest text-slate-400 block">
                O que será aplicado nesta geração:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {appliedSummaryItems.map((item, idx) => {
                  const sourceTone =
                    item.source === 'Manual' ? 'bg-orange-500/20 text-orange-300' :
                    item.source === 'Referência' ? 'bg-violet-500/20 text-violet-300' :
                    item.source === 'Padrão' ? 'bg-slate-700/60 text-slate-300' :
                    'bg-sky-500/15 text-sky-300';
                  const hasLongList = Array.isArray(item.fullList) && item.fullList.length > 4;
                  const displayVal = hasLongList && !expandAppliedInstruments
                    ? `${item.fullList.slice(0, 4).join(', ')} (+${item.fullList.length - 4})`
                    : item.value;
                  return (
                    <span key={idx} className="text-[9px] bg-black/50 border border-white/10 px-2 py-1 rounded-lg text-slate-300 inline-flex items-center flex-wrap gap-1.5">
                      <strong className="text-orange-400">{item.label}:</strong>
                      <span>{displayVal}</span>
                      {item.source && (
                        <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded ${sourceTone}`}>
                          {item.source}
                        </span>
                      )}
                      {hasLongList && (
                        <button
                          type="button"
                          onClick={() => setExpandAppliedInstruments(!expandAppliedInstruments)}
                          className="text-[8px] font-bold text-amber-300 underline hover:text-white cursor-pointer"
                        >
                          {expandAppliedInstruments ? 'Recolher' : 'Ver todos'}
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <button 
            onClick={generateMusicConcept}
            disabled={isGenerating}
            className={`w-full font-black py-5 rounded-full transition-all uppercase text-xs tracking-widest disabled:opacity-50 active:scale-95 shadow-xl ${isProMode ? 'bg-gradient-to-r from-orange-600 to-amber-500 text-black hover:shadow-orange-500/20' : 'bg-white text-black hover:bg-orange-500 shadow-white/5'}`}
          >
            {isGenerating ? 'A Processar...' : (isProMode ? '⚡ Gerar como Produtor' : 'Convocar o Maestro')}
          </button>
        </section>

        {/* ESTÚDIO VIRTUAL (DIREITA) */}
        <section className="lg:col-span-8">
          {isGenerating ? (
            <div className="bg-[#161616]/50 rounded-[40px] p-8 border border-white/5 flex flex-col items-center justify-center min-h-[500px] text-center animate-in fade-in duration-500">
               <div className="w-48 h-48 relative flex items-center justify-center mb-10">
                  <div className="absolute inset-0 border-8 border-orange-500/10 rounded-full"></div>
                  <div 
                    className="absolute inset-0 border-8 border-orange-500 rounded-full border-t-transparent animate-spin"
                    style={{ animationDuration: '2s' }}
                  ></div>
                  <div className="flex flex-col items-center">
                    <div className="text-4xl font-black text-white">{Math.round(progress)}%</div>
                    <div className="text-[10px] text-orange-500 font-bold tracking-widest">{generationTimer}s</div>
                  </div>
               </div>
               <div className="w-full max-w-sm bg-white/5 h-1.5 rounded-full overflow-hidden mb-6">
                  <div 
                    className="bg-gradient-to-r from-amber-400 to-orange-600 h-full transition-all duration-500 ease-out"
                    style={{ width: `${progress}%` }}
                  ></div>
               </div>
               <h3 className="text-white text-sm font-black uppercase tracking-[0.3em] mb-2">
                 O Maestro está a Elaborar...
               </h3>
               <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">
                 A analisar DNA Sonoro e Estrutura
               </p>
            </div>
          ) : maestroAnalysis ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-700">
              {/* BARRA DE AÇÕES RÁPIDAS */}
              <div className="flex flex-wrap gap-3 mb-4">
                <button 
                  onClick={() => setIsComparisonMode(!isComparisonMode)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-[10px] font-black uppercase transition-all ${isComparisonMode ? 'bg-orange-500 text-black' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
                >
                  <Split className="w-3 h-3" />
                  {isComparisonMode ? 'Modo Comparação On' : 'Comparar rascunhos'}
                </button>
                <div className="h-8 w-[1px] bg-white/10 mx-2 hidden md:block"></div>
                <button 
                  onClick={() => generateMusicConcept('energetic')}
                  className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/5 text-slate-400 hover:bg-orange-500 hover:text-black text-[10px] font-black uppercase transition-all"
                >
                  <Activity className="w-3 h-3" /> + Energia
                </button>
                <button 
                  onClick={() => generateMusicConcept('slow')}
                  className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/5 text-slate-400 hover:bg-orange-500 hover:text-black text-[10px] font-black uppercase transition-all"
                >
                   <RotateCcw className="w-3 h-3" /> + Calmo
                </button>
              </div>

              {/* LAYOUT COMPARATIVO LADO A LADO COM DIFF */}
              <div className={`grid gap-6 ${isComparisonMode && promptA ? 'grid-cols-1 xl:grid-cols-2 items-start' : 'grid-cols-1'}`}>
                
                {/* PROMPT A (COMPARATIVO COMPLETO LADO A LADO) */}
                {isComparisonMode && promptA && (() => {
                  const wordsA = String(renderSafe(promptA.final_prompt)).split(/(\s+)/);
                  const wordsBSet = new Set(String(renderSafe(maestroAnalysis.final_prompt)).toLowerCase().split(/\s+/).filter(Boolean));
                  return (
                    <div className="space-y-4">
                      <div className="bg-[#161616] p-6 rounded-[40px] border border-white/10 shadow-xl space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Rascunho Anterior (A)</span>
                          <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400">
                            <span className="px-2 py-0.5 rounded bg-white/5">{renderSafe(promptA.genre)}</span>
                            <span className="px-2 py-0.5 rounded bg-white/5">{renderSafe(promptA.bpm)} BPM</span>
                            <span className="px-2 py-0.5 rounded bg-white/5">{renderSafe(promptA.key)}</span>
                          </div>
                        </div>

                        <div className="bg-black/60 p-5 rounded-2xl font-mono text-xs text-slate-200 leading-relaxed whitespace-pre-wrap border border-white/5">
                          {wordsA.map((token, idx) => {
                            if (/^\s+$/.test(token)) return token;
                            const clean = token.toLowerCase().replace(/[.,;:!?]/g, '');
                            const removedInB = clean && !wordsBSet.has(clean);
                            return (
                              <span key={idx} className={removedInB ? 'bg-red-500/25 text-red-200 px-0.5 rounded line-through decoration-red-400/70' : ''}>
                                {token}
                              </span>
                            );
                          })}
                        </div>

                        {promptA.style_tags && (
                          <div className="bg-black/40 p-3.5 rounded-xl border border-white/5">
                            <span className="text-[8px] font-black uppercase text-slate-500 block mb-1">Style Tags (A)</span>
                            <p className="text-[10px] text-slate-300 italic">{renderSafe(promptA.style_tags)}</p>
                          </div>
                        )}

                        <button onClick={() => setMaestroAnalysis(promptA)} className="w-full py-2.5 bg-white/10 rounded-xl text-[9px] font-black uppercase hover:bg-orange-500 hover:text-black transition-all cursor-pointer">
                          Restaurar Rascunho A
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* PROMPT ATUAL (B OU PRINCIPAL) */}
                <div className="space-y-6">
                  {/* RESUMO: O QUE FOI APLICADO */}
                  {(maestroAnalysis.applied_summary?.length > 0 || appliedSummaryItems.length > 0) && (
                    <div className="bg-[#161616] border border-white/10 p-4 rounded-3xl space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
                          <Check className="w-3 h-3" /> O que foi aplicado nesta geração
                        </span>
                        {maestroAnalysis.applied_conflicts?.length > 0 && (
                          <span className="text-[8px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            ⚠️ Gerado com {maestroAnalysis.applied_conflicts.length} conflito(s)
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(maestroAnalysis.applied_summary || appliedSummaryItems).map((item, idx) => {
                          const sourceTone =
                            item.source === 'Manual' ? 'bg-orange-500/20 text-orange-300' :
                            item.source === 'Referência' ? 'bg-violet-500/20 text-violet-300' :
                            item.source === 'Padrão' ? 'bg-slate-700/60 text-slate-300' :
                            'bg-sky-500/15 text-sky-300';
                          const hasLongList = Array.isArray(item.fullList) && item.fullList.length > 4;
                          const displayVal = hasLongList && !expandAppliedInstruments
                            ? `${item.fullList.slice(0, 4).join(', ')} (+${item.fullList.length - 4})`
                            : item.value;
                          return (
                            <span key={idx} className="text-[9px] bg-black/50 border border-white/10 px-2.5 py-1 rounded-lg text-slate-300 inline-flex items-center flex-wrap gap-1.5">
                              <strong className="text-orange-400">{item.label}:</strong>
                              <span>{displayVal}</span>
                              {item.source && (
                                <span className={`text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded ${sourceTone}`}>
                                  {item.source}
                                </span>
                              )}
                              {hasLongList && (
                                <button
                                  type="button"
                                  onClick={() => setExpandAppliedInstruments(!expandAppliedInstruments)}
                                  className="text-[8px] font-bold text-amber-300 underline hover:text-white cursor-pointer"
                                >
                                  {expandAppliedInstruments ? 'Recolher' : 'Ver todos'}
                                </button>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* METADADOS */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      ['Gênero', maestroAnalysis.genre],
                      ['BPM', maestroAnalysis.bpm],
                      ['Escala', maestroAnalysis.key],
                      ['Status', 'Pronto']
                    ].map(([l, v], i) => (
                      <div key={i} className="bg-[#161616] p-5 rounded-3xl border border-white/5 shadow-lg">
                        <span className="text-[9px] text-slate-500 font-black uppercase block mb-1 tracking-widest">{l}</span>
                        <p className="text-white text-sm font-bold truncate">{renderSafe(v)}</p>
                      </div>
                    ))}
                  </div>

                  {/* ANÁLISE E VEREDITO */}
                  <div className="bg-orange-500/5 border border-orange-500/10 p-8 rounded-[40px] relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-orange-500 opacity-50" />
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="text-[10px] font-black text-orange-500 uppercase flex items-center gap-2 tracking-widest">
                        <History className="w-3 h-3" /> {isComparisonMode ? 'Veredito do Maestro' : 'Análise de Estilo'}
                      </h4>
                      {isComparisonMode && (
                        <span className="bg-orange-500 text-black text-[8px] font-black px-2 py-1 rounded-md animate-bounce">MELHOR OPÇÃO</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-300 italic leading-relaxed group-hover:text-white transition-colors duration-500">
                      "{renderSafe(maestroAnalysis.style_analysis)}"
                    </p>
                    {maestroAnalysis.production_tips && (
                      <div className="mt-4 pt-4 border-t border-white/5">
                        <p className="text-[9px] font-bold text-orange-500/40 uppercase mb-2">Dica de Produção:</p>
                        <p className="text-[11px] text-slate-400">{renderSafe(maestroAnalysis.production_tips)}</p>
                      </div>
                    )}
                  </div>

                  {/* MASTER PROMPT */}
                  <div className="bg-white rounded-[40px] p-8 text-black shadow-2xl relative overflow-hidden">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[10px] font-black uppercase opacity-50 tracking-widest">Prompt de Audio IA</span>
                        {(() => {
                          const len = String(renderSafe(maestroAnalysis.final_prompt)).length;
                          const over = len > 1000;
                          return (
                            <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${over ? 'bg-red-100 text-red-700' : 'bg-black/5 text-slate-600'}`}>
                              {len}/1000 chars
                            </span>
                          );
                        })()}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button onClick={saveToLibrary} className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl font-black text-[10px] uppercase transition-all shadow-md active:scale-95 ${saveSuccess ? 'bg-green-100 text-green-700' : 'bg-orange-500 text-black hover:bg-black hover:text-orange-500'}`}>
                          {saveSuccess ? <><CheckCheck className="w-4 h-4" /> Guardado!</> : <><Save className="w-4 h-4" /> Guardar</>}
                        </button>
                        <button onClick={() => copyPrompt(maestroAnalysis.final_prompt)} className="flex items-center gap-2 bg-black text-white px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase hover:bg-slate-800 transition-all shadow-lg active:scale-95">
                          {copySuccess ? <><CheckCheck className="w-4 h-4 text-green-400" /> Copiado!</> : <><CopyIcon className="w-4 h-4" /> Copiar Prompt</>}
                        </button>
                        <button onClick={copySunoBundle} className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase transition-all shadow-lg active:scale-95 ${sunoBundleCopied ? 'bg-emerald-600 text-white' : 'bg-gradient-to-r from-orange-600 to-amber-500 text-black hover:opacity-90'}`}>
                          {sunoBundleCopied ? <><CheckCheck className="w-4 h-4" /> Pacote Suno Copiado!</> : <><Sparkles className="w-4 h-4" /> Copiar Tudo p/ Suno</>}
                        </button>
                      </div>
                    </div>
                    <div className="bg-black/5 p-6 rounded-2xl font-mono text-xs select-all whitespace-pre-wrap leading-relaxed shadow-inner border border-black/5 mb-4">
                      {isComparisonMode && promptA ? (() => {
                        const wordsASet = new Set(String(renderSafe(promptA.final_prompt)).toLowerCase().split(/\s+/).filter(Boolean));
                        return String(renderSafe(maestroAnalysis.final_prompt)).split(/(\s+)/).map((token, idx) => {
                          if (/^\s+$/.test(token)) return token;
                          const clean = token.toLowerCase().replace(/[.,;:!?]/g, '');
                          const addedInB = clean && !wordsASet.has(clean);
                          return (
                            <span key={idx} className={addedInB ? 'bg-emerald-500/25 text-emerald-950 font-bold px-0.5 rounded' : ''}>
                              {token}
                            </span>
                          );
                        });
                      })() : renderSafe(maestroAnalysis.final_prompt)}
                    </div>
                    {maestroAnalysis.final_prompt_pt && (
                      <div className="bg-slate-100 p-4 rounded-2xl border border-slate-200 mb-6">
                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                          Tradução em Português (Conferência)
                        </span>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {renderSafe(maestroAnalysis.final_prompt_pt)}
                        </p>
                      </div>
                    )}

                    {/* ESTRUTURA MUSICAL (SE HOUVER) */}
                    {maestroAnalysis.musical_structure && (
                      <div className="space-y-4 pt-6 border-t border-black/5">
                         <div className="flex items-center justify-between">
                           <h5 className="text-[10px] font-black uppercase opacity-40">Estrutura da Composição</h5>
                           <button 
                             type="button"
                             onClick={copyFullStructure}
                             className="text-[9px] font-black text-orange-600 hover:text-black uppercase flex items-center gap-1.5 bg-orange-100/80 hover:bg-orange-200 px-3 py-1.5 rounded-xl transition-all cursor-pointer shadow-sm active:scale-95"
                             title="Copia toda a estrutura formatada pronta para a caixa Lyrics do Suno"
                           >
                             <CopyIcon className="w-3.5 h-3.5" /> Copiar Estrutura Completa p/ Letra
                           </button>
                         </div>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {Object.entries(maestroAnalysis.musical_structure)
                              .filter(([section, text]) => text !== null && text !== undefined && text !== '')
                              .map(([section, text]) => (
                               <div key={section} className="bg-black/5 p-4 rounded-2xl relative group">
                                  <span className="text-[8px] font-black text-orange-600 uppercase mb-1 block tracking-widest">{section}</span>
                                  <p className="text-[10px] text-slate-700 leading-normal whitespace-pre-wrap">{renderSafe(text)}</p>
                                  <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                    <button onClick={() => insertIntoLyrics(section, Array.isArray(text) ? text.join('\n\n') : text)} className="p-1.5 bg-orange-500 rounded-lg text-black hover:bg-black hover:text-orange-500 transition-all shadow-md" title="Inserir na Letra">
                                      <ArrowRight className="w-3 h-3" />
                                    </button>
                                    <button onClick={() => copyPrompt(Array.isArray(text) ? text.join('\n\n') : `[${section}]\n[${text}]`)} className="p-1.5 bg-white/80 rounded-lg hover:bg-orange-500 hover:text-white transition-all shadow-md" title="Copiar Seção">
                                      <CopyIcon className="w-3 h-3 text-slate-700 hover:text-white" />
                                    </button>
                                  </div>
                               </div>
                            ))}
                         </div>
                      </div>
                    )}

                    {maestroAnalysis.style_tags && (
                      <div className="mt-6 pt-6 border-t border-black/5">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[9px] font-black uppercase opacity-40 tracking-widest">Suno / Udio Style Tags</span>
                            {(() => {
                              const tagLen = String(renderSafe(maestroAnalysis.style_tags)).length;
                              const overLimit = tagLen > 120;
                              return (
                                <>
                                  <span className={`text-[8.5px] font-mono font-bold px-2 py-0.5 rounded-full ${overLimit ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                                    {tagLen}/120 chars{overLimit ? ' (acima do ideal)' : ''}
                                  </span>
                                  {overLimit && (
                                    <button
                                      type="button"
                                      onClick={() => setMaestroAnalysis(prev => prev ? { ...prev, style_tags: shortenStyleTags(prev.style_tags, prev, 120) } : prev)}
                                      className="text-[8.5px] font-black uppercase bg-red-600 hover:bg-black text-white px-2.5 py-0.5 rounded-full transition-all cursor-pointer"
                                    >
                                      Encurtar tags (≤120)
                                    </button>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                          <button onClick={() => copyPrompt(maestroAnalysis.style_tags)} className="text-[9px] font-black text-orange-600 uppercase hover:underline">
                            {copySuccess ? 'Copiado!' : 'Copiar Tags'}
                          </button>
                        </div>
                        <div className="bg-orange-50 p-4 rounded-xl text-[10px] font-bold text-orange-800 border border-orange-100 italic">
                          {renderSafe(maestroAnalysis.style_tags)}
                        </div>
                      </div>
                    )}

                    {/* CONTROLE DE EXCLUSÃO SUNO: FREE vs PRO */}
                    {sunoTier === 'free' ? (
                      /* BANNER OTIMIZADO PARA SUNO FREE */
                      (selectedExclusionChips.length > 0 || negativePrompt || maestroAnalysis.exclude_styles) && (
                        <div className="mt-6 pt-6 border-t border-black/5">
                          <div className="p-4 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-transparent border border-amber-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                            <div className="flex items-start gap-2.5">
                              <span className="text-xl shrink-0 mt-0.5">🎁</span>
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">
                                    Otimizado para Suno Free / V6 Mini
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[8px] font-bold border border-amber-500/30">
                                    Sem Caixa Exclude
                                  </span>
                                </div>
                                <p className="text-[8.5px] text-slate-300 leading-relaxed">
                                  Como a versão gratuita não possui a caixa <em>"Exclude Styles"</em>, o Maestro injetou termos de antítese consagrados (ex: <code className="text-amber-300 font-mono">drumless</code>) diretamente no <strong>Style Prompt</strong> acima e comandos <code className="text-amber-300 font-mono">[Style: Drumless...]</code> nas <strong>Metatags da Letra</strong> abaixo!
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSunoTier('pro')}
                              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-[8.5px] font-bold uppercase transition-all shrink-0 cursor-pointer self-start sm:self-auto border border-white/10"
                              title="Clique aqui se você usa o Suno Pro e tem a caixa Exclude Styles"
                            >
                              Mudar p/ Suno Pro 💎
                            </button>
                          </div>
                        </div>
                      )
                    ) : (
                      /* CAIXA DEDICADA SUNO EXCLUDE STYLES (PROMPT NEGATIVO OFICIAL SUNO PRO) */
                      getComputedExcludeStyles() && (
                        <div className="mt-6 pt-6 border-t border-black/5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                              <span className="text-[9px] font-black uppercase text-red-600 tracking-widest">
                                Suno Exclude Styles (Prompt Negativo Oficial)
                              </span>
                              <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 text-[8px] font-bold">
                                Cole na caixa "Exclude Styles" do Suno Pro
                              </span>
                            </div>
                            <button 
                              type="button"
                              onClick={() => handleCopyExcludeStyles(getComputedExcludeStyles())} 
                              className="px-3 py-1.5 bg-red-600 hover:bg-black text-white rounded-xl text-[9px] font-black uppercase transition-all shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95 self-start sm:self-auto"
                            >
                              {excludeStylesCopied ? <><CheckCheck className="w-3.5 h-3.5 text-green-300" /> Copiado p/ Suno!</> : <><CopyIcon className="w-3.5 h-3.5" /> Copiar Exclude Styles</>}
                            </button>
                          </div>
                          <div className="bg-red-50/90 p-4 rounded-2xl text-[10.5px] font-mono font-bold text-red-900 border border-red-200 select-all leading-relaxed shadow-inner">
                            {renderSafe(getComputedExcludeStyles())}
                          </div>
                          <p className="text-[8px] text-slate-500 mt-1.5 leading-normal">
                            💡 <strong>Por que funciona:</strong> No Suno Pro, cole este texto no campo <em>"Exclude Styles"</em>. O Maestro já eliminou a palavra "no" para garantir que a IA não gere bateria ou instrumentos por engano!
                          </p>
                        </div>
                      )
                    )}

                    {/* MONTADOR DE LETRAS */}
                    <div className="mt-8 pt-6 border-t-2 border-orange-500/20">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
                        <div>
                          <h4 className="text-xs font-black uppercase flex items-center gap-2 text-black">
                            <FileAudio className="w-4 h-4 text-orange-500" />
                            Montador de Letras Automático
                          </h4>
                          <p className="text-[10px] text-slate-500 mt-1">
                            Cole sua letra aqui. Clique nos botões <span className="inline-flex bg-orange-500 text-black px-1 py-0.5 rounded text-[8px] mx-1"><ArrowRight className="w-2 h-2" /></span> na estrutura acima para injetar as tags direto na letra.
                          </p>
                        </div>
                        <button onClick={() => copyPrompt(customLyrics)} className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-xl text-[10px] font-black uppercase hover:bg-orange-500 hover:text-black transition-all whitespace-nowrap active:scale-95 shadow-lg">
                          {copySuccess ? <><CheckCheck className="w-3 h-3 text-green-400" /> Copiado Tudo!</> : <><CopyIcon className="w-3 h-3" /> Copiar Letra Completa</>}
                        </button>
                      </div>

                      {/* QUICK TAGS (Apenas no Modo Produtor) */}
                      {isProMode && (
                        <div className="flex flex-wrap gap-2 mb-4 animate-in fade-in slide-in-from-top-2 duration-300">
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest self-center mr-2">Tags Rápidas:</span>
                          {[
                            { label: 'Sem Bateria (Drumless)', tag: 'Intro: Solo Acoustic, Drumless' },
                            { label: 'Percussão Zero', tag: 'Verse: Intimate, Percussion-free' },
                            { label: 'Intro Rígida (Instrumental)', tag: 'Intro: Instrumental only, 8 bars' },
                            { label: 'Intro Falada', tag: 'Spoken Intro: "..."' },
                            { label: 'Contagem (1, 2, 3, 4)', tag: 'Count-in: 1, 2, 3, 4 - Drop' },
                            { label: 'Acapella Start', tag: 'Intro: Pure Solo Acapella' },
                            { label: 'Direto ao Drop (Sem Intro)', tag: 'No Intro - Immediate Drop' },
                            { label: 'Intro', tag: 'Intro' },
                            { label: 'Verso', tag: 'Verse' },
                            { label: 'Refrão', tag: 'Chorus' },
                            { label: 'Ponte', tag: 'Bridge' },
                            { label: 'Solo', tag: 'Guitar Solo' },
                            { label: 'Final', tag: 'Outro' }
                          ].map(t => (
                            <button 
                              key={t.tag}
                              onClick={() => insertTag(t.tag)}
                              className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-[9px] font-bold text-slate-400 hover:bg-orange-500 hover:text-black hover:border-orange-500 transition-all active:scale-95"
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      )}
                      
                      <div className="relative group">
                        <textarea
                          ref={lyricsTextareaRef}
                          value={customLyrics}
                          onChange={(e) => setCustomLyrics(e.target.value)}
                          placeholder="[Intro]&#10;Cole o começo da sua letra aqui...&#10;&#10;(Em seguida, clique em algum card da [Estrutura da Composição] logo acima para injetar as instruções musicais automaticamente na posição do cursor.)"
                          className="w-full h-80 bg-[#f5f5f5] text-slate-800 border border-slate-200 rounded-3xl p-6 text-sm outline-none resize-y focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all shadow-inner leading-relaxed font-medium"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#161616]/50 rounded-[40px] p-8 border border-dashed border-white/10 flex flex-col items-center justify-center min-h-[500px] text-center animate-in fade-in duration-700">
              <div className="mb-10 relative">
                <Settings2 className="w-16 h-16 opacity-10 animate-[spin_10s_linear_infinite]" />
                <div className="absolute inset-0 flex items-center justify-center">
                   <Activity className="w-6 h-6 text-orange-500 opacity-20" />
                </div>
              </div>
              <h3 className="text-orange-500/50 text-xs font-black uppercase tracking-[0.3em] mb-4">
                Estúdio Virtual Ativo
              </h3>
              {(activeTab === 'MANUAL' || activeTab === 'INFLUÊNCIA') ? (
                <div id="genre-explorer-section" className="w-full max-w-4xl px-2 flex flex-col items-center">
                  <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mb-3 text-center">
                    {activeTab === 'INFLUÊNCIA'
                      ? 'Combine a influência do artista com um gênero por categoria ou pesquise pelo nome:'
                      : 'Explore os gêneros disponíveis por categoria ou pesquise pelo nome:'}
                  </p>

                  {/* SELETOR DE DESTINO DO CLIQUE (PRINCIPAL OU SECUNDÁRIO) */}
                  <div className="flex items-center justify-center gap-2 mb-4 bg-black/40 p-1.5 rounded-2xl border border-white/5 w-full max-w-md">
                    <button
                      type="button"
                      onClick={() => setGenreSelectionTarget('primary')}
                      className={`flex-1 py-2 px-3 rounded-xl text-[10px] font-black uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        genreSelectionTarget === 'primary'
                          ? 'bg-orange-500 text-black shadow-lg shadow-orange-500/20'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <span>🎯 Gênero Principal</span>
                      {baseGenre && (
                        <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-bold ${
                          genreSelectionTarget === 'primary' ? 'bg-black/20 text-black' : 'bg-orange-500/20 text-orange-400'
                        }`}>
                          1
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setGenreSelectionTarget('secondary')}
                      className={`flex-1 py-2 px-3 rounded-xl text-[10px] font-black uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        genreSelectionTarget === 'secondary'
                          ? 'bg-yellow-400 text-black shadow-lg shadow-yellow-400/20'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <span>🔀 Gênero Secundário (Fusão)</span>
                      {secondaryGenresList.length > 0 && (
                        <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-bold ${
                          genreSelectionTarget === 'secondary' ? 'bg-black/20 text-black' : 'bg-yellow-400/20 text-yellow-400'
                        }`}>
                          {secondaryGenresList.length}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* INDICADORES DE GÊNEROS ATIVOS */}
                  {(baseGenre || secondaryGenresList.length > 0) && (
                    <div className="w-full flex flex-wrap items-center justify-center gap-3 mb-5 animate-in fade-in duration-300">
                      {baseGenre && (
                        <div className="px-3.5 py-1.5 bg-orange-500/10 border border-orange-500/30 rounded-2xl flex items-center gap-2">
                          <span className="text-[9px] font-black uppercase text-orange-400">Principal:</span>
                          <span className="text-xs font-bold bg-orange-500 text-black px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 shadow-sm">
                            {baseGenre}
                          </span>
                          <button 
                            onClick={() => setBaseGenre('')}
                            className="text-slate-400 hover:text-white transition-colors p-1 cursor-pointer"
                            title="Limpar gênero principal"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {secondaryGenresList.length > 0 && (
                        <div className="px-3.5 py-1.5 bg-yellow-400/10 border border-yellow-400/30 rounded-2xl flex items-center flex-wrap gap-2">
                          <span className="text-[9px] font-black uppercase text-yellow-400">Secundários ({secondaryGenresList.length}):</span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {secondaryGenresList.map((secG, idx) => (
                              <span 
                                key={idx}
                                className="text-xs font-bold bg-yellow-400 text-black px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-sm"
                              >
                                {secG}
                                <button
                                  onClick={() => handleRemoveSecondaryGenre(secG)}
                                  className="text-black/60 hover:text-black hover:bg-black/10 rounded-full p-0.5 transition-colors cursor-pointer"
                                  title={`Remover ${secG}`}
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </span>
                            ))}
                          </div>
                          <button 
                            onClick={() => setSecondaryGenre('')}
                            className="text-slate-400 hover:text-red-400 transition-colors p-1 ml-1 cursor-pointer"
                            title="Limpar todos os secundários"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* INSTRUÇÃO DINÂMICA DE MODO */}
                  <div className="text-[9px] font-bold text-center mb-3">
                    {genreSelectionTarget === 'primary' ? (
                      <span className="text-orange-400/90 bg-orange-500/10 border border-orange-500/20 px-3 py-1 rounded-full">
                        💡 Modo Principal: Clique em um estilo para defini-lo como base da música.
                      </span>
                    ) : (
                      <span className="text-yellow-400/90 bg-yellow-400/10 border border-yellow-400/20 px-3 py-1 rounded-full">
                        ✨ Modo Secundário: Clique nos estilos para adicioná-los ou removê-los da Fusão Híbrida (acumulativo).
                      </span>
                    )}
                  </div>

                  {/* BARRA DE PESQUISA & ABAS DE CATEGORIA */}
                  <div className="w-full space-y-4 mb-6">
                    <div className="relative max-w-md mx-auto">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Buscar estilo (ex: Piseiro, Deep House, Drill, Shoegaze...)"
                        value={genreSearchTerm}
                        onChange={(e) => setGenreSearchTerm(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-2xl py-2.5 pl-10 pr-8 text-xs text-white outline-none focus:border-orange-500/50 transition-all placeholder:text-slate-500 shadow-inner"
                      />
                      {genreSearchTerm && (
                        <button 
                          onClick={() => setGenreSearchTerm('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* ABAS DE CATEGORIAS */}
                    <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                      {['Todos', 'Brasil', 'Rock & Metal', 'Eletrônico', 'Hip-Hop & Urbano', 'Latinos & Globais', 'Pop & Contemporâneo'].map((cat) => (
                        <button
                          key={cat}
                          onClick={() => {
                            setGenreCategoryFilter(cat);
                            setShowAllGenres(false);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all cursor-pointer ${
                            genreCategoryFilter === cat 
                              ? 'bg-orange-500 text-black font-bold shadow-lg shadow-orange-500/20 scale-105' 
                              : 'bg-white/5 border border-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* GRID DE BOTÕES DE ESTILO FILTRADOS */}
                  {(() => {
                    let filtered = [];
                    if (genreCategoryFilter === 'Todos') {
                      filtered = ALL_GENRES;
                    } else {
                      filtered = GENRES_BY_CATEGORY[genreCategoryFilter] || [];
                    }

                    if (genreSearchTerm.trim()) {
                      filtered = filtered.filter(g => g.toLowerCase().includes(genreSearchTerm.toLowerCase().trim()));
                    }

                    const displayLimit = (genreSearchTerm.trim() || showAllGenres || genreCategoryFilter !== 'Todos') ? filtered.length : 24;
                    const visibleGenres = filtered.slice(0, displayLimit);
                    const hasMore = filtered.length > displayLimit;

                    if (filtered.length === 0) {
                      return (
                        <div className="py-8 text-center text-slate-500 text-xs">
                          Nenhum estilo encontrado para "{genreSearchTerm}".
                        </div>
                      );
                    }

                    return (
                      <div className="w-full flex flex-col items-center gap-4">
                        <div className="flex flex-wrap justify-center gap-2 w-full px-2 max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
                          {visibleGenres.map((genre) => {
                            const isSelectedPrimary = baseGenre === genre;
                            const isSelectedSecondary = secondaryGenresList.some(
                              g => g.toLowerCase() === genre.toLowerCase()
                            );

                            return (
                              <button
                                key={genre}
                                onMouseEnter={() => playGenrePreview(genre)}
                                onMouseLeave={() => stopGenrePreview()}
                                onClick={() => {
                                  if (genreSelectionTarget === 'secondary') {
                                    handleToggleSecondaryGenre(genre);
                                  } else if (activeTab === 'INFLUÊNCIA') {
                                    setBaseGenre(prev => (prev === genre ? '' : genre));
                                  } else {
                                    setBaseGenre(prev => (prev === genre ? '' : genre));
                                    setActiveTab('MANUAL');
                                  }
                                }}
                                className={`px-3 py-1.5 border rounded-lg text-[10px] font-bold transition-all cursor-pointer shadow-sm active:scale-95 whitespace-nowrap flex items-center gap-1.5 ${
                                  isSelectedPrimary
                                    ? 'bg-orange-500 border-orange-500 text-black scale-105 font-black shadow-lg shadow-orange-500/20' 
                                    : isSelectedSecondary
                                    ? 'bg-yellow-400 border-yellow-400 text-black scale-105 font-bold shadow-lg shadow-yellow-400/20 ring-1 ring-yellow-400'
                                    : activePreviewGenre === genre 
                                    ? 'bg-orange-500/80 border-orange-500 text-black scale-105' 
                                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white hover:border-orange-500/30'
                                }`}
                              >
                                {isSelectedSecondary && !isSelectedPrimary && (
                                  <Check className="w-3 h-3 text-black stroke-[3]" />
                                )}
                                <span>{genre}</span>
                                {isSelectedPrimary && (
                                  <span className="text-[7px] uppercase font-black px-1 py-0.5 bg-black/20 text-black rounded">
                                    Principal
                                  </span>
                                )}
                                {isSelectedSecondary && !isSelectedPrimary && (
                                  <span className="text-[7px] uppercase font-black px-1 py-0.5 bg-black/20 text-black rounded">
                                    Fusão
                                  </span>
                                )}
                                {activePreviewGenre === genre && (
                                  <div className="flex gap-0.5 items-end h-3 ml-1">
                                    <div className="w-0.5 bg-black animate-[musicBar_0.8s_ease-in-out_infinite] h-full"></div>
                                    <div className="w-0.5 bg-black animate-[musicBar_1.1s_ease-in-out_infinite] h-2/3"></div>
                                    <div className="w-0.5 bg-black animate-[musicBar_0.9s_ease-in-out_infinite] h-4/5"></div>
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {hasMore && (
                          <button
                            onClick={() => setShowAllGenres(true)}
                            className="text-[10px] font-black uppercase text-orange-400 hover:text-orange-300 bg-orange-500/10 border border-orange-500/20 px-4 py-2 rounded-xl transition-all flex items-center gap-2 mt-2 cursor-pointer hover:bg-orange-500/20"
                          >
                            Mostrar todos os {filtered.length} estilos disponíveis <ChevronDown className="w-3 h-3" />
                          </button>
                        )}
                        {showAllGenres && filtered.length > 24 && !genreSearchTerm && genreCategoryFilter === 'Todos' && (
                          <button
                            onClick={() => setShowAllGenres(false)}
                            className="text-[10px] font-black uppercase text-slate-400 hover:text-white bg-white/5 border border-white/10 px-4 py-1.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
                          >
                            Mostrar menos <ChevronUp className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <p className="text-[10px] text-slate-600 uppercase font-bold tracking-widest mb-6 max-w-xs">
                  Preencha os dados no painel de controle para iniciar a produção.
                </p>
              )}
            </div>
          )}
        </section>
      </main>

      {/* BIBLIOTECA LOCAL */}
      <section className="max-w-6xl mx-auto mt-20 border-t border-white/10 pt-16">
        <input
          ref={importInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleImportHistory}
        />
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-black text-white uppercase tracking-tighter flex items-center gap-3">
              <History className="w-6 h-6 text-orange-500" /> Histórico de Sessões
            </h2>
            {importStatus && (
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full">
                {importStatus}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {savedPrompts.length > 0 && (
              <div className="relative group w-full md:w-56">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-orange-500 transition-colors" />
                <input 
                  type="text"
                  placeholder="Buscar prompt ou gênero..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 rounded-2xl py-2.5 pl-11 pr-4 text-xs font-bold text-white outline-none focus:border-orange-500/30 transition-all"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="px-4 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-black uppercase text-slate-300 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-orange-400" /> Importar (.json)
            </button>
            {savedPrompts.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportHistory}
                  className="px-4 py-2.5 rounded-2xl bg-orange-500/15 hover:bg-orange-500 border border-orange-500/30 text-[10px] font-black uppercase text-orange-300 hover:text-black transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> Exportar Backup (.json)
                </button>
                <span className="text-[10px] font-bold text-slate-500 uppercase px-4 py-2.5 bg-white/5 rounded-full border border-white/5 whitespace-nowrap">
                  {savedPrompts.length} Guardados
                </span>
              </>
            )}
          </div>
        </div>

        {savedPrompts.length === 0 ? (
          <div className="bg-[#161616]/50 border border-dashed border-white/10 rounded-3xl p-8 text-center text-xs text-slate-500">
            Nenhum prompt guardado neste navegador ainda. Gere um prompt e clique em <strong>Guardar</strong>, ou importe um backup <code>.json</code>.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedPrompts
              .filter(p => 
                p.customName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                p.genre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.style_analysis?.toLowerCase().includes(searchTerm.toLowerCase())
              )
              .map((p) => (
              <div key={p.id} className="bg-[#161616] border border-white/5 p-6 rounded-[30px] group relative hover:border-orange-500/30 transition-all shadow-xl flex flex-col justify-between">
                <div className="absolute top-5 right-5 flex gap-1">
                  <button 
                    onClick={() => toggleFavorite(p.id)} 
                    className={`p-2 rounded-xl transition-all ${p.isFavorite ? 'text-amber-400 bg-amber-400/10' : 'text-slate-600 opacity-0 group-hover:opacity-100 hover:bg-white/5'}`}
                  >
                    <Star className={`w-4 h-4 ${p.isFavorite ? 'fill-current' : ''}`} />
                  </button>
                  <button 
                    onClick={() => deleteEntry(p.id)} 
                    className="text-red-500 opacity-0 group-hover:opacity-100 transition-all p-2 hover:bg-red-500/10 rounded-xl"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-[9px] font-black text-orange-500 uppercase tracking-widest truncate max-w-[120px]">
                      {renderSafe(p.genre)}
                    </p>
                    {p.isFavorite && <span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse"></span>}
                  </div>
                  
                  <div className="flex items-center justify-between group/name">
                    <p className="text-sm text-white font-bold truncate">
                      {p.customName || `${renderSafe(p.bpm)} BPM • ${renderSafe(p.key)}`}
                    </p>
                    <button 
                      onClick={() => {
                        const name = prompt("Novo nome para esta sessão:", p.customName || "");
                        if (name !== null) renameEntry(p.id, name);
                      }}
                      className="opacity-0 group-hover/name:opacity-100 p-1 hover:text-orange-500 transition-all"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <button 
                  onClick={() => {
                    setMaestroAnalysis(p);
                    if (p.harmonyBySection) {
                      setHarmonyBySection({ ...EMPTY_HARMONY, ...p.harmonyBySection });
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }} 
                  className="w-full py-3 bg-white/5 rounded-2xl text-[10px] font-black uppercase hover:bg-white hover:text-black transition-all"
                >
                  Abrir no Estúdio
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MODAL PROGGEN */}
      {/* MODAL GUITAR RIG PRO */}
      <GuitarRigModal
        isOpen={showGuitarRigModal}
        onClose={() => setShowGuitarRigModal(false)}
        currentRig={activeGuitarRig}
        onApplyRig={(rig) => setActiveGuitarRig(rig)}
        onInsertLyricsTag={handleInsertGuitarLyricsTag}
      />

      {/* MODAL ACOUSTIC GUITAR STUDIO */}
      <AcousticGuitarModal
        isOpen={showAcousticGuitarModal}
        onClose={() => {
          setShowAcousticGuitarModal(false);
          if (!rigAppliedRef.current && pendingModalInst) {
            setSelectedInstruments(prev => prev.filter(i => i !== pendingModalInst));
          }
          setPendingModalInst(null);
          rigAppliedRef.current = false;
        }}
        currentRig={activeAcousticRig}
        onApplyRig={(rig) => {
          rigAppliedRef.current = true;
          setPendingModalInst(null);
          setActiveAcousticRig(rig);
          if (rig && !selectedInstruments.includes('Violão Aço')) {
            setSelectedInstruments(prev => [...prev, 'Violão Aço']);
          }
        }}
        onInsertLyricsTag={handleInsertAcousticLyricsTag}
      />

      {/* MODAL KEYBOARD STUDIO PRO */}
      <KeyboardStudioModal
        isOpen={showKeyboardStudioModal}
        onClose={() => {
          setShowKeyboardStudioModal(false);
          if (!rigAppliedRef.current && pendingModalInst) {
            setSelectedInstruments(prev => prev.filter(i => i !== pendingModalInst));
          }
          setPendingModalInst(null);
          rigAppliedRef.current = false;
        }}
        currentRig={activeKeyboardRig}
        initialInstrumentId={keyboardModalInitialInst}
        onApplyRig={(rig) => {
          rigAppliedRef.current = true;
          setPendingModalInst(null);
          setActiveKeyboardRig(rig);
          const target = rig?.targetInstrumentName || 'Piano Acústico';
          if (rig && !selectedInstruments.includes(target)) {
            setSelectedInstruments(prev => [...prev, target]);
          }
        }}
        onInsertLyricsTag={handleInsertKeyboardLyricsTag}
      />

      {/* MODAL ARRANJADOR PRO */}
      {showArranger && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-xl z-[60] flex items-center justify-center p-0 md:p-10 overflow-hidden">
          <div className="bg-[#111] w-full h-full md:max-w-5xl md:max-h-[85vh] md:rounded-[50px] border border-white/10 shadow-[0_0_100px_rgba(139,92,246,0.1)] flex flex-col relative animate-in fade-in zoom-in-95 duration-500">
            
            {/* PROGRESS BAR */}
            <div className="absolute top-0 left-0 w-full h-1.5 bg-white/5 overflow-hidden md:rounded-t-[50px]">
              <div 
                className="h-full bg-gradient-to-r from-violet-600 via-indigo-500 to-fuchsia-500 transition-all duration-700 ease-out"
                style={{ width: `${(arrangerStep / 7) * 100}%` }}
              ></div>
            </div>

            {/* HEADER */}
            <div className="p-8 md:p-12 pb-6 flex items-start justify-between">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 bg-gradient-to-br from-violet-600 to-indigo-700 rounded-3xl flex items-center justify-center shadow-lg shadow-violet-500/20 rotate-3">
                  <Award className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter leading-none mb-2">
                    Estúdio do <span className="text-violet-500">Arranjador</span>
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-white/5 px-2 py-1 rounded-md">
                      Fase {arrangerStep} de 7
                    </span>
                    <span className="text-[10px] font-bold text-violet-400 uppercase tracking-widest animate-pulse">
                      Suno Pro Expert Ativo
                    </span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => { setShowArranger(false); setArrangerStep(1); }} 
                className="bg-white/5 hover:bg-white/10 p-3 rounded-2xl text-slate-400 hover:text-white transition-all active:scale-90"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* CONTENT AREA */}
            <div className="flex-1 overflow-y-auto custom-scrollbar px-8 md:px-12 pb-12">
              <div className="max-w-3xl mx-auto">
                {/* RENDER STEPS HERE */}
                {arrangerStep === 1 && (
                  <div className="space-y-10 animate-in slide-in-from-bottom-5 fade-in duration-500">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">01</span>
                        Qual é a intenção e a alma da música?
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Mensagem Principal</label>
                          <textarea 
                            className="w-full bg-white/5 border border-white/10 rounded-3xl p-5 text-sm outline-none focus:border-violet-500/50 transition-all min-h-[120px] resize-none"
                            placeholder="Sobre o que fala a música? Ex: Superação, um amor de verão..."
                            value={arrangerData.intention.message}
                            onChange={(e) => setArrangerData({...arrangerData, intention: {...arrangerData.intention, message: e.target.value}})}
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Sentimento ao Ouvir</label>
                          <textarea 
                            className="w-full bg-white/5 border border-white/10 rounded-3xl p-5 text-sm outline-none focus:border-violet-500/50 transition-all min-h-[120px] resize-none"
                            placeholder="Ex: Felicidade extrema, arrependimento profundo..."
                            value={arrangerData.intention.feeling}
                            onChange={(e) => setArrangerData({...arrangerData, intention: {...arrangerData.intention, feeling: e.target.value}})}
                          />
                        </div>
                      </div>
                      <div className="mt-8">
                         <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 block mb-3">Vibe Predominante</label>
                         <div className="flex flex-wrap gap-2">
                           {['Introspectiva', 'Energética', 'Emocional', 'Comercial'].map(vibe => (
                             <button
                               key={vibe}
                               onClick={() => setArrangerData({...arrangerData, intention: {...arrangerData.intention, mood: vibe}})}
                               className={`px-6 py-3 rounded-2xl text-xs font-bold transition-all ${arrangerData.intention.mood === vibe ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/20' : 'bg-white/5 text-slate-400 hover:text-white'}`}
                             >
                               {vibe}
                             </button>
                           ))}
                         </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                         <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">02</span>
                         DNA & Referências
                      </h3>
                      <div className="space-y-6">
                        <div className="space-y-3">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Links de Referência (YouTube/Spotify)</label>
                          <input 
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm outline-none focus:border-violet-500/50 transition-all"
                            placeholder="Cole links aqui separados por vírgula..."
                            value={arrangerData.references.links}
                            onChange={(e) => setArrangerData({...arrangerData, references: {...arrangerData.references, links: e.target.value}})}
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">O que você gosta nelas?</label>
                          <textarea 
                            className="w-full bg-white/5 border border-white/10 rounded-3xl p-5 text-sm outline-none focus:border-violet-500/50 transition-all min-h-[100px] resize-none"
                            placeholder="Gosto do timbre da bateria, do clima sombrio, etc..."
                            value={arrangerData.references.preferences}
                            onChange={(e) => setArrangerData({...arrangerData, references: {...arrangerData.references, preferences: e.target.value}})}
                          />
                        </div>
                         <div className="flex items-center gap-4">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mr-2">Estilo de Criação:</span>
                            {['Parecido', 'Inspirado'].map(nat => (
                              <button
                                key={nat}
                                onClick={() => setArrangerData({...arrangerData, references: {...arrangerData.references, nature: nat}})}
                                className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${arrangerData.references.nature === nat ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white/5 text-slate-500'}`}
                              >
                                {nat}
                              </button>
                            ))}
                         </div>
                      </div>
                    </div>
                  </div>
                )}

                {arrangerStep === 2 && (
                  <div className="space-y-10 animate-in slide-in-from-right-5 fade-in duration-500">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">03</span>
                        Sobre a Voz & Intérprete
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-4">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 block">Perfil de Voz</label>
                          <div className="grid grid-cols-2 gap-2">
                             {['Masculina', 'Feminina', 'Infantil', 'Coral/Dupla'].map(g => (
                               <button
                                 key={g}
                                 onClick={() => setArrangerData({...arrangerData, vocal: {...arrangerData.vocal, gender: g}})}
                                 className={`px-4 py-3 rounded-xl text-xs font-bold transition-all ${arrangerData.vocal.gender === g ? 'bg-violet-600 text-white' : 'bg-white/5 text-slate-400'}`}
                               >
                                 {g}
                               </button>
                             ))}
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                             {['Grave', 'Média', 'Aguda'].map(r => (
                               <button
                                 key={r}
                                 onClick={() => setArrangerData({...arrangerData, vocal: {...arrangerData.vocal, range: r}})}
                                 className={`px-3 py-3 rounded-xl text-[10px] font-bold transition-all ${arrangerData.vocal.range === r ? 'bg-indigo-600 text-white' : 'bg-white/5 text-slate-400'}`}
                               >
                                 {r}
                               </button>
                             ))}
                          </div>
                        </div>
                        <div className="space-y-4">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 block">Foco da Performance</label>
                          <select 
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm text-white outline-none focus:border-violet-500/50 appearance-none cursor-pointer"
                            value={arrangerData.vocal.strength}
                            onChange={(e) => setArrangerData({...arrangerData, vocal: {...arrangerData.vocal, strength: e.target.value}})}
                          >
                            <option value="" className="bg-black">Selecione uma força...</option>
                            <option value="Interpretação Emocional" className="bg-black">Interpretação Emocional</option>
                            <option value="Potência Vocal" className="bg-black">Potência Vocal</option>
                            <option value="Técnica / Virtuosismo" className="bg-black">Técnica / Virtuosismo</option>
                          </select>
                          <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 block">Valorizar na Música:</label>
                            <div className="flex flex-wrap gap-2">
                               {['Letra', 'Melodia', 'Performance'].map(f => (
                                 <button
                                   key={f}
                                   onClick={() => setArrangerData({...arrangerData, vocal: {...arrangerData.vocal, focus: f}})}
                                   className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${arrangerData.vocal.focus === f ? 'bg-fuchsia-600 text-white shadow-lg shadow-fuchsia-500/20' : 'bg-white/5 text-slate-500'}`}
                                 >
                                   {f}
                                 </button>
                               ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">04</span>
                        Estrutura da Música
                      </h3>
                      <div className="bg-white/5 border border-white/10 rounded-[30px] p-8 space-y-8">
                         <div className="flex flex-col md:flex-row gap-6 justify-between">
                            <div className="space-y-3">
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Já tem estrutura definida?</span>
                              <div className="flex gap-2">
                                {['Sim', 'Não'].map(v => (
                                  <button
                                    key={v}
                                    onClick={() => setArrangerData({...arrangerData, structure: {...arrangerData.structure, defined: v}})}
                                    className={`px-6 py-2 rounded-xl text-[10px] font-black transition-all ${arrangerData.structure.defined === v ? 'bg-white text-black' : 'bg-white/5 text-slate-500'}`}
                                  >
                                    {v}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                               <input 
                                 type="checkbox" 
                                 className="w-5 h-5 accent-violet-500 cursor-pointer"
                                 checked={arrangerData.structure.helpNeeded}
                                 onChange={(e) => setArrangerData({...arrangerData, structure: {...arrangerData.structure, helpNeeded: e.target.checked}})}
                               />
                               <span className="text-xs font-bold text-slate-300">Quero ajuda para melhorar a estrutura</span>
                            </div>
                         </div>
                         <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 block">O refrão deve crescer ou já está forte?</label>
                            <input 
                              className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-slate-300 outline-none focus:border-violet-500/50 transition-all"
                              placeholder="Ex: Precisa de uma explosão épica, ou ser sutil..."
                              value={arrangerData.structure.chorusGrowth}
                              onChange={(e) => setArrangerData({...arrangerData, structure: {...arrangerData.structure, chorusGrowth: e.target.value}})}
                            />
                         </div>
                      </div>
                    </div>
                  </div>
                )}

                {arrangerStep === 3 && (
                  <div className="space-y-10 animate-in slide-in-from-right-5 fade-in duration-500">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">05</span>
                        Gênero Musical & Estilo
                      </h3>
                      <div className="space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           <div className="space-y-3">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Gênero Principal</label>
                              <input 
                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm outline-none focus:border-violet-500/50"
                                placeholder="MPB, Trap, Gospel, Jazz..."
                                value={arrangerData.style.main}
                                onChange={(e) => setArrangerData({...arrangerData, style: {...arrangerData.style, main: e.target.value}})}
                              />
                           </div>
                           <div className="space-y-3">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Mistura de Estilos (Opcional)</label>
                              <input 
                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm outline-none focus:border-violet-500/50"
                                placeholder="Ex: Trap + Sertanejo, Indie + Samba..."
                                value={arrangerData.style.mix}
                                onChange={(e) => setArrangerData({...arrangerData, style: {...arrangerData.style, mix: e.target.value}})}
                              />
                           </div>
                        </div>
                        <div className="flex items-center gap-3 p-4 bg-violet-500/10 border border-violet-500/20 rounded-3xl">
                           <input 
                             type="checkbox" 
                             className="w-6 h-6 accent-violet-500 cursor-pointer"
                             checked={arrangerData.style.defineForMe}
                             onChange={(e) => setArrangerData({...arrangerData, style: {...arrangerData.style, defineForMe: e.target.checked}})}
                           />
                           <div>
                              <p className="text-xs font-black text-white uppercase tracking-tighter">Deixar o Arranjador definir o melhor estilo</p>
                              <p className="text-[9px] text-slate-500 uppercase font-black">Com base em todas as outras informações passadas</p>
                           </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">06</span>
                        Ritmo & Andamento
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                         <div className="space-y-4">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Velocidade</label>
                            <div className="flex flex-col gap-2">
                               {['Lenta (Balada)', 'Média', 'Rápida'].map(t => (
                                 <button
                                   key={t}
                                   onClick={() => setArrangerData({...arrangerData, rhythm: {...arrangerData.rhythm, tempo: t}})}
                                   className={`w-full py-3 rounded-xl text-xs font-bold transition-all ${arrangerData.rhythm.tempo === t ? 'bg-white text-black' : 'bg-white/5 text-slate-400'}`}
                                 >
                                   {t}
                                 </button>
                               ))}
                            </div>
                         </div>
                         <div className="space-y-4">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Intenção Rítmica</label>
                            <div className="flex flex-col gap-2">
                               {['Mais Levada', 'Mais Marcada'].map(n => (
                                 <button
                                   key={n}
                                   onClick={() => setArrangerData({...arrangerData, rhythm: {...arrangerData.rhythm, nature: n}})}
                                   className={`w-full py-3 rounded-xl text-xs font-bold transition-all ${arrangerData.rhythm.nature === n ? 'bg-indigo-600 text-white' : 'bg-white/5 text-slate-400'}`}
                                 >
                                   {n}
                                 </button>
                               ))}
                            </div>
                         </div>
                         <div className="space-y-4">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Groove</label>
                            <div className="flex flex-col gap-2">
                               {['Orgânico (Bateria Real)', 'Eletrônico (Beat)'].map(g => (
                                 <button
                                   key={g}
                                   onClick={() => setArrangerData({...arrangerData, rhythm: {...arrangerData.rhythm, groove: g}})}
                                   className={`w-full py-3 rounded-xl text-xs font-bold transition-all ${arrangerData.rhythm.groove === g ? 'bg-fuchsia-600 text-white' : 'bg-white/5 text-slate-400'}`}
                                 >
                                   {g}
                                 </button>
                               ))}
                            </div>
                         </div>
                      </div>
                    </div>
                  </div>
                )}

                {arrangerStep === 4 && (
                  <div className="space-y-10 animate-in slide-in-from-right-5 fade-in duration-500">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">07</span>
                        Harmonia
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                         <div className="space-y-4">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Já tem cifra ou melodia?</label>
                            <div className="flex gap-2">
                                {['Sim', 'Não'].map(v => (
                                  <button
                                    key={v}
                                    onClick={() => setArrangerData({...arrangerData, harmony: {...arrangerData.harmony, hasChords: v}})}
                                    className={`px-8 py-3 rounded-xl text-xs font-bold transition-all ${arrangerData.harmony.hasChords === v ? 'bg-white text-black' : 'bg-white/5 text-slate-400'}`}
                                  >
                                    {v}
                                  </button>
                                ))}
                            </div>
                         </div>
                         <div className="space-y-4">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Complexidade Harmônica</label>
                            <div className="flex flex-col gap-2">
                               {['Simples e Direta', 'Mais Sofisticada (Acordes Ricos)'].map(c => (
                                 <button
                                   key={c}
                                   onClick={() => setArrangerData({...arrangerData, harmony: {...arrangerData.harmony, complexity: c}})}
                                   className={`w-full py-3 rounded-xl text-xs font-bold transition-all ${arrangerData.harmony.complexity === c ? 'bg-indigo-600 text-white' : 'bg-white/5 text-slate-400'}`}
                                 >
                                   {c}
                                 </button>
                               ))}
                            </div>
                         </div>
                      </div>
                      <div className="mt-8 space-y-3">
                         <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Sabor da Harmonia</label>
                         <div className="flex flex-wrap gap-2">
                            {['Popular/Pop', 'Artístico', 'Jazzístico', 'Eclesiástico/Gospel'].map(f => (
                              <button
                                key={f}
                                onClick={() => setArrangerData({...arrangerData, harmony: {...arrangerData.harmony, flavor: f}})}
                                className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase transition-all ${arrangerData.harmony.flavor === f ? 'bg-violet-600 text-white shadow-lg' : 'bg-white/5 text-slate-500'}`}
                              >
                                {f}
                              </button>
                            ))}
                         </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">08</span>
                        Instrumentação
                      </h3>
                      <div className="space-y-6">
                         <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 block mb-4">Escolha os instrumentos base:</label>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                               {['Violão', 'Piano', 'Guitarra', 'Orquestra', 'Sintetizadores', 'Metais', 'Percussão Latina', 'Bateria Pesada'].map(i => (
                                 <button
                                   key={i}
                                   onClick={() => {
                                      const current = arrangerData.instrumentation.instruments;
                                      const next = current.includes(i) ? current.filter(x => x !== i) : [...current, i];
                                      setArrangerData({...arrangerData, instrumentation: {...arrangerData.instrumentation, instruments: next}});
                                   }}
                                   className={`px-4 py-3 rounded-xl text-xs font-bold transition-all border ${arrangerData.instrumentation.instruments.includes(i) ? 'bg-fuchsia-600/20 border-fuchsia-500 text-white' : 'bg-transparent border-white/5 text-slate-500 hover:border-white/20'}`}
                                 >
                                   {i}
                                 </button>
                               ))}
                            </div>
                         </div>
                         <div className="flex flex-col md:flex-row gap-6 mt-4">
                            <div className="flex-1 space-y-3">
                               <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Densidade Musical</label>
                               <div className="flex gap-2">
                                  {['Minimalista', 'Cheia (Camadas)'].map(n => (
                                    <button
                                      key={n}
                                      onClick={() => setArrangerData({...arrangerData, instrumentation: {...arrangerData.instrumentation, nature: n}})}
                                      className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${arrangerData.instrumentation.nature === n ? 'bg-white text-black' : 'bg-white/5 text-slate-400'}`}
                                    >
                                      {n}
                                    </button>
                                  ))}
                               </div>
                            </div>
                            <div className="flex items-center gap-3 p-4 bg-violet-500/10 border border-violet-500/20 rounded-3xl mt-6">
                               <input 
                                 type="checkbox" 
                                 className="w-6 h-6 accent-violet-500 cursor-pointer"
                                 checked={arrangerData.instrumentation.defineForMe}
                                 onChange={(e) => setArrangerData({...arrangerData, instrumentation: {...arrangerData.instrumentation, defineForMe: e.target.checked}})}
                               />
                               <span className="text-[10px] font-black text-white uppercase tracking-tighter">Deixar o Arranjador definir o resto</span>
                            </div>
                         </div>
                      </div>
                    </div>
                  </div>
                )}

                {arrangerStep === 5 && (
                  <div className="space-y-10 animate-in slide-in-from-right-5 fade-in duration-500">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">09</span>
                        Dinâmica & Crescimento
                      </h3>
                      <div className="space-y-6">
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-3">
                               <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Início da Música</label>
                               <div className="flex gap-2">
                                  {['Começar Simples', 'Começar Intensa'].map(s => (
                                    <button
                                      key={s}
                                      onClick={() => setArrangerData({...arrangerData, dynamics: {...arrangerData.dynamics, start: s}})}
                                      className={`flex-1 py-4 rounded-2xl text-xs font-bold transition-all ${arrangerData.dynamics.start === s ? 'bg-white text-black shadow-lg shadow-white/10' : 'bg-white/5 text-slate-400'}`}
                                    >
                                      {s}
                                    </button>
                                  ))}
                               </div>
                            </div>
                            <div className="space-y-3">
                               <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">O Refrão deve...</label>
                               <div className="flex gap-2">
                                  {['Explodir', 'Manter Vibe'].map(c => (
                                    <button
                                      key={c}
                                      onClick={() => setArrangerData({...arrangerData, dynamics: {...arrangerData.dynamics, chorus: c}})}
                                      className={`flex-1 py-4 rounded-2xl text-xs font-bold transition-all ${arrangerData.dynamics.chorus === c ? 'bg-indigo-600 text-white' : 'bg-white/5 text-slate-400'}`}
                                    >
                                      {c}
                                    </button>
                                  ))}
                               </div>
                            </div>
                         </div>
                         <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Viradas & Transições</label>
                            <textarea 
                              className="w-full bg-white/5 border border-white/10 rounded-3xl p-5 text-sm outline-none focus:border-violet-500/50"
                              placeholder="Ex: Quero um drop pesado antes do refrão, ou pausas dramáticas..."
                              value={arrangerData.dynamics.transitions}
                              onChange={(e) => setArrangerData({...arrangerData, dynamics: {...arrangerData.dynamics, transitions: e.target.value}})}
                            />
                         </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">10</span>
                        Produção & Sonoridade
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                         <div className="space-y-4">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 block">Estilo de Produção</label>
                            <div className="grid grid-cols-2 gap-2">
                               {['Moderno (Streaming)', 'Vintage / Retrô', 'Acústico Cru', 'Cinematográfico'].map(e => (
                                 <button
                                   key={e}
                                   onClick={() => setArrangerData({...arrangerData, production: {...arrangerData.production, era: e}})}
                                   className={`px-4 py-3 rounded-xl text-[10px] font-black transition-all ${arrangerData.production.era === e ? 'bg-violet-600 text-white' : 'bg-white/5 text-slate-500'}`}
                                 >
                                   {e}
                                 </button>
                               ))}
                            </div>
                         </div>
                         <div className="space-y-4">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 block">Textura do Som</label>
                            <div className="flex gap-2">
                               {['Mais Limpo', 'Mais Sujo/Rústico'].map(t => (
                                 <button
                                   key={t}
                                   onClick={() => setArrangerData({...arrangerData, production: {...arrangerData.production, texture: t}})}
                                   className={`flex-1 py-4 rounded-2xl text-xs font-bold transition-all ${arrangerData.production.texture === t ? 'bg-fuchsia-600 text-white' : 'bg-white/5 text-slate-400'}`}
                                 >
                                   {t}
                                 </button>
                               ))}
                            </div>
                         </div>
                      </div>
                    </div>
                  </div>
                )}

                {arrangerStep === 6 && (
                  <div className="space-y-10 animate-in slide-in-from-right-5 fade-in duration-500">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">11</span>
                        Objetivo & Canal
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                         <div className="space-y-4">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 block">Onde será usada?</label>
                            <div className="grid grid-cols-2 gap-2">
                               {['Spotify/Streaming', 'Redes Sociais', 'Show ao Vivo', 'Trilha Sonora'].map(o => (
                                 <button
                                   key={o}
                                   onClick={() => setArrangerData({...arrangerData, objective: {...arrangerData.objective, platform: o}})}
                                   className={`px-4 py-3 rounded-xl text-[10px] font-black transition-all ${arrangerData.objective.platform === o ? 'bg-violet-600 text-white' : 'bg-white/5 text-slate-500'}`}
                                 >
                                   {o}
                                 </button>
                               ))}
                            </div>
                         </div>
                         <div className="space-y-4">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 block">Tipo de Projeto</label>
                            <div className="flex gap-2">
                               {['Autoral Artístico', 'Comercial/Jingle'].map(p => (
                                 <button
                                   key={p}
                                   onClick={() => setArrangerData({...arrangerData, objective: {...arrangerData.objective, projectType: p}})}
                                   className={`flex-1 py-4 rounded-2xl text-xs font-bold transition-all ${arrangerData.objective.projectType === p ? 'bg-indigo-600 text-white' : 'bg-white/5 text-slate-400'}`}
                                 >
                                   {p}
                                 </button>
                               ))}
                            </div>
                         </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">12</span>
                        Liberdade Criativa do Arranjador
                      </h3>
                      <div className="bg-white/5 border border-white/10 rounded-[30px] p-8 space-y-6">
                         <div className="space-y-4">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block text-center">Nível de Liberdade</span>
                            <div className="flex justify-between gap-2">
                               {['Siga a Risca', 'Moderada', 'Liberdade Total'].map(l => (
                                 <button
                                   key={l}
                                   onClick={() => setArrangerData({...arrangerData, freedom: {...arrangerData.freedom, level: l}})}
                                   className={`flex-1 py-4 rounded-2xl text-xs font-bold transition-all ${arrangerData.freedom.level === l ? 'bg-violet-600 text-white shadow-xl rotate-1' : 'bg-white/5 text-slate-500 opacity-50'}`}
                                 >
                                   {l}
                                 </button>
                               ))}
                            </div>
                         </div>
                         <div className="space-y-4 pt-4 border-t border-white/5">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">O Arranjador pode alterar:</span>
                            <div className="flex flex-wrap gap-3">
                               {['Melodia', 'Estrutura', 'Harmonia', 'Instrumentação'].map(c => (
                                 <label key={c} className="flex items-center gap-3 bg-black/40 px-5 py-3 rounded-xl border border-white/5 cursor-pointer hover:bg-white/5">
                                    <input 
                                      type="checkbox" 
                                      className="accent-violet-500"
                                      checked={arrangerData.freedom.changesAllowed.includes(c)}
                                      onChange={(e) => {
                                         const current = arrangerData.freedom.changesAllowed;
                                         const next = e.target.checked ? [...current, c] : current.filter(x => x !== c);
                                         setArrangerData({...arrangerData, freedom: {...arrangerData.freedom, changesAllowed: next}});
                                      }}
                                    />
                                    <span className="text-xs font-bold text-slate-300">{c}</span>
                                 </label>
                               ))}
                            </div>
                         </div>
                      </div>
                    </div>
                  </div>
                )}

                {arrangerStep === 7 && (
                  <div className="space-y-10 animate-in slide-in-from-right-5 fade-in duration-500">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">13</span>
                        Letra & Métrica (Opcional)
                      </h3>
                      <div className="space-y-6">
                         <div className="relative group">
                            <div className="absolute -inset-1 bg-gradient-to-r from-violet-600 to-indigo-600 rounded-[30px] blur opacity-20 group-focus-within:opacity-40 transition duration-1000"></div>
                            <textarea 
                              className="relative w-full h-80 bg-[#0c0c0c] border border-white/10 rounded-[30px] p-8 text-sm leading-relaxed outline-none focus:border-violet-500/50 resize-none custom-scrollbar"
                              placeholder="Cole sua letra aqui se já houver uma... O Arranjador irá sugerir tags e métrica musical."
                              value={arrangerData.lyrics.text}
                              onChange={(e) => setArrangerData({...arrangerData, lyrics: {...arrangerData.lyrics, text: e.target.value}})}
                            />
                         </div>
                         <div className="flex items-center gap-3 p-6 bg-indigo-500/10 border border-indigo-500/20 rounded-3xl">
                            <input 
                              type="checkbox" 
                              className="w-6 h-6 accent-indigo-500 cursor-pointer"
                              checked={arrangerData.lyrics.analyzeMetric}
                              onChange={(e) => setArrangerData({...arrangerData, lyrics: {...arrangerData.lyrics, analyzeMetric: e.target.checked}})}
                            />
                            <div>
                               <p className="text-xs font-black text-white uppercase tracking-tighter">Ativar Análise de Métrica Profissional</p>
                               <p className="text-[9px] text-slate-500 uppercase font-black">O Arranjador vai sugerir divisões rítmicas para cada linha da sua letra baseado no Suno.</p>
                            </div>
                         </div>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-white/5">
                      <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-3">
                         <span className="w-8 h-8 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-500 text-xs">+</span>
                         Toques Finais (Extras)
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Palavras ou Frases a Destacar</label>
                            <input 
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm outline-none focus:border-violet-500/50"
                              placeholder="Ex: No refrão, destaque 'Liberdade'..."
                              value={arrangerData.extra.highlightedWords}
                              onChange={(e) => setArrangerData({...arrangerData, extra: {...arrangerData.extra, highlightedWords: e.target.value}})}
                            />
                         </div>
                         <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Parte que NÃO pode mudar</label>
                            <input 
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm outline-none focus:border-violet-500/50"
                              placeholder="Ex: A melodia do verso 1 deve ser mantida..."
                              value={arrangerData.extra.unchangeableParts}
                              onChange={(e) => setArrangerData({...arrangerData, extra: {...arrangerData.extra, unchangeableParts: e.target.value}})}
                            />
                         </div>
                         <div className="md:col-span-2 space-y-3 mt-4">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Momento Mais Importante da Música</label>
                            <input 
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm outline-none focus:border-violet-500/50"
                              placeholder="Qual o clímax? Ex: A virada instrumental final..."
                              value={arrangerData.extra.keyMoment}
                              onChange={(e) => setArrangerData({...arrangerData, extra: {...arrangerData.extra, keyMoment: e.target.value}})}
                            />
                         </div>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>

            {/* NAV ACTIONS */}
            <div className="p-8 md:p-12 pt-6 border-t border-white/5 backdrop-blur-3xl bg-black/20 flex justify-between items-center md:rounded-b-[50px]">
              <button 
                onClick={() => arrangerStep > 1 ? setArrangerStep(arrangerStep - 1) : setShowArranger(false)}
                className="flex items-center gap-2 px-8 py-4 rounded-2xl text-[10px] font-black uppercase text-slate-400 hover:text-white hover:bg-white/5 transition-all"
              >
                {arrangerStep === 1 ? 'Cancelar' : 'Voltar'}
              </button>
              
              <button 
                onClick={() => {
                  if (arrangerStep < 7) setArrangerStep(arrangerStep + 1);
                  else generateArrangerPrompt();
                }}
                disabled={isGenerating}
                className="flex items-center gap-3 px-10 py-4 rounded-2xl text-[10px] font-black uppercase bg-white text-black hover:bg-violet-500 hover:text-white shadow-xl shadow-white/5 transition-all active:scale-95 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <RotateCcw className="w-3 h-3 animate-spin" />
                    Gerando Arranjo...
                  </>
                ) : (
                  <>
                    {arrangerStep === 7 ? 'Finalizar & Gerar Prompt' : 'Próxima Fase'}
                    <ArrowRight className="w-3 h-3" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {showProggenModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161616] w-full max-w-md rounded-[40px] border border-white/5 shadow-2xl flex flex-col relative animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-8 pb-6 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-black text-white uppercase tracking-widest flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-500" />
                  PROGGEN
                </h2>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mt-1 block">Gerador de Progressões</span>
              </div>
              <button onClick={() => setShowProggenModal(false)} className="bg-white/5 hover:bg-white/10 p-2 rounded-full text-slate-400 hover:text-white transition-all">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="px-8 pb-8 space-y-6">
              
              {/* TOM / KEY Selector */}
              <div>
                <label className="text-[10px] font-black tracking-widest text-slate-500 uppercase block mb-3">Tom / Key</label>
                <div className="bg-[#121212] border border-white/5 p-4 rounded-3xl">
                  <div className="flex flex-wrap gap-2">
                    {ALL_24_KEYS.map(k => (
                      <button 
                        key={k} 
                        onClick={() => setProggenKey(k)}
                        className={`font-bold transition-all px-3 py-2 rounded-xl text-[11px] flex-1 min-w-[36px] ${proggenKey === k ? 'bg-white text-black shadow-lg scale-110' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* STYLE Selector */}
              <div>
                <label className="text-[10px] font-black tracking-widest text-slate-500 uppercase block mb-3">Estilo / Vibe</label>
                <div className="relative">
                  <button 
                    onClick={() => setIsProggenStylesOpen(!isProggenStylesOpen)}
                    className="w-full bg-[#121212] border border-white/5 px-5 py-4 rounded-3xl text-left text-sm font-bold text-white flex justify-between items-center outline-none min-h-[56px] focus:border-indigo-500/50 transition-all"
                  >
                    {proggenStyle.label}
                  </button>
                  {isProggenStylesOpen && (
                    <div className="absolute top-[64px] left-0 w-full bg-[#121212] border border-indigo-500/30 rounded-2xl shadow-xl overflow-hidden z-20 animate-in slide-in-from-top-2 duration-200">
                      <div className="max-h-[250px] overflow-y-auto custom-scrollbar flex flex-col">
                        {PROGGEN_STYLES.map(style => (
                          <button 
                            key={style.id}
                            onClick={() => { setProggenStyle(style); setIsProggenStylesOpen(false); }}
                            className={`w-full text-left px-5 py-3 text-sm font-bold transition-all hover:bg-indigo-500/20 ${proggenStyle.id === style.id ? 'bg-indigo-600 text-white' : 'text-slate-300'}`}
                          >
                            {style.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* RESULT DISPLAY */}
              <div className="text-center py-4 bg-black/40 rounded-3xl border border-white/5">
                <p className="text-2xl font-black text-blue-400 tracking-widest font-sans">
                  {proggenStyle.keys.map(k => CHORD_MAP[proggenKey]?.[k] || '?').join(' ')}
                </p>
              </div>

            </div>

            {/* Actions */}
            <div className="px-8 pb-8 flex gap-4">
              <button 
                onClick={() => {
                  const text = proggenStyle.keys.map(k => CHORD_MAP[proggenKey]?.[k]).join(' ');
                  copyPrompt(text);
                }}
                className="bg-[#222] hover:bg-[#333] text-slate-300 text-[10px] font-black px-6 py-4 rounded-2xl transition-all uppercase"
              >
                Copiar
              </button>
              <button 
                onClick={() => {
                  const resultStr = proggenStyle.keys.map(k => CHORD_MAP[proggenKey]?.[k]).join('-');
                  setChordProgression(`${proggenStyle.label.split('(')[0].trim()} (${resultStr})`);
                  setMusicalKey(proggenKey.replace('m', ''));
                  setKeyMode(proggenKey.endsWith('m') ? 'MENOR' : 'MAIOR');
                  setShowStructureSystem(true);
                  setShowProggenModal(false);
                }}
                className="flex-1 bg-white hover:bg-slate-200 text-black text-[11px] font-black px-6 flex items-center justify-center gap-2 py-4 rounded-2xl transition-all shadow-xl active:scale-95 uppercase"
              >
                Aplicar ao Maestro
              </button>
            </div>
            {/* Indigo accent line bottom */}
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 to-indigo-600 absolute bottom-0 rounded-b-[40px]"></div>
          </div>
        </div>
      )}

      {error && (
        <div className="fixed bottom-10 right-10 bg-red-600 text-white p-5 rounded-2xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-right-10 z-50 font-bold">
          <AlertCircle className="w-6 h-6" />
          <span className="text-sm">{error}</span>
          <button onClick={() => setError(null)} className="ml-4 hover:bg-white/20 p-2 rounded-xl transition-colors"><X className="w-4 h-4" /></button>
        </div>
      )}
      {/* MODAL DE NOMEAÇÃO PREMIUM */}
      {showNamingModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-[#121212] w-full max-w-md rounded-[40px] border border-white/10 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7)] p-8 animate-in zoom-in-95 duration-200 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500"></div>
            
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center">
                <Edit3 className="w-6 h-6 text-orange-500" />
              </div>
              <div>
                <h2 className="text-xl font-black text-white uppercase tracking-tighter">Nomear Prompt</h2>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Dê um título para sua obra-mestra</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="relative group">
                <input 
                  autoFocus
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && confirmSave()}
                  placeholder="Ex: Pop Rock Épico - Base 01"
                  className="w-full bg-white/5 border border-white/5 rounded-2xl px-6 py-5 text-sm font-bold text-white outline-none focus:border-orange-500/30 focus:ring-4 focus:ring-orange-500/5 transition-all text-center"
                />
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => setShowNamingModal(false)}
                  className="flex-1 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white hover:bg-white/5 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmSave}
                  className="flex-1 bg-white text-black py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-orange-500 hover:text-white shadow-xl shadow-orange-500/10 transition-all active:scale-95"
                >
                  Confirmar & Guardar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;