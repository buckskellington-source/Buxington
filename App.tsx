
import React, { useState, useEffect, useRef } from 'react';
import { SOLFEGGIO_FREQUENCIES, INSTRUMENTS, AMBIENT_SOUNDS, Icons } from './constants';
import { SolfeggioFrequency, EffectType, CeremonyVariation, HarmonyInterval } from './types';
import { audioEngine } from './services/AudioEngine';
import { GoogleGenAI, Modality } from "@google/genai";

// Audio Decoding Helpers
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

type VisualizerMode = 'waveform' | 'frequency';

const WaveformVisualizer = ({ 
  isEngineReady, 
  mode, 
  color 
}: { 
  isEngineReady: boolean; 
  mode: VisualizerMode; 
  color: string;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(null);

  useEffect(() => {
    if (!isEngineReady || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const analyser = audioEngine.getAnalyser();

    if (!ctx || !analyser) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      
      if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (mode === 'waveform') {
        analyser.getByteTimeDomainData(dataArray);
        ctx.lineWidth = 3;
        ctx.strokeStyle = color; 
        ctx.beginPath();

        const sliceWidth = (canvas.width * 1.0) / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0;
          const y = (v * canvas.height) / 2;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          x += sliceWidth;
        }
        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.stroke();

        // Glow effect
        ctx.lineWidth = 15;
        ctx.strokeStyle = `${color}22`;
        ctx.stroke();
      } else {
        analyser.getByteFrequencyData(dataArray);
        const barWidth = (canvas.width / bufferLength) * 2.5;
        let barHeight;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          barHeight = (dataArray[i] / 255) * canvas.height;
          
          ctx.fillStyle = color;
          // Gradient-like alpha fade for frequency bars
          ctx.globalAlpha = 0.8;
          ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
          
          // Secondary subtle glow bar
          ctx.globalAlpha = 0.1;
          ctx.fillRect(x - 1, canvas.height - barHeight - 2, barWidth + 2, barHeight + 4);
          
          x += barWidth + 1;
        }
        ctx.globalAlpha = 1.0;
      }
    };

    draw();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isEngineReady, mode, color]);

  return (
    <div className="w-full h-full">
      {!isEngineReady && (
        <div className="absolute inset-0 flex items-center justify-center opacity-20 italic text-[10px] font-black uppercase tracking-widest text-blue-300">
          Oscilloscope Dormant
        </div>
      )}
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};

export default function App() {
  const [activeSolfeggio, setActiveSolfeggio] = useState<SolfeggioFrequency>(528);
  const [activeEffects, setActiveEffects] = useState<Set<EffectType>>(new Set());
  const [activeAmbients, setActiveAmbients] = useState<Set<string>>(new Set());
  const [activeLoops, setActiveLoops] = useState<Set<string>>(new Set());
  const [loopVolumes, setLoopVolumes] = useState<Record<string, number>>(
    INSTRUMENTS.reduce((acc, inst) => ({ ...acc, [inst.id]: 0.5 }), { user_upload: 0.5 })
  );
  const [loopCategory, setLoopCategory] = useState<'all' | 'tonal' | 'percussion' | 'ambient'>('all');
  const [activeHarmonies, setActiveHarmonies] = useState<Set<HarmonyInterval>>(new Set());
  
  const [isCeremonyActive, setIsCeremonyActive] = useState(false);
  const [ceremonyVolume, setCeremonyVolume] = useState(0.6);
  const [ceremonyVar, setCeremonyVar] = useState<CeremonyVariation>('Classic');
  const [modulationRate, setModulationRate] = useState(5.0);
  const [modulationDepth, setModulationDepth] = useState(0.5);
  const [delaySpeed, setDelaySpeed] = useState(0.4);
  const [droneResonance, setDroneResonance] = useState(4.0);
  const [pitchBendAmount, setPitchBendAmount] = useState(0);
  const [pitchBendRate, setPitchBendRate] = useState(0.5);

  const [sensitivity, setSensitivity] = useState(0.5);
  const [masterVol, setMasterVol] = useState(0.5);
  const [bpm, setBpm] = useState(60);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isEngineReady, setIsEngineReady] = useState(false);
  
  // Visualizer Settings
  const [visualizerMode, setVisualizerMode] = useState<VisualizerMode>('waveform');
  const [visualizerColor, setVisualizerColor] = useState('#6366f1'); // Default Indigo

  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'bot', text: string}[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [zenWisdom, setZenWisdom] = useState("");

  const [userSampleName, setUserSampleName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tapTimes = useRef<number[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBeat(audioEngine.getCurrentBeat());
    }, 50);
    return () => clearInterval(timer);
  }, []);

  const startAudio = async () => {
    if (!isEngineReady && !isLoading) {
      setIsLoading(true);
      await audioEngine.init();
      setIsEngineReady(true);
      setIsLoading(false);
    }
  };

  const toggleEffect = (effect: EffectType) => {
    startAudio();
    setActiveEffects(prev => {
      const next = new Set(prev);
      if (next.has(effect)) {
        next.delete(effect);
        if (effect === EffectType.DRONE) audioEngine.toggleDrone(false);
        if (effect === EffectType.MODULATION) audioEngine.toggleModulation(false);
        if (effect === EffectType.DELAY) audioEngine.toggleDelay(false);
      } else {
        next.add(effect);
        if (effect === EffectType.DRONE) {
          audioEngine.toggleDrone(true);
          audioEngine.setDroneResonance(droneResonance);
        }
        if (effect === EffectType.MODULATION) {
          audioEngine.toggleModulation(true);
          audioEngine.setModulationDepth(modulationDepth);
        }
        if (effect === EffectType.DELAY) {
          audioEngine.toggleDelay(true);
          audioEngine.setDelaySpeed(delaySpeed);
        }
      }
      return next;
    });
  };

  const toggleHarmony = (interval: HarmonyInterval) => {
    startAudio();
    setActiveHarmonies(prev => {
      const next = new Set(prev);
      if (next.has(interval)) {
        next.delete(interval);
        audioEngine.toggleHarmony(interval, false);
      } else {
        next.add(interval);
        audioEngine.toggleHarmony(interval, true);
      }
      return next;
    });
  };

  const handleDroneResonanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setDroneResonance(val);
    audioEngine.setDroneResonance(val);
  };

  const handlePitchBendAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setPitchBendAmount(val);
    audioEngine.setPitchBendAmount(val);
  };

  const handlePitchBendRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setPitchBendRate(val);
    audioEngine.setPitchBendRate(val);
  };

  const toggleCeremonyBeat = () => {
    startAudio();
    const nextState = !isCeremonyActive;
    setIsCeremonyActive(nextState);
    audioEngine.toggleCeremony(nextState);
  };

  const handleCeremonyVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setCeremonyVolume(val);
    audioEngine.setCeremonyVolume(val);
  };

  const handleCeremonyVariation = (v: CeremonyVariation) => {
    setCeremonyVar(v);
    audioEngine.setCeremonyVariation(v);
  };

  const handleTapTempo = () => {
    startAudio();
    const now = Date.now();
    tapTimes.current = [...tapTimes.current.slice(-3), now];
    if (tapTimes.current.length >= 2) {
      const diffs = [];
      for (let i = 1; i < tapTimes.current.length; i++) {
        diffs.push(tapTimes.current[i] - tapTimes.current[i-1]);
      }
      const avg = diffs.reduce((a, b) => a + b) / diffs.length;
      const newBpm = Math.round(60000 / avg);
      if (newBpm >= 30 && newBpm <= 200) {
        setBpm(newBpm);
        audioEngine.setBpm(newBpm);
      }
    }
  };

  const toggleAmbient = (id: string) => {
    startAudio();
    setActiveAmbients(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        audioEngine.setAmbient(id, false);
      } else {
        next.add(id);
        audioEngine.setAmbient(id, true);
      }
      return next;
    });
  };

  const toggleLoop = (id: string) => {
    startAudio();
    setActiveLoops(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      audioEngine.toggleInstrumentLoop(id);
      return next;
    });
  };

  const setLoopVol = (id: string, vol: number) => {
    setLoopVolumes(prev => ({ ...prev, [id]: vol }));
    audioEngine.setLoopVolume(id, vol);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsLoading(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      await audioEngine.decodeAndSetUserSample(arrayBuffer);
      setUserSampleName(file.name);
      setIsEngineReady(true);
    } catch (err) {
      console.error("Upload error", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSolfeggioChange = (freq: SolfeggioFrequency) => {
    startAudio();
    setActiveSolfeggio(freq);
    audioEngine.setSolfeggio(freq);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setMasterVol(val);
    audioEngine.setMasterVolume(val);
  };

  const handleModRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setModulationRate(val);
    audioEngine.setModulationRate(val);
  };

  const handleModDepthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setModulationDepth(val);
    audioEngine.setModulationDepth(val);
  };

  const handleDelaySpeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setDelaySpeed(val);
    audioEngine.setDelaySpeed(val);
  };

  const askChatbot = async (msg?: string) => {
    const input = msg || chatInput;
    if (!input) return;
    setChatMessages(prev => [...prev, {role: 'user', text: input}]);
    setChatInput("");
    setIsAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: input,
        config: {
          systemInstruction: "You are an expert sound therapist. Answer concisely and with a serene, helpful tone."
        }
      });
      const text = response.text || "I am resonating with your thoughts. Please share more.";
      setChatMessages(prev => [...prev, {role: 'bot', text}]);
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, {role: 'bot', text: "The signal is fading. Please try again soon."}]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const getZenWisdom = async () => {
    setIsAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: "Provide one short, profound zen sound healing tip (max 10 words).",
      });
      setZenWisdom(response.text || "Listen to the silence between the notes.");
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiLoading(false);
    }
  };

  const speakWisdom = async (text: string) => {
    if (!text) return;
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Speak in a slow, peaceful meditation guide voice: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });
      const ctx = audioEngine.getAudioContext();
      if (!ctx) return;
      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.start();
      }
    } catch (err) {
      console.error("TTS error", err);
    }
  };

  const handleTranscription = async () => {
    setIsTranscribing(true);
    audioChunksRef.current = [];
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    mediaRecorderRef.current = recorder;
    recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
    recorder.onstop = async () => {
      const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: {
              parts: [
                { inlineData: { mimeType: 'audio/webm', data: base64 } },
                { text: "Convert this speech to text. Return only the transcription." }
              ]
            }
          });
          if (response.text) setChatInput(response.text);
        } catch (err) {
          console.error("Transcription error", err);
        } finally {
          setIsTranscribing(false);
        }
      };
      reader.readAsDataURL(blob);
    };
    recorder.start();
    setTimeout(() => {
      recorder.stop();
      stream.getTracks().forEach(t => t.stop());
    }, 3000);
  };

  const variations: CeremonyVariation[] = ['Classic', 'Heartbeat', 'Shamanic', 'Tribal', 'Steady', 'Sufi', 'Mantra', 'Ethereal', 'Gaia'];
  const harmonyIntervals: HarmonyInterval[] = ['Sub', 'Third', 'Fourth', 'Fifth', 'Octave'];

  const visualizerColors = [
    { name: 'Indigo', value: '#6366f1' },
    { name: 'Rose', value: '#fb7185' },
    { name: 'Emerald', value: '#10b981' },
    { name: 'Cyan', value: '#22d3ee' },
    { name: 'Amber', value: '#f59e0b' },
  ];

  const filteredInstruments = INSTRUMENTS.filter(inst => loopCategory === 'all' || inst.category === loopCategory);

  return (
    <div className="min-h-screen flex flex-col items-center justify-start p-4 md:p-8 space-y-8 animate-in fade-in duration-1000 pb-20 overflow-x-hidden">
      
      {isLoading && (
        <div className="fixed inset-0 z-50 glass flex flex-col items-center justify-center space-y-8 backdrop-blur-3xl">
          <div className="w-16 h-16 border-4 border-indigo-400/20 border-t-indigo-400 rounded-full animate-spin"></div>
          <p className="text-xl font-medium text-indigo-200 animate-pulse tracking-widest uppercase">Resonating...</p>
        </div>
      )}

      <header className="text-center space-y-4 max-w-2xl">
        <h1 className="text-6xl md:text-8xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-b from-white to-blue-400 drop-shadow-2xl uppercase">
          BUXKELLING
        </h1>
        <p className="text-blue-300/40 font-bold tracking-[0.4em] text-xs uppercase">Sacred Frequency & AI Sound Healing</p>
      </header>

      <div className="w-full max-w-7xl px-4 relative group">
        <h2 className="text-xs font-black text-blue-400 uppercase tracking-[0.3em] mb-4 text-center">Resonance Field</h2>
        
        <div className="w-full h-32 md:h-48 glass rounded-[2.5rem] overflow-hidden relative border border-white/5 shadow-inner">
          {/* Overlay Controls */}
          <div className="absolute top-4 right-6 flex items-center gap-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex bg-black/20 backdrop-blur-md p-1 rounded-xl border border-white/10">
              <button 
                onClick={() => setVisualizerMode('waveform')}
                className={`p-2 rounded-lg transition-all ${visualizerMode === 'waveform' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}
                title="Waveform Mode"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
              </button>
              <button 
                onClick={() => setVisualizerMode('frequency')}
                className={`p-2 rounded-lg transition-all ${visualizerMode === 'frequency' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}
                title="Spectrum Mode"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m0 0a2 2 0 002 2h2a2 2 0 002-2v-6a2 2 0 00-2-2h-2a2 2 0 00-2 2v6z" /></svg>
              </button>
            </div>
            <div className="flex bg-black/20 backdrop-blur-md p-1 rounded-xl border border-white/10 gap-1">
              {visualizerColors.map(c => (
                <button
                  key={c.value}
                  onClick={() => setVisualizerColor(c.value)}
                  className={`w-6 h-6 rounded-lg transition-all border-2 ${visualizerColor === c.value ? 'border-white' : 'border-transparent hover:scale-110'}`}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
          </div>
          
          <WaveformVisualizer 
            isEngineReady={isEngineReady} 
            mode={visualizerMode} 
            color={visualizerColor} 
          />
        </div>
      </div>

      {!isEngineReady && !isLoading && (
        <div className="fixed inset-0 z-40 bg-slate-950/90 flex items-center justify-center p-6 backdrop-blur-sm">
           <div className="glass max-w-md w-full p-10 rounded-[3.5rem] text-center space-y-8 border-indigo-500/30">
              <h2 className="text-4xl font-black text-white leading-none">ENTER THE VIBRATION</h2>
              <p className="text-blue-200/50 text-sm leading-relaxed">Experience a custom soundscape powered by Solfeggio tones, rhythmic ceremonies, and healing AI intelligence.</p>
              <button 
                onClick={startAudio}
                className="w-full py-6 bg-indigo-600 rounded-3xl font-black text-lg hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/30 active:scale-95"
              >
                START HEALING
              </button>
           </div>
        </div>
      )}

      <main className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        <div className="lg:col-span-4 space-y-6">
          
          <div className="glass rounded-[2.5rem] p-8 space-y-6 border border-white/5">
            <h2 className="text-xs font-black text-blue-400 uppercase tracking-[0.2em] flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
              Solfeggio Frequencies
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {SOLFEGGIO_FREQUENCIES.map(freq => (
                <button
                  key={freq}
                  onClick={() => handleSolfeggioChange(freq)}
                  className={`py-4 rounded-2xl transition-all duration-300 flex flex-col items-center justify-center border-2 ${
                    activeSolfeggio === freq 
                      ? 'bg-blue-600/20 border-blue-400 text-white shadow-lg shadow-blue-500/10' 
                      : 'bg-white/5 border-transparent text-blue-300/30 hover:bg-white/10'
                  }`}
                >
                  <span className="text-lg font-black">{freq}</span>
                  <span className="text-[9px] font-bold opacity-40 uppercase">Hz</span>
                </button>
              ))}
            </div>
          </div>

          <div className="glass rounded-[2.5rem] p-8 space-y-6 border border-cyan-500/20 bg-cyan-500/5">
             <h2 className="text-xs font-black text-cyan-400 uppercase tracking-[0.2em] flex items-center gap-2">
               <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]"></span>
               Harmony Creator
             </h2>
             <div className="grid grid-cols-2 gap-3">
                {harmonyIntervals.map(interval => (
                  <button
                    key={interval}
                    onClick={() => toggleHarmony(interval)}
                    className={`relative py-4 rounded-2xl border transition-all flex flex-col items-center group ${
                      activeHarmonies.has(interval)
                        ? 'bg-cyan-600/20 border-cyan-400 text-white shadow-lg shadow-cyan-500/10'
                        : 'bg-white/5 border-transparent text-cyan-300/30 hover:bg-white/10'
                    }`}
                  >
                    <span className="text-xs font-black uppercase tracking-widest">{interval}</span>
                    <span className="text-[8px] font-bold opacity-40 mt-1 uppercase">Interval</span>
                    {activeHarmonies.has(interval) && (
                      <div className="absolute top-2 right-2 w-1 h-1 rounded-full bg-cyan-400 animate-ping"></div>
                    )}
                  </button>
                ))}
             </div>
             <p className="text-[9px] text-cyan-300/40 text-center uppercase tracking-widest">Select nodes to form resonant chords</p>
          </div>

          <div className="glass rounded-[2.5rem] p-8 space-y-6 border border-indigo-500/20 bg-indigo-500/5 shadow-2xl shadow-indigo-500/5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black text-indigo-400 uppercase tracking-[0.2em]">ZEN COMPANION</h2>
              <button onClick={getZenWisdom} className="text-[9px] px-3 py-1 bg-indigo-500/10 rounded-full text-indigo-300 border border-indigo-500/20 hover:bg-indigo-500/20 transition-all uppercase font-bold">Fast Tip</button>
            </div>
            {zenWisdom && <div className="p-4 bg-indigo-500/10 rounded-2xl text-xs text-indigo-200 italic leading-relaxed animate-in fade-in slide-in-from-top-1">"{zenWisdom}"</div>}
            <div className="h-56 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
              {chatMessages.length === 0 && <p className="text-center text-[10px] text-indigo-300/30 mt-16 uppercase font-bold tracking-widest">Awaiting your intention...</p>}
              {chatMessages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-4 rounded-3xl text-[13px] leading-relaxed ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none shadow-md' : 'bg-white/10 text-blue-100 rounded-tl-none border border-white/5'}`}>
                    {m.text}
                    {m.role === 'bot' && (
                      <button onClick={() => speakWisdom(m.text)} className="mt-3 flex items-center gap-2 text-[10px] text-indigo-400 hover:text-white transition-colors uppercase font-black"><span className="text-xs">🔊</span> Narrate</button>
                    )}
                  </div>
                </div>
              ))}
              {isAiLoading && <div className="text-[9px] text-indigo-400 animate-pulse font-black uppercase tracking-widest">Resonating...</div>}
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input 
                  type="text" 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && askChatbot()}
                  placeholder="Ask for healing advice..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl pl-4 pr-10 py-4 text-sm focus:outline-none focus:border-indigo-500/50 transition-all"
                />
                <button onClick={handleTranscription} className={`absolute right-3 top-1/2 -translate-y-1/2 text-lg transition-all ${isTranscribing ? 'scale-125 brightness-150' : 'opacity-40 hover:opacity-100'}`} title="Voice Input">{isTranscribing ? '🟢' : '🎙️'}</button>
              </div>
              <button onClick={() => askChatbot()} className="bg-indigo-600 px-6 rounded-2xl font-black text-xs hover:bg-indigo-500 active:scale-95 transition-all shadow-lg shadow-indigo-600/20">SEND</button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-8">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="glass rounded-[2.5rem] p-8 space-y-6 border border-white/5">
              <h2 className="text-xs font-black text-purple-400 uppercase tracking-[0.2em]">Engine Effects</h2>
              <div className="space-y-4">
                {[EffectType.DRONE, EffectType.MODULATION, EffectType.DELAY].map(effect => (
                  <div key={effect} className={`p-5 rounded-3xl border transition-all ${activeEffects.has(effect) ? 'bg-purple-600/10 border-purple-500/30' : 'bg-white/5 border-transparent'}`}>
                    <button onClick={() => toggleEffect(effect)} className="w-full flex items-center justify-between mb-4">
                      <span className={`font-black uppercase tracking-tighter text-sm ${activeEffects.has(effect) ? 'text-white' : 'text-purple-300/40'}`}>{effect}</span>
                      <div className={`w-11 h-6 rounded-full relative transition-colors ${activeEffects.has(effect) ? 'bg-purple-500' : 'bg-slate-700'}`}><div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${activeEffects.has(effect) ? 'left-6' : 'left-1'}`} /></div>
                    </button>
                    {effect === EffectType.DRONE && activeEffects.has(EffectType.DRONE) && (
                      <div className="space-y-3 animate-in fade-in slide-in-from-top-1">
                        <div className="flex justify-between text-[10px] font-black uppercase text-purple-300/60"><span>Filter Resonance</span><span>{droneResonance.toFixed(1)}</span></div>
                        <input type="range" min="0" max="20" step="0.1" value={droneResonance} onChange={handleDroneResonanceChange} className="w-full h-1 bg-purple-900/50 rounded-full appearance-none cursor-pointer accent-purple-400" />
                      </div>
                    )}
                    {effect === EffectType.MODULATION && activeEffects.has(EffectType.MODULATION) && (
                      <div className="space-y-4 animate-in fade-in slide-in-from-top-1">
                        <div className="space-y-2">
                          <div className="flex justify-between text-[10px] font-black uppercase text-purple-300/60"><span>LFO Speed</span><span>{modulationRate.toFixed(1)}Hz</span></div>
                          <input type="range" min="0.1" max="15" step="0.1" value={modulationRate} onChange={handleModRateChange} className="w-full h-1 bg-purple-900/50 rounded-full appearance-none cursor-pointer accent-purple-400" />
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-[10px] font-black uppercase text-purple-300/60"><span>Modulation Intensity</span><span>{Math.round(modulationDepth * 100)}%</span></div>
                          <input type="range" min="0" max="1" step="0.01" value={modulationDepth} onChange={handleModDepthChange} className="w-full h-1 bg-purple-900/50 rounded-full appearance-none cursor-pointer accent-purple-400" />
                        </div>
                      </div>
                    )}
                    {effect === EffectType.DELAY && activeEffects.has(EffectType.DELAY) && (
                      <div className="space-y-4 animate-in fade-in slide-in-from-top-1">
                        <div className="space-y-2">
                          <div className="flex justify-between text-[10px] font-black uppercase text-purple-300/60"><span>Feedback Speed</span><span>{delaySpeed.toFixed(2)}s</span></div>
                          <input type="range" min="0.05" max="2.0" step="0.01" value={delaySpeed} onChange={handleDelaySpeedChange} className="w-full h-1 bg-purple-900/50 rounded-full appearance-none cursor-pointer accent-purple-400" />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <div className="p-5 rounded-3xl border border-white/5 bg-white/5 space-y-6">
                  <h3 className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Pitch Warp</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-bold text-purple-300 uppercase"><span>Bend Amount</span><span>{pitchBendAmount.toFixed(1)}</span></div>
                    <input type="range" min="0" max="10" step="0.1" value={pitchBendAmount} onChange={handlePitchBendAmountChange} className="w-full h-1 bg-slate-800 rounded-full appearance-none cursor-pointer accent-purple-500" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-bold text-purple-300 uppercase"><span>Bend Rate</span><span>{pitchBendRate.toFixed(1)}Hz</span></div>
                    <input type="range" min="0.1" max="5" step="0.1" value={pitchBendRate} onChange={handlePitchBendRateChange} className="w-full h-1 bg-slate-800 rounded-full appearance-none cursor-pointer accent-purple-500" />
                  </div>
                </div>
              </div>
            </div>

            <div className="glass rounded-[2.5rem] p-8 space-y-6 border border-orange-500/20 shadow-2xl shadow-orange-900/10 flex flex-col">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black text-orange-400 uppercase tracking-[0.2em]">Ceremony Pulse</h2>
                <button onClick={toggleCeremonyBeat} className={`w-11 h-6 rounded-full relative transition-colors ${isCeremonyActive ? 'bg-orange-500' : 'bg-slate-700'}`}><div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isCeremonyActive ? 'left-6' : 'left-1'}`} /></button>
              </div>
              <div className={`flex-1 space-y-8 transition-all duration-500 ${isCeremonyActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
                <div className="grid grid-cols-3 gap-2">
                  {variations.map(v => (
                    <button key={v} onClick={() => handleCeremonyVariation(v)} className={`py-3 rounded-2xl border text-[9px] font-black uppercase tracking-tighter transition-all ${ceremonyVar === v ? 'bg-orange-500/30 border-orange-500 text-white' : 'bg-white/5 border-transparent text-orange-300/30 hover:bg-white/10'}`}>{v}</button>
                  ))}
                </div>
                <div className="space-y-4">
                   <div className="flex justify-between text-[10px] font-black text-orange-300 uppercase tracking-widest"><span>Rhythm Volume</span><span>{Math.round(ceremonyVolume * 100)}%</span></div>
                   <input type="range" min="0" max="1.5" step="0.01" value={ceremonyVolume} onChange={handleCeremonyVolumeChange} className="w-full h-2 bg-slate-800 rounded-full appearance-none cursor-pointer accent-orange-500" />
                </div>
              </div>
              {!isCeremonyActive && <div className="flex-1 flex items-center justify-center italic text-orange-300/10 text-xs font-bold uppercase tracking-widest">Pulse is dormant</div>}
            </div>
          </div>

          <div className="glass rounded-[3rem] p-8 space-y-6 border border-emerald-500/10 shadow-xl overflow-hidden relative">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <h2 className="text-xs font-black text-emerald-400 uppercase tracking-[0.2em] flex items-center gap-3">
                Sacred Loops
                <span className="w-20 h-px bg-emerald-500/20"></span>
              </h2>
              <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5 overflow-x-auto">
                {(['all', 'tonal', 'percussion', 'ambient'] as const).map(cat => (
                  <button
                    key={cat}
                    onClick={() => setLoopCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all whitespace-nowrap ${loopCategory === cat ? 'bg-emerald-500/20 text-emerald-100' : 'text-emerald-100/30 hover:text-emerald-100/50'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredInstruments.map(inst => (
                <div 
                  key={inst.id}
                  className={`group relative overflow-hidden glass rounded-3xl p-5 border transition-all duration-500 ${activeLoops.has(inst.id) ? 'border-emerald-500/50 bg-emerald-500/10 shadow-lg shadow-emerald-500/5 scale-[1.02]' : 'border-white/5 hover:border-white/20'}`}
                >
                  <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${inst.color} opacity-[0.05] rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none group-hover:opacity-10 transition-opacity`}></div>
                  
                  <div className="flex items-center justify-between mb-4 relative z-10">
                    <button
                      onClick={() => toggleLoop(inst.id)}
                      className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${activeLoops.has(inst.id) ? 'bg-emerald-500 text-white shadow-lg' : 'bg-white/5 text-emerald-100/30 group-hover:bg-white/10'}`}
                    >
                      {activeLoops.has(inst.id) ? <Icons.Stop /> : <Icons.Play />}
                    </button>
                    <div className="text-right">
                      <span className={`block font-black text-xs uppercase tracking-tight ${activeLoops.has(inst.id) ? 'text-white' : 'text-emerald-100/50'}`}>{inst.name}</span>
                      <span className="text-[8px] font-bold opacity-30 uppercase tracking-widest">{inst.category}</span>
                    </div>
                  </div>

                  <div className="space-y-3 relative z-10">
                    <div className="flex justify-between text-[9px] font-bold text-emerald-300/40 uppercase tracking-widest">
                      <span>Mix Level</span>
                      <span>{Math.round((loopVolumes[inst.id] || 0.5) * 100)}%</span>
                    </div>
                    <input 
                      type="range"
                      min="0" max="1" step="0.01"
                      value={loopVolumes[inst.id] || 0.5}
                      onChange={(e) => setLoopVol(inst.id, parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-emerald-500 transition-all opacity-40 hover:opacity-100"
                    />
                  </div>

                  {activeLoops.has(inst.id) && (
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1 opacity-20">
                      {[0,1,2].map(i => (
                        <div key={i} className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" style={{ animationDelay: `${i * 0.2}s` }}></div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              
              <div className={`group relative glass rounded-3xl p-5 border border-dashed border-blue-500/20 bg-blue-500/5 flex flex-col justify-center gap-4 ${activeLoops.has('user_upload') ? 'border-solid border-blue-500/50 bg-blue-500/10' : ''}`}>
                 {userSampleName ? (
                    <>
                      <div className="flex items-center justify-between relative z-10">
                        <button onClick={() => toggleLoop('user_upload')} className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${activeLoops.has('user_upload') ? 'bg-blue-500 text-white shadow-lg' : 'bg-white/5 text-blue-100/30 group-hover:bg-white/10'}`}>
                          {activeLoops.has('user_upload') ? <Icons.Stop /> : <Icons.Play />}
                        </button>
                        <div className="text-right overflow-hidden">
                          <span className="block font-black text-xs uppercase tracking-tight text-white truncate w-32">{userSampleName}</span>
                          <span className="text-[8px] font-bold opacity-30 uppercase tracking-widest">User Loop</span>
                        </div>
                      </div>
                      <div className="space-y-3 relative z-10">
                        <input type="range" min="0" max="1" step="0.01" value={loopVolumes['user_upload']} onChange={(e) => setLoopVol('user_upload', parseFloat(e.target.value))} className="w-full h-1.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-blue-500 transition-all" />
                      </div>
                    </>
                 ) : (
                    <div className="flex flex-col items-center justify-center text-center space-y-2 py-4">
                       <button onClick={() => fileInputRef.current?.click()} className="w-10 h-10 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center hover:bg-blue-500/40 transition-all"><span>+</span></button>
                       <span className="text-[9px] font-black text-blue-300/40 uppercase tracking-widest">No Custom Sample</span>
                       <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="audio/*" />
                    </div>
                 )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 glass rounded-[2.5rem] p-8 space-y-6 border border-teal-500/10">
              <h2 className="text-xs font-black text-teal-400 uppercase tracking-[0.2em]">Atmospheres</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {AMBIENT_SOUNDS.map(amb => (
                  <button key={amb.id} onClick={() => toggleAmbient(amb.id)} className={`flex items-center gap-4 p-4 rounded-3xl transition-all border ${activeAmbients.has(amb.id) ? `bg-gradient-to-r ${amb.color} border-white/20 text-white shadow-xl` : 'bg-white/5 border-transparent text-teal-200/30 hover:bg-white/10'}`}>
                    <span className="text-2xl">{amb.icon}</span>
                    <span className="font-black text-[11px] uppercase tracking-widest">{amb.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="glass rounded-[2.5rem] p-8 space-y-8 border border-indigo-500/20 bg-indigo-500/5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-indigo-300 uppercase tracking-widest">Master Gain</span>
                  <span className="text-xs font-mono font-bold">{Math.round(masterVol * 100)}%</span>
                </div>
                <input type="range" min="0" max="1" step="0.01" value={masterVol} onChange={handleVolumeChange} className="w-full h-3 bg-slate-800 rounded-full appearance-none cursor-pointer accent-indigo-400" />
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-amber-200 uppercase tracking-widest">Tempo</span>
                  <span className="text-lg font-mono font-bold text-amber-100">{bpm} <span className="text-[9px] opacity-40">BPM</span></span>
                </div>
                <div className="flex gap-2">
                  <button onClick={handleTapTempo} className="flex-1 py-3 bg-amber-500/20 border-2 border-amber-500/30 rounded-2xl font-black text-[11px] text-amber-200 hover:bg-amber-500/40 active:scale-95 transition-all uppercase">TAP</button>
                  <div className="flex items-center justify-center gap-1.5 px-4 bg-white/5 rounded-2xl">
                    {[0,1,2,3].map(b => (
                      <div key={b} className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${currentBeat % 4 === b ? 'bg-amber-400 scale-125 shadow-lg shadow-amber-400/50' : 'bg-slate-700'}`}></div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-7xl py-16 flex flex-col md:flex-row items-center justify-between border-t border-white/5 opacity-30 text-[9px] font-bold tracking-[0.5em] uppercase">
        <p>© BUXKELLING TONES • HARMONIC AI ENGINE</p>
        <p className="mt-4 md:mt-0">Multimodal Healing Experience • Gemini 3 Preview</p>
      </footer>
    </div>
  );
}
