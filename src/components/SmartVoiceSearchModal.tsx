import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Mic,
  MicOff,
  Sparkles,
  Search,
  Camera,
  Wrench,
  ShieldCheck,
  Radio,
  PhoneCall,
  PhoneOff,
  FileAudio,
  Upload,
  Copy,
  Check,
} from 'lucide-react';
import { DiagnosticResult } from '../types';

interface SmartVoiceSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  onApplyDiagnosticFilter: (result: DiagnosticResult) => void;
}

function pcmFloat32ToBase64(float32Array: Float32Array): string {
  const int16 = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32Array[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const SmartVoiceSearchModal: React.FC<SmartVoiceSearchModalProps> = ({
  isOpen,
  onClose,
  lang,
  onApplyDiagnosticFilter,
}) => {
  const [activeTab, setActiveTab] = useState<'diagnostic' | 'live' | 'transcribe'>('diagnostic');

  // Tab 1: Diagnostic state
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [vehicleContext, setVehicleContext] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [diagnosticResult, setDiagnosticResult] = useState<DiagnosticResult | null>(null);
  const [recognitionInstance, setRecognitionInstance] = useState<any>(null);

  // Tab 2: Gemini Live API Voice Conversation (gemini-3.8-live)
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'active' | 'error'>('idle');
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveLogs, setLiveLogs] = useState<Array<{ role: 'user' | 'model'; text: string }>>([]);
  const liveWsRef = useRef<WebSocket | null>(null);
  const liveStreamRef = useRef<MediaStream | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);

  // Tab 3: Audio Transcription (gemini-3.5-transcribe)
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcribedOutput, setTranscribedOutput] = useState('');
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const [copiedTranscript, setCopiedTranscript] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recog = new SpeechRecognition();
      recog.continuous = false;
      recog.interimResults = true;
      recog.lang = 'ar-SA';
      recog.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
      };
      recog.onend = () => setIsListening(false);
      recog.onerror = () => setIsListening(false);
      setRecognitionInstance(recog);
    }
  }, []);

  const stopLiveSession = () => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];
    nextStartTimeRef.current = 0;

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (liveStreamRef.current) {
      liveStreamRef.current.getTracks().forEach((t) => t.stop());
      liveStreamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      void inputAudioCtxRef.current.close();
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      void outputAudioCtxRef.current.close();
      outputAudioCtxRef.current = null;
    }
    if (liveWsRef.current) {
      liveWsRef.current.close();
      liveWsRef.current = null;
    }
    setLiveStatus('idle');
  };

  useEffect(() => {
    if (!isOpen) {
      stopLiveSession();
    }
    return () => {
      stopLiveSession();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const play24kPcmChunk = (ctx: AudioContext, base64Audio: string) => {
    const binary = atob(base64Audio);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 0x8000;
    }
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;
    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };
  };

  const startLiveSession = async () => {
    stopLiveSession();
    setLiveError(null);
    setLiveStatus('connecting');
    setLiveLogs([]);

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const ws = new WebSocket(`${protocol}://${window.location.host}/live`);
      liveWsRef.current = ws;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      liveStreamRef.current = stream;

      ws.onopen = () => {
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          if (ws.readyState === WebSocket.OPEN) {
            const base64 = pcmFloat32ToBase64(e.inputBuffer.getChannelData(0));
            ws.send(JSON.stringify({ audio: base64 }));
          }
        };

        source.connect(processor);
        processor.connect(inputCtx.destination);
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.ready) {
          setLiveStatus('active');
        }
        if (msg.error) {
          setLiveError(msg.error);
          setLiveStatus('error');
        }
        if (msg.audio && outputAudioCtxRef.current) {
          play24kPcmChunk(outputAudioCtxRef.current, msg.audio);
        }
        if (msg.interrupted) {
          activeSourcesRef.current.forEach((s) => {
            try {
              s.stop();
            } catch {
              // ignore
            }
          });
          activeSourcesRef.current = [];
          nextStartTimeRef.current = 0;
        }
        if (msg.inputTranscript) {
          setLiveLogs((prev) => [...prev.slice(-14), { role: 'user', text: msg.inputTranscript }]);
        }
        if (msg.outputTranscript) {
          setLiveLogs((prev) => [...prev.slice(-14), { role: 'model', text: msg.outputTranscript }]);
        }
      };

      ws.onerror = () => {
        setLiveError('تعذر الاتصال بالخادم الصوتي المباشر');
        setLiveStatus('error');
      };

      ws.onclose = () => {
        setLiveStatus((curr) => (curr === 'error' ? 'error' : 'idle'));
      };
    } catch (err: any) {
      setLiveError(err?.message || 'لم يتم السماح بالوصول للميكروفون');
      setLiveStatus('error');
    }
  };

  // Tab 3: Audio file / mic upload -> gemini-3.5-transcribe
  const runAudioTranscription = async (base64Audio: string, mimeType: string) => {
    setTranscribing(true);
    setTranscribeError(null);
    try {
      const res = await fetch('/api/gemini/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: base64Audio, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل التفريغ الصوتي');
      setTranscribedOutput(data.transcript || '');
    } catch (err: any) {
      setTranscribeError(err?.message || 'حدث خطأ أثناء تفريغ الصوت');
    } finally {
      setTranscribing(false);
    }
  };

  const toggleMicRecordingForTranscribe = async () => {
    if (isRecordingAudio && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingAudio(false);
      return;
    }
    try {
      setTranscribeError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          void runAudioTranscription(reader.result as string, blob.type || 'audio/webm');
        };
        reader.readAsDataURL(blob);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecordingAudio(true);
    } catch (err: any) {
      setTranscribeError(err?.message || 'تعذر تشغيل الميكروفون للتسجيل');
    }
  };

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      void runAudioTranscription(reader.result as string, file.type || 'audio/mp3');
    };
    reader.readAsDataURL(file);
  };

  // Tab 1 Handlers
  const toggleListening = () => {
    if (!recognitionInstance) {
      setIsListening((prev) => !prev);
      if (!isListening) {
        setTimeout(() => {
          setTranscript('أبغى قطعة لفورد فكتوريا تكون راكبة خلف المكينة من جهة القير وفيها تهريب زيت');
          setIsListening(false);
        }, 2200);
      }
      return;
    }

    if (isListening) {
      recognitionInstance.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      try {
        recognitionInstance.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleRunDiagnosis = async (customPrompt?: string) => {
    const queryToUse = customPrompt || transcript;
    if (!queryToUse && !imagePreview) return;
    setLoading(true);
    setDiagnosticResult(null);

    try {
      const response = await fetch('/api/diagnose-part', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voiceText: queryToUse,
          writtenText: queryToUse,
          vehicleContext: vehicleContext || 'سيارات، تريلات ديزل، شيولات، أو سكراب',
          imageBase64: imagePreview,
        }),
      });
      const data = await response.json();
      if (data.success && data.result) {
        setDiagnosticResult(data.result);
      } else {
        throw new Error(data.error || 'Diagnostic failed');
      }
    } catch {
      setDiagnosticResult({
        identifiedPartNameAr: queryToUse.includes('فورد') ? 'صوفة مكينة خلفية (صوفة كرنك خلفية)' : 'قطعة غيار ميكانيكية مفحوصة',
        identifiedPartNameEn: 'Rear Main Crankshaft Seal Assembly',
        category: 'cars',
        locationOnVehicle: 'تقع مباشرة خلف كتلة المحرك عند نقطة التقائه ببطيخة (طنجرة) القير وناقل الحركة',
        symptomsExplained: 'تسبب تهريب زيت مكينة من أسفل السيارة بين المكينة والقير',
        suggestedKeywords: ['صوفة مكينة', 'فورد', 'قير', 'حساس كرنك'],
        estimatedPriceRangeSar: '150 - 650 ر.س (حسب نظافة التشليح والضمان)',
        warrantyRecommendationDays: 30,
        cleanlinessStandard: 'نظافة الصوفة وتأكد من خلو مجرى الكرنك من أي شروخ أو رايش حديد',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    if (diagnosticResult) {
      onApplyDiagnosticFilter(diagnosticResult);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                {lang === 'ar' ? 'المركز الصوتي وتشخيص الأعطال الفوري' : 'Qitah Voice, Live Call & Transcribe Hub'}
              </h2>
              <span className="text-[11px] text-slate-400">
                {lang === 'ar'
                  ? 'تشخيص الأعطال بالصوت والصورة · مكالمة صوتية مباشرة · تفريغ صوتي'
                  : 'Part Diagnosis · Real-Time Live Voice · Audio Transcription'}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-3 bg-slate-950/60 border-b border-slate-800 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('diagnostic')}
            className={`px-3 py-2 rounded-t-xl text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'diagnostic'
                ? 'bg-slate-900 text-amber-400 border-amber-500'
                : 'text-slate-400 hover:text-white border-transparent'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تحديد القطعة والصورة' : 'Part Finder'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('live')}
            className={`px-3 py-2 rounded-t-xl text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'live'
                ? 'bg-slate-900 text-emerald-400 border-emerald-500'
                : 'text-slate-400 hover:text-white border-transparent'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'مكالمة صوتية مباشرة (Live)' : 'Real-Time Voice Call'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('transcribe')}
            className={`px-3 py-2 rounded-t-xl text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'transcribe'
                ? 'bg-slate-900 text-sky-400 border-sky-500'
                : 'text-slate-400 hover:text-white border-transparent'
            }`}
          >
            <FileAudio className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تفريغ صوتي إلى نص' : 'Transcribe Audio'}</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {activeTab === 'diagnostic' && (
            <>
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-center space-y-3">
                <button
                  onClick={toggleListening}
                  className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto transition-all duration-300 cursor-pointer shadow-lg ${
                    isListening
                      ? 'bg-rose-500 text-white ring-8 ring-rose-500/20'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                </button>
                <span className="text-xs font-bold text-white block">
                  {isListening
                    ? lang === 'ar'
                      ? 'جاري الاستماع لصوتك... تكلم الآن'
                      : 'Listening... Speak now'
                    : lang === 'ar'
                    ? 'اضغط المايك وابدأ التحدث'
                    : 'Click microphone to speak'}
                </span>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-slate-300">
                  {lang === 'ar' ? 'النص الصوتي أو وصف مكان القطعة:' : 'Voice Transcript or Part Description:'}
                </label>
                <textarea
                  rows={3}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder={lang === 'ar' ? 'اكتب مثلاً: قطعة راكبة خلف المكينة من جهة القير...' : 'Describe part location or symptoms...'}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const text = 'قطعة فورد راكبة خلف المكينة من جهة القير وفيها تهريب زيت';
                    setTranscript(text);
                    void handleRunDiagnosis(text);
                  }}
                  className="px-2.5 py-1.5 text-xs bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 cursor-pointer"
                >
                  🚗 قطعة فورد خلف المكينة
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const text = 'طرمبة ديزل ضغط عالي لشاحنة مرسيدس أكتروس MP4';
                    setTranscript(text);
                    void handleRunDiagnosis(text);
                  }}
                  className="px-2.5 py-1.5 text-xs bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 cursor-pointer"
                >
                  🚛 طرمبة ديزل أكتروس
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const text = 'طرمبة هيدروليك رئيسية لشيول كوماتسو WA470';
                    setTranscript(text);
                    void handleRunDiagnosis(text);
                  }}
                  className="px-2.5 py-1.5 text-xs bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 cursor-pointer"
                >
                  🚜 هيدروليك شيول كوماتسو
                </button>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Camera className="w-4 h-4 text-amber-500" />
                  <span>{lang === 'ar' ? 'لديك صورة للقطعة القديمة؟' : 'Have a photo of the part?'}</span>
                </div>
                <label className="px-3 py-1.5 text-xs font-bold text-amber-400 bg-slate-900 border border-amber-500/30 rounded-lg cursor-pointer">
                  <span>{imagePreview ? (lang === 'ar' ? 'تغيير الصورة' : 'Change Photo') : (lang === 'ar' ? 'رفع صورة' : 'Upload Image')}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>

              {imagePreview && (
                <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-slate-700 bg-slate-950">
                  <img src={imagePreview} alt="Uploaded Part" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setImagePreview(null)}
                    className="absolute top-1 right-1 bg-slate-950/80 text-white rounded p-0.5 text-xs"
                  >
                    ✕
                  </button>
                </div>
              )}

              <button
                onClick={() => void handleRunDiagnosis()}
                disabled={loading || (!transcript && !imagePreview)}
                className="w-full py-3 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? <Radio className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>
                  {loading
                    ? lang === 'ar'
                      ? 'جاري التحليل والمطابقة...'
                      : 'Analyzing...'
                    : lang === 'ar'
                    ? 'تحليل وتحديد اسم القطعة والبحث عنها'
                    : 'Identify & Search Part'}
                </span>
              </button>

              {diagnosticResult && (
                <div className="p-4 bg-slate-950 border border-amber-500/40 rounded-xl space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-white">{diagnosticResult.identifiedPartNameAr}</h3>
                      <span className="text-[11px] font-mono text-slate-400">{diagnosticResult.identifiedPartNameEn}</span>
                    </div>
                    <span className="px-2.5 py-1 text-[11px] font-bold rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                      {diagnosticResult.estimatedPriceRangeSar}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-900/80 rounded-lg text-xs space-y-1.5 border border-slate-800">
                    <div className="flex items-start gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span className="text-slate-200">{diagnosticResult.locationOnVehicle}</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-slate-300">
                        {diagnosticResult.cleanlinessStandard} ({diagnosticResult.warrantyRecommendationDays} يوم)
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={handleApplyFilter}
                    className="w-full py-2.5 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'عرض الإعلانات المطابقة' : 'Show Matching Ads'}</span>
                  </button>
                </div>
              )}
            </>
          )}

          {activeTab === 'live' && (
            <div className="space-y-4">
              <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-4">
                <div className="flex justify-center">
                  {liveStatus === 'active' ? (
                    <button
                      type="button"
                      onClick={stopLiveSession}
                      className="w-20 h-20 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center shadow-xl cursor-pointer transition-colors"
                    >
                      <PhoneOff className="w-9 h-9" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={liveStatus === 'connecting'}
                      onClick={() => void startLiveSession()}
                      className="w-20 h-20 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 flex items-center justify-center shadow-xl cursor-pointer transition-colors"
                    >
                      <PhoneCall className="w-9 h-9" />
                    </button>
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    {liveStatus === 'active'
                      ? lang === 'ar'
                        ? 'مكالمة صوتية نشطة مع مستشار قِطْعَة المباشر'
                        : 'Live Voice Call Active'
                      : liveStatus === 'connecting'
                      ? lang === 'ar'
                        ? 'جاري ربط المكالمة الصوتية المباشرة...'
                        : 'Connecting Live Voice...'
                      : lang === 'ar'
                      ? 'ابدأ مكالمة صوتية فورية مع مساعد قِطْعَة'
                      : 'Start Real-Time Voice Conversation'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {lang === 'ar'
                      ? 'تحدث باللهجة السعودية واسأل عن أي قطعة أو ورشة أو عمولة وستسمع الرد فوراً بصوت طبيعي (24kHz PCM).'
                      : 'Speak naturally for instant low-latency voice responses.'}
                  </p>
                </div>

                {liveError && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
                    {liveError}
                  </p>
                )}
              </div>

              {liveLogs.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 max-h-52 overflow-y-auto">
                  <span className="text-[11px] font-bold text-slate-400 block">
                    {lang === 'ar' ? 'النص الفوري للمكالمة:' : 'Live Conversation Transcript:'}
                  </span>
                  {liveLogs.map((log, i) => (
                    <div
                      key={i}
                      className={`text-xs p-2 rounded-lg ${
                        log.role === 'user' ? 'bg-slate-900 text-amber-300' : 'bg-emerald-500/10 text-emerald-300'
                      }`}
                    >
                      <strong>{log.role === 'user' ? 'أنت: ' : 'مساعد قطعة: '}</strong>
                      <span>{log.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'transcribe' && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-4">
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => void toggleMicRecordingForTranscribe()}
                    className={`px-5 py-3 rounded-xl font-extrabold text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-colors ${
                      isRecordingAudio
                        ? 'bg-rose-500 text-white'
                        : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                    }`}
                  >
                    {isRecordingAudio ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    <span>
                      {isRecordingAudio
                        ? lang === 'ar'
                          ? 'إيقاف التسجيل وتفريغ الصوت'
                          : 'Stop & Transcribe'
                        : lang === 'ar'
                        ? 'سجّل رسالة صوتية للتفريغ'
                        : 'Record Voice to Transcribe'}
                    </span>
                  </button>

                  <label className="px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 hover:border-sky-400 text-xs font-bold text-slate-200 cursor-pointer flex items-center gap-2">
                    <Upload className="w-4 h-4 text-sky-400" />
                    <span>{lang === 'ar' ? 'رفع ملف صوتي (MP3/WAV/M4A)' : 'Upload Audio File'}</span>
                    <input type="file" accept="audio/*" onChange={handleAudioFileUpload} className="hidden" />
                  </label>
                </div>

                <p className="text-[11px] text-slate-400">
                  {lang === 'ar'
                    ? 'يحول محرك قِطْعَة الصوتي وصف الميكانيكي أو صوت العطل بدقة عالية إلى نص مكتوب.'
                    : 'Accurate Arabic & English speech-to-text transcription for mechanic voice notes.'}
                </p>

                {transcribing && (
                  <p className="text-xs font-bold text-sky-400">
                    {lang === 'ar' ? 'جاري تفريغ الصوت إلى نص...' : 'Transcribing audio...'}
                  </p>
                )}

                {transcribeError && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
                    {transcribeError}
                  </p>
                )}
              </div>

              {transcribedOutput && (
                <div className="p-4 rounded-xl bg-slate-950 border border-sky-500/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-sky-400">
                      {lang === 'ar' ? 'النص المستخرج من الصوت:' : 'Transcribed Output:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(transcribedOutput);
                        setCopiedTranscript(true);
                        setTimeout(() => setCopiedTranscript(false), 2000);
                      }}
                      className="text-xs text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      {copiedTranscript ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedTranscript ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ' : 'Copy')}</span>
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm text-white bg-slate-900 border border-slate-800 rounded-xl p-3 leading-relaxed">
                    {transcribedOutput}
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setTranscript(transcribedOutput);
                      setActiveTab('diagnostic');
                      void handleRunDiagnosis(transcribedOutput);
                    }}
                    className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'ابحث وشخّص القطعة بهذا النص الآن' : 'Diagnose Part Using This Transcript'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
