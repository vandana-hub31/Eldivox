
import React, { useState, useEffect, useRef } from 'react';
import { Phone, ShieldAlert, AlertTriangle } from 'lucide-react';
import { EmergencyContact } from '../types';

interface SOSProps {
    contacts: EmergencyContact[];
    autoStart?: boolean;
    onCancelAutoStart?: () => void;
}

const SOS: React.FC<SOSProps> = ({ contacts, autoStart, onCancelAutoStart }) => {
    const [countdown, setCountdown] = useState<number | null>(null);
    const [isActive, setIsActive] = useState(false);
    
    // Audio Refs
    const audioCtxRef = useRef<AudioContext | null>(null);
    const oscRef = useRef<OscillatorNode | null>(null);
    const gainRef = useRef<GainNode | null>(null);
    const sirenIntervalRef = useRef<any>(null);

    const startSiren = () => {
        try {
            const Ctx = window.AudioContext || (window as any).webkitAudioContext;
            const ctx = new Ctx();
            audioCtxRef.current = ctx;

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.connect(gain);
            gain.connect(ctx.destination);

            // Siren settings
            osc.type = 'sawtooth';
            osc.frequency.value = 600;
            gain.gain.value = 0.3; // Volume

            osc.start();
            oscRef.current = osc;
            gainRef.current = gain;

            // Siren modulation loop
            let rising = true;
            sirenIntervalRef.current = setInterval(() => {
                if (!osc) return;
                const now = ctx.currentTime;
                
                if (rising) {
                    osc.frequency.linearRampToValueAtTime(1200, now + 1); // Rise to 1200Hz over 1s
                } else {
                    osc.frequency.linearRampToValueAtTime(600, now + 1); // Fall to 600Hz over 1s
                }
                rising = !rising;
            }, 1000);

        } catch (e) {
            console.error("Failed to start siren:", e);
        }
    };

    const stopSiren = () => {
        if (sirenIntervalRef.current) clearInterval(sirenIntervalRef.current);
        
        if (oscRef.current) {
            try { oscRef.current.stop(); } catch(e) {}
            oscRef.current.disconnect();
            oscRef.current = null;
        }

        if (audioCtxRef.current) {
            if (audioCtxRef.current.state !== 'closed') {
                audioCtxRef.current.close();
            }
            audioCtxRef.current = null;
        }
    };

    const startEmergency = () => {
        setCountdown(5);
        startSiren();
    };

    const cancelEmergency = () => {
        setCountdown(null);
        setIsActive(false);
        stopSiren();
    };

    useEffect(() => {
        let interval: any;
        if (countdown !== null && countdown > 0) {
            interval = setInterval(() => {
                setCountdown(c => (c !== null ? c - 1 : null));
            }, 1000);
        } else if (countdown === 0) {
            setIsActive(true);
            clearInterval(interval);
        }
        return () => clearInterval(interval);
    }, [countdown]);

    // Handle Auto Start from Voice Command
    useEffect(() => {
        if (autoStart) {
            startEmergency();
            if (onCancelAutoStart) onCancelAutoStart();
        }
    }, [autoStart]);

    // Cleanup on unmount
    useEffect(() => {
        return () => stopSiren();
    }, []);

    if (isActive) {
        return (
            <div className="min-h-full flex flex-col items-center justify-center bg-red-950 p-6 text-center relative animate-pulse">
                <div className="absolute inset-0 bg-red-500/10 z-0"></div>
                <div className="z-10 bg-surface p-8 rounded-3xl border border-red-500 shadow-[0_0_50px_rgba(239,68,68,0.5)] max-w-md w-full">
                    <AlertTriangle className="w-24 h-24 text-red-500 mx-auto mb-6 animate-bounce" />
                    <h1 className="text-4xl font-bold text-on-surface mb-2">EMERGENCY ACTIVE</h1>
                    <p className="text-red-400 mb-8">Alerting contacts and emergency services...</p>
                    
                    <div className="space-y-4 mb-8">
                        {contacts.length > 0 ? contacts.map(contact => (
                             <div key={contact.id} className="flex items-center gap-4 bg-background p-4 rounded-xl border border-red-500/30">
                                <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center text-red-400">
                                    <Phone size={20} />
                                </div>
                                <div className="text-left">
                                    <p className="text-on-surface font-bold">Calling {contact.name}...</p>
                                    <p className="text-red-400 text-sm">{contact.phone}</p>
                                </div>
                             </div>
                        )) : (
                            <div className="p-4 bg-background rounded-xl border border-red-500/30 text-red-400">
                                No contacts configured. Dialing 911...
                            </div>
                        )}
                    </div>

                    <button 
                        onClick={cancelEmergency}
                        className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-4 rounded-xl shadow-lg"
                    >
                        I am Safe - Stop Alarm
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-10 max-w-4xl mx-auto h-full flex flex-col">
            <div className="mb-8 text-center md:text-left">
                <h1 className="text-3xl font-bold text-red-500 mb-2 flex items-center justify-center md:justify-start gap-3">
                    <ShieldAlert size={32} />
                    Emergency SOS
                </h1>
                <p className="text-muted">Press and hold the button below to trigger an emergency alert.</p>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center mb-12">
                 <button 
                    onClick={startEmergency}
                    className="relative w-64 h-64 rounded-full bg-gradient-to-br from-red-500 to-red-700 shadow-[0_0_60px_rgba(220,38,38,0.4)] flex flex-col items-center justify-center transition-transform active:scale-95 hover:scale-105 group"
                 >
                    {countdown !== null ? (
                        <span className="text-8xl font-bold text-white animate-ping">{countdown}</span>
                    ) : (
                        <>
                            <div className="absolute inset-0 rounded-full border-4 border-red-400/30 animate-ping"></div>
                            <ShieldAlert className="w-24 h-24 text-white mb-4" />
                            <span className="text-white font-bold text-xl uppercase tracking-wider">Click for Help</span>
                        </>
                    )}
                 </button>
                 {countdown !== null && (
                     <button 
                        onClick={cancelEmergency} 
                        className="mt-8 px-8 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-full font-bold shadow-lg transition-all"
                     >
                        Cancel Alarm
                     </button>
                 )}
            </div>

            <div className="bg-surface rounded-2xl border border-border p-6">
                <h3 className="text-lg font-semibold text-on-surface mb-4">Emergency Contacts</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {contacts.length > 0 ? contacts.map(contact => (
                        <div key={contact.id} className="flex items-center justify-between bg-background p-4 rounded-xl border border-border">
                            <div>
                                <p className="text-on-surface font-medium">{contact.name}</p>
                                <p className="text-muted text-sm">{contact.relation}</p>
                            </div>
                            <a href={`tel:${contact.phone}`} className="p-2 bg-slate-700 hover:bg-green-600 text-white rounded-full transition-colors">
                                <Phone size={18} />
                            </a>
                        </div>
                    )) : (
                        <div className="col-span-2 text-center text-muted py-4">
                            No emergency contacts set. Please add them in your profile settings.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SOS;
