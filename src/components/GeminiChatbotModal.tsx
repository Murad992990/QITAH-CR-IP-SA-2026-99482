import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Send,
  Sparkles,
  Globe,
  MapPin,
  Trash2,
  ExternalLink,
  MessageSquare,
  Cpu,
  Navigation,
  Star,
  Loader2,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';

interface GroundingWebSource {
  title: string;
  uri: string;
}

interface GroundingMapSource {
  title: string;
  uri: string;
  placeId?: string;
}

interface GroundingReviewSnippet {
  placeTitle: string;
  snippet: string;
  uri?: string;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'model';
  text: string;
  model: string;
  webSources?: GroundingWebSource[];
  mapSources?: GroundingMapSource[];
  reviewSnippets?: GroundingReviewSnippet[];
}

interface GeminiChatbotModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  onOpenDispatch?: () => void;
  onOpenPostAd?: () => void;
  onOpenCreateStore?: () => void;
}

const MODEL_OPTIONS = [
  { id: 'gemini-4-hydrogen', labelAr: 'الوضع القياسي الموثوق (بحث ومطابقة)', labelEn: 'Standard Parts Advisor' },
  { id: 'gemini-4-carbon', labelAr: 'التشخيص الهندسي المتقدم للأعطال', labelEn: 'Deep Technical Diagnostics' },
  { id: 'gemini-4-neon', labelAr: 'الوضع التفاعلي السريع', labelEn: 'Interactive Consultation' },
  { id: 'gemini-3.1-flash-lite', labelAr: 'الرد الفوري المباشر', labelEn: 'Instant Quick Response' },
];

const WELCOME_MESSAGE: ChatTurn = {
  id: 'welcome-qitah',
  role: 'model',
  model: 'gemini-4-hydrogen',
  text: `حيّاك الله في منصة **قِطْعَة**! أبشر بسعدك 👋

أنا مستشار خدمة العملاء في منصة قطعة لقطع غيار السيارات والشاحنات والمعدات الثقيلة والسكراب في المملكة:
- **منصة إعلانية موثوقة:** المتاجر والتشاليح والأفراد يعرضون قطعهم مباشرة، وعمولة المنصة رمزية فقط بعد البيع (**1.5%** للأفراد و**3%** للتشاليح).
- **قطع مفحوصة بضمان:** فحص تشغيل وضمان يمتد من **15 إلى 90 يوماً** مع شحن لجميع مدن المملكة.
- **طرق الحجز والدفع:** دفع أونلاين أو تواصل وحجز مباشر عبر **الواتساب**.

سم، وش القطعة أو السيارة اللي تدور عليها اليوم؟`,
};

// Safe lightweight Markdown renderer without dangerouslySetInnerHTML
function renderSafeMarkdown(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed">
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={lineIdx} className="h-1" />;

        const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('* ') || /^\d+\.\s/.test(trimmed);
        const content = trimmed.replace(/^[-*]\s+/, '').replace(/^\d+\.\s+/, '');
        const segments = content.split(/(\*\*[^*]+\*\*)/g);

        const rendered = segments.map((seg, i) => {
          if (seg.startsWith('**') && seg.endsWith('**')) {
            return (
              <strong key={i} className="font-extrabold text-amber-300">
                {seg.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={i}>{seg}</React.Fragment>;
        });

        if (isBullet) {
          return (
            <div key={lineIdx} className="flex items-start gap-2 ps-1">
              <span className="text-amber-400 font-bold mt-0.5">•</span>
              <span className="flex-1">{rendered}</span>
            </div>
          );
        }

        return <p key={lineIdx}>{rendered}</p>;
      })}
    </div>
  );
}

export const GeminiChatbotModal: React.FC<GeminiChatbotModalProps> = ({
  isOpen,
  onClose,
  lang,
  onOpenDispatch,
  onOpenPostAd,
  onOpenCreateStore,
}) => {
  const { user, remoteChatMessages, saveChatMessageToFirestore, clearChatHistoryInFirestore } = useFirebase();
  const [messages, setMessages] = useState<ChatTurn[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-4-hydrogen');
  const [groundingMode, setGroundingMode] = useState<'none' | 'search' | 'maps'>('none');
  const [isSending, setIsSending] = useState(false);
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  // Load persisted messages from Firestore when signed in
  useEffect(() => {
    if (user && remoteChatMessages.length > 0) {
      setMessages([
        WELCOME_MESSAGE,
        ...remoteChatMessages.map((m) => ({
          id: m.id,
          role: m.role,
          text: m.text,
          model: m.model,
        })),
      ]);
    }
  }, [user, remoteChatMessages]);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const requestUserLocation = async (): Promise<{ latitude: number; longitude: number } | null> => {
    if (userCoords) return userCoords;
    if (!navigator.geolocation) return null;
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
          setUserCoords(coords);
          resolve(coords);
        },
        () => resolve(null),
        { timeout: 4500 }
      );
    });
  };

  const handleSend = async (overrideText?: string) => {
    const queryText = (overrideText ?? input).trim();
    if (!queryText || isSending) return;

    const userMsg: ChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: queryText,
      model: groundingMode === 'none' ? selectedModel : 'gemini-4-hydrogen',
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!overrideText) setInput('');
    setIsSending(true);

    if (user) {
      void saveChatMessageToFirestore({
        id: userMsg.id,
        role: 'user',
        text: userMsg.text,
        model: userMsg.model,
      });
    }

    try {
      let latLng = userCoords;
      if (groundingMode === 'maps' && !latLng) {
        latLng = await requestUserLocation();
      }

      const conversationPayload = nextHistory
        .filter((m) => m.id !== 'welcome-qitah')
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: conversationPayload,
          model: selectedModel,
          groundingMode,
          latLng,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Chat request failed');
      }

      const modelMsg: ChatTurn = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.text || 'أبشر، تامرني بشيء ثاني؟',
        model: data.model || selectedModel,
        webSources: data.webSources || [],
        mapSources: data.mapSources || [],
        reviewSnippets: data.reviewSnippets || [],
      };

      setMessages((prev) => [...prev, modelMsg]);

      if (user) {
        void saveChatMessageToFirestore({
          id: modelMsg.id,
          role: 'model',
          text: modelMsg.text,
          model: modelMsg.model,
        });
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          model: selectedModel,
          text: `العذر منك، صار تعثر بسيط بالاتصال (${err?.message || 'خطأ مؤقت'}). جرب ترسل رسالتك مرة ثانية أو تواصل معنا مباشرة عبر خدمة "اطلب قطعة".`,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleClear = async () => {
    const idsToDelete = messages.filter((m) => m.id !== 'welcome-qitah').map((m) => m.id);
    setMessages([WELCOME_MESSAGE]);
    if (user && idsToDelete.length > 0) {
      await clearChatHistoryInFirestore(idsToDelete);
    }
  };

  const quickStarters = [
    { label: '🚗 كيف أطلب قطعة نادرة؟', text: 'أبحث عن قطعة نادرة وما لقيتها في البحث، وش أسوي؟', mode: 'none' as const },
    { label: '📍 أقرب تشاليح الرياض على الخريطة', text: 'وش أقرب تشاليح سيارات معتمدة ومجمعات قطع غيار في الرياض؟', mode: 'maps' as const },
    { label: '🌐 أسعار قطع غيار تويوتا وفورد', text: 'ابحث لي عن متوسط أسعار مكائن وقيرات تويوتا كامري وفورد فكتوريا في السعودية حالياً', mode: 'search' as const },
    { label: '🏪 أبي أفتح متجر تشليح وأبيع', text: 'عندي تشليح وأبغى أسجل كبائع في منصة قطعة، كم العمولة وكيف الطريقة؟', mode: 'none' as const },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl h-[90vh] max-h-[820px] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                <span>{lang === 'ar' ? 'مستشار قِطْعَة المباشر لخدمة العملاء' : 'Qitah Official Parts Advisor'}</span>
                {user && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    {lang === 'ar' ? 'محفوظ سحابياً' : 'Cloud Synced'}
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-slate-400">
                {lang === 'ar'
                  ? 'استشارات القطع المباشرة · البحث الفوري · استكشاف مواقع التشاليح'
                  : 'Parts Consultation · Live Search · Yard Map Explorer'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors cursor-pointer"
              title={lang === 'ar' ? 'مسح المحادثة' : 'Clear Chat'}
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Model & Grounding Controls Bar */}
        <div className="px-4 py-2.5 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <select
              value={groundingMode === 'none' ? selectedModel : 'gemini-4-hydrogen'}
              disabled={groundingMode !== 'none'}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-amber-500 disabled:opacity-60"
            >
              {MODEL_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {lang === 'ar' ? m.labelAr : m.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setGroundingMode('none')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                groundingMode === 'none'
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{lang === 'ar' ? 'مساعد مباشر' : 'Standard'}</span>
            </button>

            <button
              type="button"
              onClick={() => setGroundingMode('search')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                groundingMode === 'search'
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-500/60'
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>{lang === 'ar' ? 'بحث قوقل المباشر' : 'Google Search'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setGroundingMode('maps');
                void requestUserLocation();
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                groundingMode === 'maps'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-emerald-500/60'
              }`}
            >
              <MapPin className="w-3 h-3" />
              <span>{lang === 'ar' ? 'خرائط قوقل القريبة' : 'Google Maps'}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 border ${
                  msg.role === 'user'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-slate-950 text-slate-100 border-slate-800'
                }`}
              >
                {msg.role === 'user' ? (
                  <p className="text-xs sm:text-sm whitespace-pre-wrap">{msg.text}</p>
                ) : (
                  renderSafeMarkdown(msg.text)
                )}

                {/* Web Search Grounding Sources */}
                {msg.webSources && msg.webSources.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800 space-y-1.5">
                    <span className="text-[10px] font-bold text-sky-400 flex items-center gap-1">
                      <Globe className="w-3 h-3" />
                      <span>{lang === 'ar' ? 'مصادر الويب الموثقة من بحث قوقل:' : 'Google Search Sources:'}</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.webSources.map((src, idx) => (
                        <a
                          key={idx}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-sky-500/30 text-[11px] text-sky-300 hover:text-white hover:border-sky-400 transition-colors"
                        >
                          <span className="max-w-[200px] truncate">{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Google Maps Grounding Links & Review Snippets */}
                {msg.mapSources && msg.mapSources.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800 space-y-2">
                    <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                      <Navigation className="w-3 h-3" />
                      <span>{lang === 'ar' ? 'مواقع على خرائط قوقل:' : 'Google Maps Locations:'}</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.mapSources.map((loc, idx) => (
                        <a
                          key={idx}
                          href={loc.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 hover:text-white hover:bg-emerald-500/20 transition-colors"
                        >
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>{loc.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))}
                    </div>

                    {msg.reviewSnippets && msg.reviewSnippets.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        {msg.reviewSnippets.slice(0, 3).map((rev, idx) => (
                          <div
                            key={idx}
                            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-amber-400 flex items-center gap-1">
                                <Star className="w-3 h-3 fill-amber-400" />
                                {rev.placeTitle}
                              </span>
                              {rev.uri && (
                                <a
                                  href={rev.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-emerald-400 hover:underline flex items-center gap-0.5"
                                >
                                  <span>خرائط</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                            </div>
                            <p className="text-slate-400 italic">"{rev.snippet}"</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <span className="text-[10px] text-slate-500 mt-1 px-1 font-mono" dir="ltr">
                {msg.model}
              </span>
            </div>
          ))}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-amber-400 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl w-fit">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{lang === 'ar' ? 'أبشر، جاري تجهيز الرد...' : 'Thinking...'}</span>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Quick Starters & Platform Shortcuts */}
        <div className="px-4 py-2 bg-slate-950/60 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5">
          {quickStarters.map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setGroundingMode(q.mode);
                void handleSend(q.text);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              {q.label}
            </button>
          ))}
          {onOpenDispatch && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDispatch();
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[11px] font-bold text-amber-400 hover:bg-amber-500 hover:text-slate-950 transition-colors cursor-pointer"
            >
              {lang === 'ar' ? 'فتح خدمة اطلب قطعة' : 'Request Part'}
            </button>
          )}
          {onOpenPostAd && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPostAd();
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              {lang === 'ar' ? 'أضف إعلان مجاني' : 'Post Ad'}
            </button>
          )}
          {onOpenCreateStore && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCreateStore();
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 transition-colors cursor-pointer"
            >
              {lang === 'ar' ? 'سجّل كبائع / تشليح' : 'Seller Onboarding'}
            </button>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-3 sm:p-4 border-t border-slate-800 bg-slate-950 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              groundingMode === 'maps'
                ? lang === 'ar'
                  ? 'اسأل عن أقرب تشليح أو ورشة في مدينتك...'
                  : 'Ask for nearby salvage yards or workshops...'
                : groundingMode === 'search'
                ? lang === 'ar'
                  ? 'ابحث في الويب عن أسعار أو مواصفات أي قطعة...'
                  : 'Search the web for part prices or specs...'
                : lang === 'ar'
                ? 'اكتب استفسارك لمساعد قِطْعَة الذكي...'
                : 'Ask Qitah Assistant anything...'
            }
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إرسال' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
