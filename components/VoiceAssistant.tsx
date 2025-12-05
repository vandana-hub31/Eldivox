
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, FunctionDeclaration, Type } from '@google/genai';
import { Mic, X, Loader2, Volume2, Activity, RefreshCw } from 'lucide-react';

interface VoiceAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerSOS: () => void;
  volume: number; // 0-100
}

// Audio utils
function decode(base64: string): Uint8Array {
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

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ isOpen, onClose, onTriggerSOS, volume }) => {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking' | 'error'>('idle');
  const [transcription, setTranscription] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  
  // Refs for audio handling
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const sessionRef = useRef<Promise<any> | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const mountedRef = useRef<boolean>(false);
  
  // Connection Guard
  const connectedRef = useRef<boolean>(false);

  // Update volume in real-time
  useEffect(() => {
    if (gainNodeRef.current) {
        gainNodeRef.current.gain.value = volume / 100;
    }
  }, [volume]);

  const cleanup = useCallback(() => {
    connectedRef.current = false;

    // Stop Media Stream immediately to release mic
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Disconnect Nodes immediately to stop processing events
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null; 
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    // Stop all audio output sources
    sourcesRef.current.forEach(s => {
        try { s.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;

    // Close session
    if (sessionRef.current) {
        sessionRef.current.then(session => {
            try {
                session.close();
            } catch (e) {
                // Ignore errors on close
            }
        }).catch(() => {});
        sessionRef.current = null;
    }

    // Close Audio Contexts
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
      inputAudioContextRef.current.close();
      inputAudioContextRef.current = null;
    }
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
      outputAudioContextRef.current.close();
      outputAudioContextRef.current = null;
    }
    
    gainNodeRef.current = null;
  }, []);

  const startSession = async () => {
      // Ensure clean state before starting
      cleanup();
      
      if (!mountedRef.current) return;
      
      setStatus('connecting');
      setTranscription('');
      setErrorMessage('');

      if (!process.env.API_KEY) {
          setStatus('error');
          setErrorMessage("API Key is missing. Please check your configuration.");
          return;
      }

      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // Setup Audio Contexts
        const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        
        // Resume contexts if suspended (browser autoplay policy)
        if (inputCtx.state === 'suspended') await inputCtx.resume();
        if (outputCtx.state === 'suspended') await outputCtx.resume();

        inputAudioContextRef.current = inputCtx;
        outputAudioContextRef.current = outputCtx;
        
        const outputNode = outputCtx.createGain();
        // Set initial volume
        outputNode.gain.value = volume / 100;
        outputNode.connect(outputCtx.destination);
        gainNodeRef.current = outputNode;

        // Get Mic Stream
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                } 
            });
            streamRef.current = stream;
        } catch (err: any) {
            console.error("Microphone permission failed:", err);
            connectedRef.current = false;
            if (mountedRef.current) {
                setStatus('error');
                const errorName = err.name || '';
                const errorMessage = err.message || '';
                
                // Handle various permission error formats
                if (errorName === 'NotAllowedError' || errorName === 'PermissionDismissedError' || errorMessage.includes('Permission dismissed')) {
                     setErrorMessage("Microphone access was denied. Please click the lock icon in your address bar to allow microphone access, then try again.");
                } else if (errorName === 'NotFoundError') {
                     setErrorMessage("No microphone found. Please connect a microphone.");
                } else {
                     setErrorMessage("Could not access microphone. " + errorMessage);
                }
            }
            return; // Stop execution
        }

        // Define Tools
        const sosTool: FunctionDeclaration = {
            name: "triggerEmergencySOS",
            description: "Activates the emergency SOS mode to call for help or notify emergency contacts.",
            parameters: {
                type: Type.OBJECT,
                properties: {}
            }
        };

        // Connect to Gemini Live
        const sessionPromise = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-09-2025',
          callbacks: {
            onopen: () => {
              if (!mountedRef.current) return;
              connectedRef.current = true;
              setStatus('listening');
              
              const source = inputCtx.createMediaStreamSource(stream);
              const processor = inputCtx.createScriptProcessor(4096, 1, 1);
              
              processor.onaudioprocess = (e) => {
                // CRITICAL CHECK: Do not process if disconnected or unmounted
                if (!connectedRef.current || !mountedRef.current || inputCtx.state === 'closed') return;

                const inputData = e.inputBuffer.getChannelData(0);
                const l = inputData.length;
                if (l === 0) return;

                const int16 = new Int16Array(l);
                for (let i = 0; i < l; i++) {
                    let s = Math.max(-1, Math.min(1, inputData[i]));
                    int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
                }
                
                const base64Data = encode(new Uint8Array(int16.buffer));
                
                // Use the session promise to ensure we only send to a resolved session
                sessionPromise.then(session => {
                    if (connectedRef.current) {
                        try {
                            session.sendRealtimeInput({
                                media: {
                                    mimeType: 'audio/pcm;rate=16000',
                                    data: base64Data
                                }
                            });
                        } catch (sendError) {
                            // Ignore send errors caused by race conditions during close
                            console.debug("Send aborted: ", sendError);
                        }
                    }
                }).catch(err => {
                    // This happens if the connect promise rejects or session closes
                    // We don't need to log it as an error, just debug
                });
              };

              source.connect(processor);
              processor.connect(inputCtx.destination);
              
              sourceRef.current = source;
              processorRef.current = processor;
            },
            onmessage: async (message: LiveServerMessage) => {
               if (!mountedRef.current || !connectedRef.current) return;

               const parts = message.serverContent?.modelTurn?.parts;
               if (parts && parts.length > 0) {
                   const text = parts[0].text;
                   if (text) setTranscription(text);
               }

               if (message.toolCall) {
                    for (const fc of message.toolCall.functionCalls) {
                        if (fc.name === 'triggerEmergencySOS') {
                            onTriggerSOS();
                            // Try to acknowledge tool call before closing
                            sessionPromise.then(session => {
                                if (connectedRef.current) {
                                    session.sendToolResponse({
                                        functionResponses: {
                                            id: fc.id,
                                            name: fc.name,
                                            response: { result: "SOS Activated" }
                                        }
                                    });
                                }
                            }).catch(() => {});
                            
                            setTranscription("Activating Emergency Protocols...");
                            onClose(); 
                            return;
                        }
                    }
               }

               const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
               if (base64Audio) {
                   setStatus('speaking');
                   const ctx = outputAudioContextRef.current;
                   if (!ctx || ctx.state === 'closed' || !gainNodeRef.current) return;

                   nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                   
                   try {
                       const audioBuffer = await decodeAudioData(
                           decode(base64Audio),
                           ctx,
                           24000,
                           1
                       );

                       const source = ctx.createBufferSource();
                       source.buffer = audioBuffer;
                       source.connect(gainNodeRef.current);
                       
                       source.addEventListener('ended', () => {
                           if (sourcesRef.current.has(source)) {
                               sourcesRef.current.delete(source);
                               if (sourcesRef.current.size === 0 && mountedRef.current && connectedRef.current) {
                                   setStatus('listening');
                               }
                           }
                       });

                       source.start(nextStartTimeRef.current);
                       nextStartTimeRef.current += audioBuffer.duration;
                       sourcesRef.current.add(source);
                   } catch (err) {
                       console.error("Audio decode error:", err);
                   }
               }
            },
            onerror: (e) => {
                console.error("Gemini Live Error Details:", e);
                connectedRef.current = false;
                
                if (mountedRef.current) {
                    setStatus('error');
                    setErrorMessage("Connection interrupted. Please try again.");
                }
                
                // Force immediate cleanup of audio processing to stop error loops
                if (processorRef.current) {
                    processorRef.current.disconnect();
                    processorRef.current.onaudioprocess = null;
                }
            },
            onclose: () => {
                connectedRef.current = false;
                if (mountedRef.current && status !== 'error') {
                    setStatus('idle');
                }
            }
          },
          config: {
              responseModalities: [Modality.AUDIO],
              systemInstruction: "You are EldiVox, a helpful and empathetic voice assistant for elderly users. You help them manage medications, schedule appointments, and answer health questions. If the user says 'Help', 'SOS', 'Emergency', or indicates they are in danger or hurt, you MUST call the 'triggerEmergencySOS' tool immediately. Do not ask for confirmation. Speak slowly and clearly. Keep answers concise.",
              tools: [{ functionDeclarations: [sosTool] }]
          }
        });
        
        sessionRef.current = sessionPromise;
        // Handle immediate connection failures
        sessionPromise.catch(err => {
            console.error("Session Connection Failed:", err);
            connectedRef.current = false;
            if (mountedRef.current) {
                setStatus('error');
                setErrorMessage("Network error. Unable to connect to assistant.");
            }
        });

      } catch (err) {
        console.error("Failed to initialize voice assistant", err);
        connectedRef.current = false;
        if (mountedRef.current) {
            setStatus('error');
            setErrorMessage("Failed to start audio system.");
        }
      }
    };

  useEffect(() => {
    mountedRef.current = true;
    if (isOpen) {
      startSession();
    } else {
      cleanup();
      setStatus('idle');
    }
    return () => {
        mountedRef.current = false;
        cleanup();
    };
  }, [isOpen, cleanup]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity">
      <div className="w-full max-w-md bg-surface rounded-3xl p-8 text-center shadow-2xl border border-border relative overflow-hidden">
        <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-muted hover:text-on-surface rounded-full hover:bg-slate-700 transition-colors"
        >
            <X size={24} />
        </button>

        <div className="mb-8 mt-4 relative">
            {/* Visualizer Circle */}
            <div className={`w-32 h-32 mx-auto rounded-full flex items-center justify-center transition-all duration-500 ${
                status === 'speaking' ? 'bg-primary shadow-[0_0_50px_rgba(59,130,246,0.5)] scale-110' :
                status === 'listening' ? 'bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.3)] animate-pulse' :
                status === 'error' ? 'bg-orange-500/20 border-2 border-orange-500' :
                'bg-slate-700'
            }`}>
                {status === 'connecting' && <Loader2 className="w-12 h-12 text-white animate-spin" />}
                {status === 'listening' && <Mic className="w-12 h-12 text-white" />}
                {status === 'speaking' && <Volume2 className="w-12 h-12 text-white animate-bounce" />}
                {status === 'error' && <Activity className="w-12 h-12 text-orange-500" />}
                {status === 'idle' && <Mic className="w-12 h-12 text-slate-400" />}
            </div>
        </div>

        <h2 className="text-2xl font-bold text-on-surface mb-2">
            {status === 'connecting' && "Connecting..."}
            {status === 'listening' && "I'm listening..."}
            {status === 'speaking' && "EldiVox Speaking..."}
            {status === 'error' && "Connection Error"}
            {status === 'idle' && "Ready"}
        </h2>
        
        <p className="text-muted min-h-[3rem] px-4">
            {status === 'error' 
                ? (errorMessage || "Something went wrong. Please try again.") 
                : (transcription || "How can I help you with your health today?")
            }
        </p>

        <div className="mt-8 flex justify-center gap-4">
            {status === 'error' ? (
                <button 
                    onClick={startSession}
                    className="px-6 py-2 rounded-full bg-primary text-white hover:bg-blue-600 transition-colors flex items-center gap-2"
                >
                    <RefreshCw size={18} />
                    Retry
                </button>
            ) : (
                <button 
                    onClick={onClose}
                    className="px-6 py-2 rounded-full bg-slate-700 text-white hover:bg-slate-600 transition-colors"
                >
                    Cancel
                </button>
            )}
        </div>
      </div>
    </div>
  );
};

export default VoiceAssistant;
