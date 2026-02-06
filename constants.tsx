
import React from 'react';
import { SolfeggioFrequency, InstrumentSample } from './types';

export const SOLFEGGIO_FREQUENCIES: SolfeggioFrequency[] = [174, 285, 396, 417, 528, 639, 741, 852, 963];

// Hybrid list: tonal ones use Physical Modeling, percussion ones use real samples
export const INSTRUMENTS: (InstrumentSample & { type: 'synth' | 'sample', sampleUrl?: string })[] = [
  { id: 'crystal_bowls', name: 'Crystal Bowls', category: 'tonal', color: 'from-blue-400 to-cyan-500', type: 'synth' },
  { id: 'didgeridoo', name: 'Didgeridoo', category: 'ambient', color: 'from-orange-600 to-red-800', type: 'synth' },
  { id: 'japanese_flute', name: 'Japanese Flute', category: 'tonal', color: 'from-emerald-400 to-green-600', type: 'synth' },
  { id: 'chimes', name: 'Healing Chimes', category: 'tonal', color: 'from-amber-200 to-yellow-400', type: 'synth' },
  { id: 'kettle_drum', name: 'Kettle Drum', category: 'percussion', color: 'from-slate-600 to-slate-800', type: 'sample', sampleUrl: 'https://cdn.jsdelivr.net/gh/clara/drums/public/sounds/kick.mp3' },
  { id: 'jimbay', name: 'Djembe', category: 'percussion', color: 'from-orange-400 to-orange-700', type: 'sample', sampleUrl: 'https://cdn.jsdelivr.net/gh/clara/drums/public/sounds/snare.mp3' },
  { id: 'fire_drum', name: 'Fire Drum', category: 'percussion', color: 'from-red-500 to-orange-600', type: 'sample', sampleUrl: 'https://cdn.jsdelivr.net/gh/clara/drums/public/sounds/tom1.mp3' },
  { id: 'water_drum', name: 'Water Drum', category: 'percussion', color: 'from-blue-500 to-indigo-600', type: 'sample', sampleUrl: 'https://cdn.jsdelivr.net/gh/clara/drums/public/sounds/tom2.mp3' },
  { id: 'congas', name: 'Congas', category: 'percussion', color: 'from-yellow-700 to-amber-900', type: 'sample', sampleUrl: 'https://cdn.jsdelivr.net/gh/clara/drums/public/sounds/tom3.mp3' },
];

export const AMBIENT_SOUNDS = [
  { id: 'rain', name: 'Healing Rain', color: 'from-blue-700 to-slate-600', icon: '🌧️' },
  { id: 'ocean', name: 'Solar Waves', color: 'from-teal-600 to-blue-800', icon: '🌊' },
  { id: 'forest', name: 'Deep Forest', color: 'from-green-800 to-emerald-900', icon: '🌲' },
  { id: 'choir', name: 'Celestial Choir', color: 'from-indigo-500 to-purple-700', icon: '👼' },
  { id: 'bells', name: 'Tibetan Bells', color: 'from-yellow-600 to-amber-800', icon: '🔔' },
];

export const Icons = {
  Play: () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  Stop: () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H10a1 1 0 01-1-1v-4z" /></svg>,
  Settings: () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>,
  Dice: () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><circle cx="7.5" cy="7.5" r="1.5" /><circle cx="16.5" cy="16.5" r="1.5" /><circle cx="7.5" cy="16.5" r="1.5" /><circle cx="16.5" cy="7.5" r="1.5" /><circle cx="12" cy="12" r="1.5" /></svg>,
  Mute: () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>,
  Volume: () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>,
};
