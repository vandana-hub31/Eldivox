
import React, { useEffect, useRef } from 'react';
import { Check, Clock, Pill, Tablets, Syringe, Bell } from 'lucide-react';

interface AlarmOverlayProps {
  title: string;
  subtitle: string;
  type: 'medication' | 'reminder';
  iconType?: 'pill' | 'bottle' | 'injection';
  onDismiss: () => void;
  onSnooze: () => void;
}

const AlarmOverlay: React.FC<AlarmOverlayProps> = ({ title, subtitle, type, iconType, onDismiss, onSnooze }) => {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<any>(null);

  useEffect(() => {
    // Initialize Audio Context
    try {
        const Ctx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new Ctx();
        audioCtxRef.current = ctx;

        const playBeep = () => {
            if (ctx.state === 'suspended') ctx.resume();
            
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
            osc.frequency.setValueAtTime(440, ctx.currentTime + 0.1); // Drop to A4
            
            gain.gain.setValueAtTime(0.5, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
            
            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.5);
        };

        const speak = () => {
            if ('speechSynthesis' in window) {
                // Cancel any ongoing speech to prevent overlapping
                window.speechSynthesis.cancel();
                
                const text = `It's time for ${title}`;
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.rate = 0.9;
                utterance.pitch = 1;
                utterance.volume = 1;
                
                window.speechSynthesis.speak(utterance);
            }
        };

        const triggerAlert = () => {
            playBeep();
            // Wait for beep to finish before speaking
            setTimeout(speak, 600);
        };

        // Initial trigger
        triggerAlert();

        // Loop every 5 seconds to avoid overlapping speech
        intervalRef.current = setInterval(() => {
            triggerAlert();
        }, 5000);

    } catch (e) {
        console.error("Audio Context Error", e);
    }

    return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (audioCtxRef.current) audioCtxRef.current.close();
        // Stop speaking when component unmounts
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
    };
  }, [title]);

  const getIcon = () => {
    if (type === 'medication') {
        switch (iconType) {
            case 'bottle': return <Tablets size={48} className="text-white" />;
            case 'injection': return <Syringe size={48} className="text-white" />;
            case 'pill':
            default: return <Pill size={48} className="text-white" />;
        }
    }
    return <Bell size={48} className="text-white" />;
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-surface border-2 border-primary rounded-3xl p-8 max-w-md w-full text-center shadow-[0_0_100px_rgba(59,130,246,0.3)] relative overflow-hidden">
        
        {/* Animated Background Rings */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/20 rounded-full animate-ping opacity-20 pointer-events-none"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-primary/30 rounded-full animate-pulse opacity-30 pointer-events-none"></div>

        <div className="relative z-10">
            <div className="w-24 h-24 bg-primary rounded-full mx-auto mb-6 flex items-center justify-center shadow-lg animate-bounce">
                {getIcon()}
            </div>

            <h2 className="text-3xl font-bold text-white mb-2">{type === 'medication' ? 'Medication Reminder' : 'Reminder'}</h2>
            <p className="text-slate-300 text-lg mb-8">
                It's time: <span className="text-primary font-bold">{title}</span>
                <br/>
                <span className="text-sm text-slate-400">{subtitle}</span>
            </p>

            <div className="flex flex-col gap-4">
                <button 
                    onClick={onDismiss}
                    className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02] shadow-lg shadow-green-500/25"
                >
                    <Check size={24} />
                    {type === 'medication' ? 'Mark as Taken' : 'Done'}
                </button>

                <button 
                    onClick={onSnooze}
                    className="w-full bg-slate-700 hover:bg-slate-600 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
                >
                    <Clock size={24} />
                    Snooze (10m)
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default AlarmOverlay;
