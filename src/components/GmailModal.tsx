import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  FileEdit,
  Inbox,
  Loader2,
  Mail,
  MailOpen,
  PenSquare,
  RefreshCw,
  Reply,
  Search,
  Send,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { WorkspaceAuthError } from '../lib/googleForms';
import {
  GmailLabel,
  GmailMessageSummary,
  createGmailDraft,
  listGmailLabels,
  listGmailMessages,
  modifyGmailMessageLabels,
  sendGmailEmail,
  trashGmailMessage,
} from '../lib/gmail';

interface GmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
}

type GmailTab = 'inbox' | 'compose' | 'labels';

interface PendingConfirmation {
  title: string;
  message: string;
  confirmLabel: string;
  tone: 'danger' | 'amber';
  onConfirm: () => Promise<void>;
}

export const GmailModal: React.FC<GmailModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const isAr = lang === 'ar';
  const {
    user,
    workspaceAccessToken,
    connectGoogleWorkspace,
    clearWorkspaceAccessToken,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<GmailTab>('inbox');
  const [selectedLabelId, setSelectedLabelId] = useState<string>('INBOX');
  const [searchQuery, setSearchQuery] = useState('');

  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [labels, setLabels] = useState<GmailLabel[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<GmailMessageSummary | null>(null);

  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isLoadingLabels, setIsLoadingLabels] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Compose State
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');

  // Mandatory confirmation modal before sending, drafting, modifying, or trashing
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);
  const [isConfirmExecuting, setIsConfirmExecuting] = useState(false);

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof WorkspaceAuthError && err.status === 401) {
        clearWorkspaceAccessToken();
        setErrorMsg(
          isAr
            ? 'انتهت صلاحية الجلسة أو يلزم منح صلاحية Gmail. يرجى تسجيل الدخول عبر Google مجدداً.'
            : 'Session expired or lacks Gmail permission. Please sign in with Google again.'
        );
        return;
      }
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
    },
    [clearWorkspaceAccessToken, isAr]
  );

  const fetchInbox = useCallback(
    async (tokenOverride?: string, labelOverride?: string, queryOverride?: string) => {
      const token = tokenOverride || workspaceAccessToken;
      if (!token) return;
      setIsLoadingMessages(true);
      setErrorMsg(null);
      try {
        const list = await listGmailMessages(token, {
          labelId: labelOverride ?? selectedLabelId,
          query: queryOverride ?? searchQuery,
          maxResults: 20,
        });
        setMessages(list);
        if (list.length > 0) {
          setSelectedMessage((prev) =>
            prev ? list.find((m) => m.id === prev.id) || list[0] : list[0]
          );
        } else {
          setSelectedMessage(null);
        }
      } catch (err) {
        handleApiError(err);
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [workspaceAccessToken, selectedLabelId, searchQuery, handleApiError]
  );

  const fetchLabels = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || workspaceAccessToken;
      if (!token) return;
      setIsLoadingLabels(true);
      try {
        const list = await listGmailLabels(token);
        setLabels(list);
      } catch (err) {
        handleApiError(err);
      } finally {
        setIsLoadingLabels(false);
      }
    },
    [workspaceAccessToken, handleApiError]
  );

  useEffect(() => {
    if (isOpen && workspaceAccessToken && messages.length === 0) {
      void fetchInbox(workspaceAccessToken);
      void fetchLabels(workspaceAccessToken);
    }
  }, [isOpen, workspaceAccessToken, messages.length, fetchInbox, fetchLabels]);

  const handleGoogleSignIn = async () => {
    setIsAuthorizing(true);
    setErrorMsg(null);
    try {
      const token = await connectGoogleWorkspace();
      if (token) {
        await Promise.all([fetchInbox(token), fetchLabels(token)]);
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsAuthorizing(false);
    }
  };

  const applyComposeTemplate = (kind: 'quote' | 'shipping' | 'rescue') => {
    if (kind === 'quote') {
      setComposeSubject(
        isAr ? 'تسعيرة قطعة غيار من منصة قطعة' : 'Spare Part Quote — Qitah Parts Compass'
      );
      setComposeBody(
        isAr
          ? 'السلام عليكم ورحمة الله وبركاته،\n\nنفيدكم بتوفر القطعة المطلوبة بعد الفحص الفني:\n- اسم القطعة:\n- الموديل المتوافق:\n- السعر:\n- مدة الضمان: 30 يوماً\n\nللتأكيد والشحن يرجى الرد على هذه الرسالة.'
          : 'Hello,\n\nYour requested spare part is available and verified:\n- Part Name:\n- Compatible Vehicle:\n- Price:\n- Testing Warranty: 30 Days\n\nReply to confirm dispatch.'
      );
    } else if (kind === 'shipping') {
      setComposeSubject(
        isAr ? 'متابعة حالة الشحنة — منصة قطعة' : 'Shipment Status Update — Qitah'
      );
      setComposeBody(
        isAr
          ? 'السلام عليكم،\n\nنود إفادتكم بأنه تم تجهيز وشحن طلبكم رقم (...) وسيتم التواصل معكم من قبل مندوب التوصيل فور الوصول.'
          : 'Hello,\n\nYour Qitah order (#...) has been dispatched and is on the way to your city.'
      );
    } else {
      setComposeSubject(
        isAr ? 'تأكيد توجيه سطحة / خدمة أسعفني' : 'As’efni Roadside Rescue Dispatch Confirmation'
      );
      setComposeBody(
        isAr
          ? 'مرحباً،\n\nتم استلام موقع مركبتك وتوجيه أقرب كابتن سطحة من شبكة أسعفني. وقت الوصول المتوقع: 15 دقيقة.'
          : 'Hello,\n\nWe received your GPS location and dispatched the nearest As’efni flatbed captain. Estimated arrival: 15 mins.'
      );
    }
  };

  const handleReplyToSelected = () => {
    if (!selectedMessage) return;
    const emailMatch = selectedMessage.from.match(/<([^>]+)>/);
    const recipient = emailMatch ? emailMatch[1] : selectedMessage.from;
    setComposeTo(recipient);
    setComposeSubject(
      selectedMessage.subject.startsWith('Re:')
        ? selectedMessage.subject
        : `Re: ${selectedMessage.subject}`
    );
    setComposeBody(
      `\n\n--- ${isAr ? 'الرسالة الأصلية' : 'Original Message'} ---\n${selectedMessage.bodyText.slice(0, 400)}`
    );
    setActiveTab('compose');
  };

  const requestConfirmSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceAccessToken) return;
    if (!composeTo.trim() || !composeSubject.trim() || !composeBody.trim()) {
      setErrorMsg(
        isAr
          ? 'يرجى تعبئة البريد المستلم والموضوع ونص الرسالة.'
          : 'Please fill in recipient email, subject, and message body.'
      );
      return;
    }

    setPendingConfirm({
      title: isAr ? 'تأكيد إرسال رسالة عبر Gmail' : 'Confirm Sending Gmail Message',
      message: isAr
        ? `سيتم إرسال هذه الرسالة فعلياً من حسابك في Gmail إلى (${composeTo.trim()}) بعنوان "${composeSubject.trim()}". هل تريد المتابعة؟`
        : `Send this email from your Gmail account to (${composeTo.trim()}) with subject "${composeSubject.trim()}"?`,
      confirmLabel: isAr ? 'إرسال البريد الآن' : 'Send Email Now',
      tone: 'amber',
      onConfirm: async () => {
        await sendGmailEmail(workspaceAccessToken, {
          to: composeTo.trim(),
          subject: composeSubject.trim(),
          body: composeBody,
        });
        setComposeTo('');
        setComposeSubject('');
        setComposeBody('');
        setActiveTab('inbox');
        setStatusMsg(isAr ? 'تم إرسال الرسالة عبر Gmail بنجاح.' : 'Email sent via Gmail.');
        void fetchInbox(workspaceAccessToken, 'SENT', '');
        setSelectedLabelId('SENT');
      },
    });
  };

  const requestConfirmSaveDraft = () => {
    if (!workspaceAccessToken) return;
    if (!composeTo.trim() && !composeSubject.trim() && !composeBody.trim()) {
      setErrorMsg(isAr ? 'اكتب محتوى المسودة أولاً.' : 'Please enter draft content first.');
      return;
    }

    setPendingConfirm({
      title: isAr ? 'حفظ كمسودة في Gmail؟' : 'Save Draft to Gmail?',
      message: isAr
        ? `سيتم إنشاء وحفظ مسودة جديدة في صندوق مسودات Gmail بعنوان "${composeSubject.trim() || 'بدون عنوان'}".`
        : `Create and save a draft in your Gmail Drafts folder titled "${composeSubject.trim() || 'Untitled'}"?`,
      confirmLabel: isAr ? 'حفظ المسودة' : 'Save Draft',
      tone: 'amber',
      onConfirm: async () => {
        await createGmailDraft(workspaceAccessToken, {
          to: composeTo.trim(),
          subject: composeSubject.trim() || (isAr ? 'مسودة من قطعة' : 'Qitah Draft'),
          body: composeBody,
        });
        setStatusMsg(isAr ? 'تم حفظ المسودة في حساب Gmail الخاص بك.' : 'Draft saved to Gmail.');
      },
    });
  };

  const requestConfirmToggleUnread = (msg: GmailMessageSummary) => {
    if (!workspaceAccessToken) return;
    const markRead = msg.isUnread;
    setPendingConfirm({
      title: markRead
        ? isAr
          ? 'تحديد الرسالة كمقروءة؟'
          : 'Mark Message as Read?'
        : isAr
        ? 'تحديد الرسالة كغير مقروءة؟'
        : 'Mark Message as Unread?',
      message: isAr
        ? `تحديث حالة قراءة الرسالة "${msg.subject}" في Gmail؟`
        : `Update read status for "${msg.subject}" in Gmail?`,
      confirmLabel: isAr ? 'تأكيد التحديث' : 'Confirm',
      tone: 'amber',
      onConfirm: async () => {
        const updated = await modifyGmailMessageLabels(
          workspaceAccessToken,
          msg.id,
          markRead ? [] : ['UNREAD'],
          markRead ? ['UNREAD'] : []
        );
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, ...updated } : m)));
        if (selectedMessage?.id === msg.id) {
          setSelectedMessage((prev) => (prev ? { ...prev, ...updated } : prev));
        }
        setStatusMsg(isAr ? 'تم تحديث حالة الرسالة.' : 'Message status updated.');
      },
    });
  };

  const requestConfirmToggleStar = (msg: GmailMessageSummary) => {
    if (!workspaceAccessToken) return;
    const addStar = !msg.isStarred;
    setPendingConfirm({
      title: addStar
        ? isAr
          ? 'تمييز الرسالة بنجمة؟'
          : 'Star This Email?'
        : isAr
        ? 'إزالة النجمة من الرسالة؟'
        : 'Remove Star from Email?',
      message: isAr
        ? `تحديث علامة النجمة للرسالة "${msg.subject}" في Gmail؟`
        : `Update star label on "${msg.subject}"?`,
      confirmLabel: isAr ? 'تأكيد' : 'Confirm',
      tone: 'amber',
      onConfirm: async () => {
        const updated = await modifyGmailMessageLabels(
          workspaceAccessToken,
          msg.id,
          addStar ? ['STARRED'] : [],
          addStar ? [] : ['STARRED']
        );
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, ...updated } : m)));
        if (selectedMessage?.id === msg.id) {
          setSelectedMessage((prev) => (prev ? { ...prev, ...updated } : prev));
        }
        setStatusMsg(isAr ? 'تم تحديث التمييز بنجمة.' : 'Star updated.');
      },
    });
  };

  const requestConfirmArchive = (msg: GmailMessageSummary) => {
    if (!workspaceAccessToken) return;
    setPendingConfirm({
      title: isAr ? 'أرشفة الرسالة؟' : 'Archive Message?',
      message: isAr
        ? `سيتم إزالة الرسالة "${msg.subject}" من صندوق الوارد (Inbox) مع بقائها في الأرشيف. هل تريد المتابعة؟`
        : `Remove "${msg.subject}" from your Inbox and move to Archive?`,
      confirmLabel: isAr ? 'أرشفة الرسالة' : 'Archive',
      tone: 'amber',
      onConfirm: async () => {
        await modifyGmailMessageLabels(workspaceAccessToken, msg.id, [], ['INBOX']);
        setMessages((prev) => prev.filter((m) => m.id !== msg.id));
        if (selectedMessage?.id === msg.id) {
          setSelectedMessage(null);
        }
        setStatusMsg(isAr ? 'تمت أرشفة الرسالة.' : 'Message archived.');
      },
    });
  };

  const requestConfirmTrash = (msg: GmailMessageSummary) => {
    if (!workspaceAccessToken) return;
    setPendingConfirm({
      title: isAr ? 'نقل الرسالة إلى سلة مهملات Gmail؟' : 'Move Email to Gmail Trash?',
      message: isAr
        ? `هل أنت متأكد من نقل الرسالة "${msg.subject}" إلى سلة المهملات في Gmail؟`
        : `Are you sure you want to move "${msg.subject}" to Gmail Trash?`,
      confirmLabel: isAr ? 'نقل إلى سلة المهملات' : 'Move to Trash',
      tone: 'danger',
      onConfirm: async () => {
        await trashGmailMessage(workspaceAccessToken, msg.id);
        setMessages((prev) => prev.filter((m) => m.id !== msg.id));
        if (selectedMessage?.id === msg.id) {
          setSelectedMessage(null);
        }
        setStatusMsg(isAr ? 'تم نقل الرسالة إلى سلة المهملات.' : 'Moved message to Trash.');
      },
    });
  };

  const handleExecuteConfirm = async () => {
    if (!pendingConfirm) return;
    setIsConfirmExecuting(true);
    setErrorMsg(null);
    try {
      await pendingConfirm.onConfirm();
      setPendingConfirm(null);
    } catch (err) {
      setPendingConfirm(null);
      handleApiError(err);
    } finally {
      setIsConfirmExecuting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-4 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 p-4 sm:p-5 border-b border-slate-800 bg-slate-950 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                {isAr ? 'مركز بريد Gmail للتواصل والعروض' : 'Gmail Inbox & Dispatch Mail'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {isAr
                  ? 'قراءة الردود وإرسال تسعيرات القطع وتأكيدات الشحن وسطحات أسعفني مباشرة عبر Gmail'
                  : 'Read inquiries, send verified part quotes & shipping confirmations via Gmail'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth Gate or Connected Gmail Workspace */}
        {!workspaceAccessToken ? (
          <div className="p-6 sm:p-10 flex flex-col items-center justify-center text-center space-y-6 overflow-y-auto">
            <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-rose-400">
              <Mail className="w-8 h-8" />
            </div>

            <div className="max-w-lg space-y-2">
              <h3 className="text-lg sm:text-xl font-extrabold text-white">
                {isAr
                  ? 'ربط حساب Google لفتح بريد Gmail'
                  : 'Connect Google to Access Your Gmail'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {user
                  ? isAr
                    ? 'لأمانك تُحفظ صلاحية الوصول في الذاكرة المؤقتة فقط. سجّل الدخول عبر Google لتفويض قراءة وإرسال رسائل Gmail وإدارتها.'
                    : 'Access tokens stay in memory only for your protection. Sign in with Google to authorize Gmail reading, composing, and mailbox management.'
                  : isAr
                  ? 'سجّل الدخول بحسابك في Google لتصفح صندوق الوارد وإرسال التسعيرات والمسودات مباشرة من داخل منصة قطعة.'
                  : 'Sign in with Google to browse your inbox, send spare-part quotes, save drafts, and manage labels directly inside Qitah.'}
              </p>
            </div>

            {errorMsg && (
              <div className="max-w-md w-full p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            {/* Official Google Sign-In Button Styling */}
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={isAuthorizing}
              className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-[#1f1f1f] border border-[#747775]/40 font-semibold text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {isAuthorizing ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#4285F4]" />
              ) : (
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
              )}
              <span>
                {isAuthorizing
                  ? isAr
                    ? 'جاري ربط بريد Gmail...'
                    : 'Connecting Gmail...'
                  : isAr
                  ? 'تسجيل الدخول عبر Google'
                  : 'Sign in with Google'}
              </span>
            </button>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="px-4 sm:px-6 pt-3 pb-2.5 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('inbox')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    activeTab === 'inbox'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <Inbox className="w-3.5 h-3.5" />
                  <span>{isAr ? 'الرسائل والوارد' : 'Inbox & Mail'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('compose')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    activeTab === 'compose'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <PenSquare className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إنشاء رسالة / مسودة' : 'Compose / Draft'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('labels')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    activeTab === 'labels'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>
                    {isAr ? `التصنيفات (${labels.length})` : `Labels (${labels.length})`}
                  </span>
                </button>
              </div>

              {user?.email && (
                <div className="text-xs text-emerald-400 font-semibold truncate">
                  {user.email}
                </div>
              )}
            </div>

            {/* Alerts */}
            {(errorMsg || statusMsg) && (
              <div className="px-4 sm:px-6 pt-3 shrink-0 space-y-2">
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between gap-2">
                    <span>{errorMsg}</span>
                    <button
                      type="button"
                      onClick={() => setErrorMsg(null)}
                      className="text-rose-300 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                {statusMsg && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{statusMsg}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStatusMsg(null)}
                      className="text-emerald-300 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Main Content */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {/* TAB 1: Inbox & Message Reader */}
              {activeTab === 'inbox' && (
                <div className="space-y-4">
                  {/* Filter Bar */}
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                      {(
                        [
                          { id: 'INBOX', labelAr: 'الوارد', labelEn: 'Inbox' },
                          { id: 'STARRED', labelAr: 'المميزة', labelEn: 'Starred' },
                          { id: 'SENT', labelAr: 'المرسلة', labelEn: 'Sent' },
                          { id: 'DRAFT', labelAr: 'المسودات', labelEn: 'Drafts' },
                          { id: 'ALL', labelAr: 'الكل', labelEn: 'All Mail' },
                        ] as const
                      ).map((folder) => (
                        <button
                          key={folder.id}
                          type="button"
                          onClick={() => {
                            setSelectedLabelId(folder.id);
                            void fetchInbox(workspaceAccessToken, folder.id, searchQuery);
                          }}
                          className={`px-3 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                            selectedLabelId === folder.id
                              ? 'bg-amber-500/20 border border-amber-500 text-amber-400'
                              : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          {isAr ? folder.labelAr : folder.labelEn}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void fetchInbox();
                      }}
                      className="flex-1 flex gap-2"
                    >
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 right-3 rtl:right-3 rtl:left-auto ltr:left-3 ltr:right-auto" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={
                            isAr ? 'ابحث في رسائل Gmail...' : 'Search Gmail messages...'
                          }
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pr-9 pl-3 rtl:pr-9 rtl:pl-3 ltr:pl-9 ltr:pr-3 text-xs text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isLoadingMessages}
                        className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-xs font-bold text-slate-200 cursor-pointer flex items-center gap-1.5 shrink-0"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${isLoadingMessages ? 'animate-spin' : ''}`}
                        />
                        <span>{isAr ? 'تحديث' : 'Refresh'}</span>
                      </button>
                    </form>
                  </div>

                  {/* Two-Pane Message List & Reader */}
                  {isLoadingMessages ? (
                    <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                      <span className="text-xs">
                        {isAr ? 'جاري تحميل رسائل Gmail...' : 'Loading Gmail messages...'}
                      </span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
                      <p className="text-sm font-bold text-white">
                        {isAr
                          ? 'لا توجد رسائل مطابقة في هذا المجلد.'
                          : 'No matching messages in this view.'}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                      {/* List */}
                      <div className="lg:col-span-5 space-y-2 max-h-[52vh] overflow-y-auto pr-1">
                        {messages.map((msg) => {
                          const isSelected = selectedMessage?.id === msg.id;
                          return (
                            <button
                              key={msg.id}
                              type="button"
                              onClick={() => setSelectedMessage(msg)}
                              className={`w-full p-3.5 rounded-xl border text-start transition-colors cursor-pointer space-y-1 ${
                                isSelected
                                  ? 'bg-slate-950 border-amber-500'
                                  : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-xs truncate ${
                                    msg.isUnread
                                      ? 'font-extrabold text-white'
                                      : 'font-semibold text-slate-300'
                                  }`}
                                >
                                  {msg.from || msg.to || 'Gmail'}
                                </span>
                                {msg.isStarred && (
                                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                                )}
                              </div>
                              <div
                                className={`text-xs truncate ${
                                  msg.isUnread ? 'font-bold text-amber-400' : 'text-slate-200'
                                }`}
                              >
                                {msg.subject}
                              </div>
                              <div className="text-xs text-slate-400 line-clamp-1">
                                {msg.snippet}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Reader */}
                      <div className="lg:col-span-7">
                        {selectedMessage ? (
                          <div className="p-4 sm:p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
                            <div className="space-y-2 pb-3 border-b border-slate-800">
                              <h3 className="text-base font-extrabold text-white">
                                {selectedMessage.subject}
                              </h3>
                              <div className="text-xs text-slate-400 space-y-0.5">
                                <div>
                                  <strong className="text-slate-300">
                                    {isAr ? 'من: ' : 'From: '}
                                  </strong>
                                  <span dir="ltr">{selectedMessage.from}</span>
                                </div>
                                {selectedMessage.to && (
                                  <div>
                                    <strong className="text-slate-300">
                                      {isAr ? 'إلى: ' : 'To: '}
                                    </strong>
                                    <span dir="ltr">{selectedMessage.to}</span>
                                  </div>
                                )}
                                <div className="font-mono text-slate-500">
                                  {new Date(selectedMessage.internalDateMs).toLocaleString(
                                    isAr ? 'ar-SA' : 'en-US'
                                  )}
                                </div>
                              </div>

                              {/* Action Buttons (Protected by Explicit Confirmation Dialogs) */}
                              <div className="flex flex-wrap items-center gap-2 pt-2">
                                <button
                                  type="button"
                                  onClick={handleReplyToSelected}
                                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer flex items-center gap-1"
                                >
                                  <Reply className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'رد' : 'Reply'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => requestConfirmToggleUnread(selectedMessage)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-bold cursor-pointer flex items-center gap-1"
                                >
                                  {selectedMessage.isUnread ? (
                                    <MailOpen className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : (
                                    <Mail className="w-3.5 h-3.5 text-amber-400" />
                                  )}
                                  <span>
                                    {selectedMessage.isUnread
                                      ? isAr
                                        ? 'تحديد كمقروء'
                                        : 'Mark Read'
                                      : isAr
                                      ? 'تحديد كغير مقروء'
                                      : 'Mark Unread'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => requestConfirmToggleStar(selectedMessage)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-slate-200 text-xs font-bold cursor-pointer flex items-center gap-1"
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      selectedMessage.isStarred
                                        ? 'text-amber-400 fill-amber-400'
                                        : 'text-slate-400'
                                    }`}
                                  />
                                  <span>
                                    {selectedMessage.isStarred
                                      ? isAr
                                        ? 'إزالة النجمة'
                                        : 'Unstar'
                                      : isAr
                                      ? 'نجمة'
                                      : 'Star'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => requestConfirmArchive(selectedMessage)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-bold cursor-pointer flex items-center gap-1"
                                >
                                  <Archive className="w-3.5 h-3.5 text-sky-400" />
                                  <span>{isAr ? 'أرشفة' : 'Archive'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => requestConfirmTrash(selectedMessage)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-rose-500/50 text-rose-400 text-xs font-bold cursor-pointer flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'حذف' : 'Trash'}</span>
                                </button>
                              </div>
                            </div>

                            <div className="text-xs sm:text-sm text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[36vh] overflow-y-auto">
                              {selectedMessage.bodyText}
                            </div>
                          </div>
                        ) : (
                          <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400">
                            {isAr ? 'اختر رسالة لقراءة محتواها.' : 'Select a message to read.'}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: Compose / Draft Email */}
              {activeTab === 'compose' && (
                <form onSubmit={requestConfirmSendEmail} className="space-y-4">
                  {/* Qitah Quick Email Templates */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">
                      {isAr ? 'قوالب سريعة:' : 'Quick Templates:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => applyComposeTemplate('quote')}
                      className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-xs font-bold text-amber-400 cursor-pointer"
                    >
                      {isAr ? 'تسعيرة قطعة غيار' : 'Part Quote'}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyComposeTemplate('shipping')}
                      className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-xs font-bold text-emerald-400 cursor-pointer"
                    >
                      {isAr ? 'تأكيد شحن طلب' : 'Shipping Update'}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyComposeTemplate('rescue')}
                      className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-xs font-bold text-rose-400 cursor-pointer"
                    >
                      {isAr ? 'توجيه سطحة أسعفني' : 'As’efni Dispatch'}
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1">
                        {isAr ? 'البريد الإلكتروني للمستلم *' : 'Recipient Email *'}
                      </label>
                      <input
                        type="email"
                        value={composeTo}
                        onChange={(e) => setComposeTo(e.target.value)}
                        required
                        dir="ltr"
                        placeholder="customer@example.com"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1">
                        {isAr ? 'الموضوع *' : 'Subject *'}
                      </label>
                      <input
                        type="text"
                        value={composeSubject}
                        onChange={(e) => setComposeSubject(e.target.value)}
                        required
                        placeholder={
                          isAr ? 'موضوع الرسالة...' : 'Email subject...'
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1">
                        {isAr ? 'نص الرسالة *' : 'Message Body *'}
                      </label>
                      <textarea
                        rows={7}
                        value={composeBody}
                        onChange={(e) => setComposeBody(e.target.value)}
                        required
                        placeholder={
                          isAr ? 'اكتب رسالتك هنا...' : 'Write your message here...'
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={requestConfirmSaveDraft}
                      className="px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-amber-500 text-xs font-bold text-slate-200 cursor-pointer flex items-center gap-1.5"
                    >
                      <FileEdit className="w-4 h-4 text-amber-400" />
                      <span>{isAr ? 'حفظ كمسودة' : 'Save Draft'}</span>
                    </button>

                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer flex items-center gap-1.5"
                    >
                      <Send className="w-4 h-4" />
                      <span>{isAr ? 'مراجعة وإرسال البريد' : 'Review & Send'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: Labels */}
              {activeTab === 'labels' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-white">
                      {isAr ? 'تصنيفات ومجلدات Gmail' : 'Gmail Labels & Folders'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => void fetchLabels()}
                      disabled={isLoadingLabels}
                      className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-bold text-slate-300 cursor-pointer flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLabels ? 'animate-spin' : ''}`} />
                      <span>{isAr ? 'تحديث' : 'Refresh'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {labels.map((lbl) => (
                      <button
                        key={lbl.id}
                        type="button"
                        onClick={() => {
                          setSelectedLabelId(lbl.id);
                          setActiveTab('inbox');
                          void fetchInbox(workspaceAccessToken, lbl.id, searchQuery);
                        }}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-start flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Tag className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="text-xs font-bold text-white truncate">{lbl.name}</span>
                        </div>
                        <span className="text-xs font-mono text-slate-400 shrink-0">
                          {lbl.type === 'user' ? (isAr ? 'مخصص' : 'Custom') : isAr ? 'نظام' : 'System'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Explicit User Confirmation Dialog for Send / Draft / Modify / Trash */}
        {pendingConfirm && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm"
            onClick={() => !isConfirmExecuting && setPendingConfirm(null)}
          >
            <div
              className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    pendingConfirm.tone === 'danger'
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    {pendingConfirm.title}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {pendingConfirm.message}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  disabled={isConfirmExecuting}
                  onClick={() => setPendingConfirm(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer disabled:opacity-50"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={isConfirmExecuting}
                  onClick={() => void handleExecuteConfirm()}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-50 flex items-center gap-1.5 ${
                    pendingConfirm.tone === 'danger'
                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {isConfirmExecuting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{pendingConfirm.confirmLabel}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
