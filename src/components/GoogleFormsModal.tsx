import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  ExternalLink,
  FilePlus2,
  FileText,
  FolderSearch,
  ListChecks,
  Loader2,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  DriveFormFile,
  GoogleFormResource,
  GoogleFormResponseItem,
  QitahFormTemplateKey,
  WorkspaceAuthError,
  batchUpdateGoogleForm,
  buildTemplateRequests,
  createGoogleForm,
  extractGoogleFormId,
  getGoogleForm,
  getGoogleFormResponses,
  listGoogleFormsInDrive,
  trashGoogleFormFile,
} from '../lib/googleForms';

interface GoogleFormsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
}

type FormsTab = 'library' | 'create' | 'inspector';
type InspectorSubTab = 'questions' | 'responses';

interface PendingConfirmation {
  title: string;
  message: string;
  confirmLabel: string;
  tone: 'danger' | 'amber';
  onConfirm: () => Promise<void>;
}

export const GoogleFormsModal: React.FC<GoogleFormsModalProps> = ({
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

  const [activeTab, setActiveTab] = useState<FormsTab>('library');
  const [inspectorTab, setInspectorTab] = useState<InspectorSubTab>('questions');
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [isLoadingForm, setIsLoadingForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [driveForms, setDriveForms] = useState<DriveFormFile[]>([]);
  const [driveSearch, setDriveSearch] = useState('');
  const [directFormInput, setDirectFormInput] = useState('');

  const [selectedForm, setSelectedForm] = useState<GoogleFormResource | null>(null);
  const [formResponses, setFormResponses] = useState<GoogleFormResponseItem[]>([]);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Create Form State
  const [selectedTemplate, setSelectedTemplate] = useState<QitahFormTemplateKey>('special_part_request');
  const [newFormTitle, setNewFormTitle] = useState(
    isAr ? 'استمارة طلب قطعة غيار خاصة — منصة قطعة' : 'Qitah Special Part Request Form'
  );
  const [newFormDescription, setNewFormDescription] = useState(
    isAr
      ? 'يرجى تعبئة بيانات المركبة والقطعة المطلوبة ليتم تحويل طلبك إلى التشاليح المعتمدة.'
      : 'Fill in your vehicle and part details to route your request to verified salvage yards.'
  );

  // Inspector Edit Form Info State
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');

  // Add Question State
  const [newQuestionTitle, setNewQuestionTitle] = useState('');
  const [newQuestionType, setNewQuestionType] = useState<'short' | 'paragraph' | 'radio'>('short');
  const [newQuestionOptions, setNewQuestionOptions] = useState(
    isAr ? 'نعم, لا' : 'Yes, No'
  );
  const [newQuestionRequired, setNewQuestionRequired] = useState(true);

  // Mandatory explicit confirmation dialog for mutating / destructive operations
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);
  const [isConfirmExecuting, setIsConfirmExecuting] = useState(false);

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof WorkspaceAuthError && err.status === 401) {
        clearWorkspaceAccessToken();
        setErrorMsg(
          isAr
            ? 'انتهت صلاحية جلسة Google Forms أو لم تُمنح الصلاحية. يرجى تسجيل الدخول عبر Google مجدداً.'
            : 'Google Forms session expired or lacks permission. Please sign in with Google again.'
        );
        return;
      }
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
    },
    [clearWorkspaceAccessToken, isAr]
  );

  const loadDriveForms = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || workspaceAccessToken;
      if (!token) return;
      setIsLoadingDrive(true);
      setErrorMsg(null);
      try {
        const files = await listGoogleFormsInDrive(token);
        setDriveForms(files);
      } catch (err) {
        handleApiError(err);
      } finally {
        setIsLoadingDrive(false);
      }
    },
    [workspaceAccessToken, handleApiError]
  );

  useEffect(() => {
    if (isOpen && workspaceAccessToken && driveForms.length === 0) {
      void loadDriveForms(workspaceAccessToken);
    }
  }, [isOpen, workspaceAccessToken, driveForms.length, loadDriveForms]);

  const openFormDetails = useCallback(
    async (rawFormId: string, tokenOverride?: string) => {
      const token = tokenOverride || workspaceAccessToken;
      if (!token) return;
      const safeId = extractGoogleFormId(rawFormId);
      if (!safeId) {
        setErrorMsg(
          isAr
            ? 'يرجى إدخال معرف نموذج أو رابط Google Forms صحيح.'
            : 'Please enter a valid Google Form ID or URL.'
        );
        return;
      }

      setIsLoadingForm(true);
      setErrorMsg(null);
      setStatusMsg(null);
      try {
        const [formDoc, responses] = await Promise.all([
          getGoogleForm(token, safeId),
          getGoogleFormResponses(token, safeId).catch(() => []),
        ]);
        setSelectedForm(formDoc);
        setEditTitle(formDoc.info?.title || '');
        setEditDescription(formDoc.info?.description || '');
        setFormResponses(responses);
        setActiveTab('inspector');
      } catch (err) {
        handleApiError(err);
      } finally {
        setIsLoadingForm(false);
      }
    },
    [workspaceAccessToken, handleApiError, isAr]
  );

  const handleGoogleSignIn = async () => {
    setIsAuthorizing(true);
    setErrorMsg(null);
    try {
      const token = await connectGoogleWorkspace();
      if (token) {
        await loadDriveForms(token);
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleTemplateSelect = (tpl: QitahFormTemplateKey) => {
    setSelectedTemplate(tpl);
    if (tpl === 'special_part_request') {
      setNewFormTitle(
        isAr ? 'استمارة طلب قطعة غيار خاصة — منصة قطعة' : 'Qitah Special Part Request Form'
      );
      setNewFormDescription(
        isAr
          ? 'يرجى تعبئة بيانات المركبة والقطعة المطلوبة ليتم تحويل طلبك إلى التشاليح المعتمدة.'
          : 'Fill in your vehicle and part details to route your request to verified salvage yards.'
      );
    } else if (tpl === 'yard_quality_survey') {
      setNewFormTitle(
        isAr ? 'استبيان تقييم تشليح وجودة القطعة — قطعة' : 'Qitah Salvage Yard Quality Survey'
      );
      setNewFormDescription(
        isAr
          ? 'ساعدنا في تقييم التزام التشاليح بمطابقة القطع والنظافة والضمان.'
          : 'Rate salvage yard part accuracy, cleanliness, and warranty compliance.'
      );
    } else if (tpl === 'rescue_partner_onboarding') {
      setNewFormTitle(
        isAr ? 'نموذج انضمام سطحة أو ورشة لخدمة أسعفني' : 'As’efni Rescue Partner Registration Form'
      );
      setNewFormDescription(
        isAr
          ? 'تسجيل بيانات الورش والسطحات والبنشر المتنقل للانضمام المجاني إلى شبكة أسعفني.'
          : 'Register workshops, flatbeds, and mobile tire units for free on As’efni network.'
      );
    } else {
      setNewFormTitle(isAr ? 'نموذج جديد — منصة قطعة' : 'New Form — Qitah');
      setNewFormDescription('');
    }
  };

  const handleCreateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceAccessToken) return;
    if (!newFormTitle.trim()) {
      setErrorMsg(isAr ? 'يرجى إدخال عنوان النموذج.' : 'Please enter a form title.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const created = await createGoogleForm(
        workspaceAccessToken,
        newFormTitle.trim(),
        newFormTitle.trim()
      );
      const templateRequests = buildTemplateRequests(
        selectedTemplate,
        lang,
        newFormDescription
      );
      const finalForm =
        templateRequests.length > 0
          ? await batchUpdateGoogleForm(workspaceAccessToken, created.formId, templateRequests)
          : created;

      setSelectedForm(finalForm);
      setEditTitle(finalForm.info?.title || '');
      setEditDescription(finalForm.info?.description || '');
      setFormResponses([]);
      setActiveTab('inspector');
      setInspectorTab('questions');
      setStatusMsg(
        isAr
          ? 'تم إنشاء النموذج وحفظه في حساب Google Drive الخاص بك بنجاح.'
          : 'Form created and saved to your Google Drive successfully.'
      );
      void loadDriveForms(workspaceAccessToken);
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const requestConfirmUpdateFormInfo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedForm || !workspaceAccessToken) return;
    const cleanTitle = editTitle.trim();
    if (!cleanTitle) {
      setErrorMsg(isAr ? 'عنوان النموذج لا يمكن أن يكون فارغاً.' : 'Form title cannot be empty.');
      return;
    }

    setPendingConfirm({
      title: isAr ? 'تأكيد تعديل بيانات النموذج' : 'Confirm Form Details Update',
      message: isAr
        ? `سيتم تحديث عنوان ووصف نموذج Google Form "${selectedForm.info?.title || selectedForm.formId}" إلى "${cleanTitle}". هل تريد المتابعة؟`
        : `Update title and description of Google Form "${selectedForm.info?.title || selectedForm.formId}" to "${cleanTitle}"?`,
      confirmLabel: isAr ? 'تأكيد التحديث' : 'Confirm Update',
      tone: 'amber',
      onConfirm: async () => {
        const updated = await batchUpdateGoogleForm(workspaceAccessToken, selectedForm.formId, [
          {
            updateFormInfo: {
              info: {
                title: cleanTitle,
                description: editDescription.trim(),
              },
              updateMask: 'title,description',
            },
          },
        ]);
        setSelectedForm(updated);
        setStatusMsg(isAr ? 'تم تحديث بيانات النموذج في Google Forms.' : 'Form metadata updated.');
        void loadDriveForms(workspaceAccessToken);
      },
    });
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedForm || !workspaceAccessToken) return;
    const cleanQ = newQuestionTitle.trim();
    if (!cleanQ) {
      setErrorMsg(isAr ? 'يرجى كتابة نص السؤال أولاً.' : 'Please enter a question title.');
      return;
    }

    const parsedOptions = newQuestionOptions
      .split(/[,،\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (newQuestionType === 'radio' && parsedOptions.length < 2) {
      setErrorMsg(
        isAr
          ? 'يرجى إدخال خيارين على الأقل مفصولين بفاصلة لسؤال الاختيار من متعدد.'
          : 'Please enter at least 2 comma-separated options for multiple choice.'
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const insertIndex = selectedForm.items?.length ?? 0;
      const questionPayload: Record<string, unknown> = {
        required: newQuestionRequired,
      };
      if (newQuestionType === 'radio') {
        questionPayload.choiceQuestion = {
          type: 'RADIO',
          options: parsedOptions.map((value) => ({ value })),
        };
      } else {
        questionPayload.textQuestion = {
          paragraph: newQuestionType === 'paragraph',
        };
      }

      const updated = await batchUpdateGoogleForm(workspaceAccessToken, selectedForm.formId, [
        {
          createItem: {
            item: {
              title: cleanQ,
              questionItem: { question: questionPayload },
            },
            location: { index: insertIndex },
          },
        },
      ]);
      setSelectedForm(updated);
      setNewQuestionTitle('');
      setStatusMsg(isAr ? 'تمت إضافة السؤال إلى النموذج.' : 'Question added to form.');
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const requestConfirmDeleteQuestion = (index: number, title: string) => {
    if (!selectedForm || !workspaceAccessToken) return;
    setPendingConfirm({
      title: isAr ? 'تأكيد حذف السؤال من النموذج' : 'Confirm Question Deletion',
      message: isAr
        ? `هل أنت متأكد من حذف السؤال رقم ${index + 1} ("${title || 'سؤال بدون عنوان'}") من نموذج "${selectedForm.info?.title || ''}"؟ لا يمكن التراجع عن حذف السؤال مباشرة.`
        : `Are you sure you want to delete question #${index + 1} ("${title || 'Untitled'}") from "${selectedForm.info?.title || ''}"?`,
      confirmLabel: isAr ? 'حذف السؤال' : 'Delete Question',
      tone: 'danger',
      onConfirm: async () => {
        const updated = await batchUpdateGoogleForm(workspaceAccessToken, selectedForm.formId, [
          {
            deleteItem: {
              location: { index },
            },
          },
        ]);
        setSelectedForm(updated);
        setStatusMsg(isAr ? 'تم حذف السؤال من النموذج.' : 'Question removed from form.');
      },
    });
  };

  const requestConfirmTrashForm = (file: DriveFormFile) => {
    if (!workspaceAccessToken) return;
    setPendingConfirm({
      title: isAr ? 'نقل النموذج إلى سلة مهملات Google Drive؟' : 'Move Form to Google Drive Trash?',
      message: isAr
        ? `سيتم نقل النموذج "${file.name}" إلى سلة المهملات في حساب Google Drive الخاص بك ولن يظهر في قائمة النماذج النشطة.`
        : `Move "${file.name}" to Google Drive Trash? You can restore it later from Drive Trash if needed.`,
      confirmLabel: isAr ? 'نقل إلى سلة المهملات' : 'Move to Trash',
      tone: 'danger',
      onConfirm: async () => {
        await trashGoogleFormFile(workspaceAccessToken, file.id);
        setDriveForms((prev) => prev.filter((f) => f.id !== file.id));
        if (selectedForm?.formId === file.id) {
          setSelectedForm(null);
          setFormResponses([]);
          setActiveTab('library');
        }
        setStatusMsg(
          isAr
            ? `تم نقل النموذج "${file.name}" إلى سلة مهملات Drive.`
            : `Moved "${file.name}" to Drive Trash.`
        );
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

  const questionTitleById = useMemo(() => {
    const map = new Map<string, string>();
    selectedForm?.items?.forEach((item) => {
      const qId = item.questionItem?.question?.questionId;
      if (qId) {
        map.set(qId, item.title || qId);
      }
      item.questionGroupItem?.questions?.forEach((gq) => {
        if (gq.questionId) {
          map.set(gq.questionId, gq.rowQuestion?.title || item.title || gq.questionId);
        }
      });
    });
    return map;
  }, [selectedForm]);

  const filteredDriveForms = useMemo(() => {
    const q = driveSearch.trim().toLowerCase();
    if (!q) return driveForms;
    return driveForms.filter(
      (f) => f.name.toLowerCase().includes(q) || f.id.toLowerCase().includes(q)
    );
  }, [driveForms, driveSearch]);

  const handleCopyResponderUrl = () => {
    if (!selectedForm?.responderUri) return;
    void navigator.clipboard?.writeText(selectedForm.responderUri);
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleDownloadResponsesCsv = () => {
    if (!selectedForm || formResponses.length === 0) return;
    const questionEntries = Array.from(questionTitleById.entries());
    const headers = [
      'Response ID',
      'Submitted At',
      'Email',
      ...questionEntries.map(([, title]) => title),
    ];

    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const rows = formResponses.map((resp) => {
      const base = [
        resp.responseId,
        resp.lastSubmittedTime || resp.createTime || '',
        resp.respondentEmail || '',
      ];
      const answerCols = questionEntries.map(([qId]) => {
        const answers = resp.answers?.[qId]?.textAnswers?.answers || [];
        return answers.map((a) => a.value || '').join(' | ');
      });
      return [...base, ...answerCols].map(escapeCsv).join(',');
    });

    const csv = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(selectedForm.info?.title || 'qitah-form-responses').slice(0, 40)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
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
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                {isAr ? 'مركز نماذج واستبيانات Google Forms' : 'Google Forms & Surveys Hub'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {isAr
                  ? 'إنشاء وتعديل نماذج طلب القطع واستبيانات الجودة واستعراض الردود مباشرة من حسابك'
                  : 'Create, edit, and review part request forms & yard quality surveys directly'}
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

        {/* Auth Gate or Connected Workspace */}
        {!workspaceAccessToken ? (
          <div className="p-6 sm:p-10 flex flex-col items-center justify-center text-center space-y-6 overflow-y-auto">
            <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-amber-400">
              <ClipboardList className="w-8 h-8" />
            </div>

            <div className="max-w-lg space-y-2">
              <h3 className="text-lg sm:text-xl font-extrabold text-white">
                {isAr
                  ? 'ربط حساب Google لإدارة نماذج Google Forms'
                  : 'Connect Your Google Account for Google Forms'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {user
                  ? isAr
                    ? 'لأمانك يتم حفظ صلاحية الوصول في الذاكرة المؤقتة للجلسة فقط. يرجى تسجيل الدخول عبر Google لمنح إذن استعراض النماذج وإنشائها وقراءة الردود.'
                    : 'For security, access tokens are held only in memory for the current session. Sign in with Google to authorize viewing, creating, and managing your forms.'
                  : isAr
                  ? 'سجّل الدخول بحسابك في Google للوصول إلى نماذج Google Forms الموجودة في Drive أو إنشاء استمارات طلب قطع جديدة واستعراض الردود.'
                  : 'Sign in with Google to browse your existing Google Forms, build custom part request forms, and inspect live responses.'}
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
                    ? 'جاري الاتصال بحساب Google...'
                    : 'Connecting Google Account...'
                  : isAr
                  ? 'تسجيل الدخول عبر Google'
                  : 'Sign in with Google'}
              </span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl w-full text-start pt-2">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-xs font-bold text-amber-400">
                  {isAr ? 'استعراض نماذج Drive' : 'Browse Drive Forms'}
                </div>
                <p className="text-xs text-slate-400">
                  {isAr
                    ? 'افتح أي نموذج Google Form من ملفاتك أو عبر الرابط مباشرة.'
                    : 'Open any Google Form from your Drive list or direct URL.'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-xs font-bold text-emerald-400">
                  {isAr ? 'قوالب طلب قطع وتقييم' : 'Qitah Form Templates'}
                </div>
                <p className="text-xs text-slate-400">
                  {isAr
                    ? 'أنشئ استمارة طلب قطعة أو استبيان تشليح بضغطة زر.'
                    : 'Generate part request or yard survey forms in one click.'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-xs font-bold text-sky-400">
                  {isAr ? 'تحليل وتصدير الردود' : 'Live Responses & CSV'}
                </div>
                <p className="text-xs text-slate-400">
                  {isAr
                    ? 'اقرأ ردود العملاء مباشرة وصدّرها إلى ملف CSV.'
                    : 'Inspect submitted responses live and export to CSV.'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="px-4 sm:px-6 pt-3 pb-2.5 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    activeTab === 'library'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <FolderSearch className="w-3.5 h-3.5" />
                  <span>{isAr ? 'نماذجي في Drive' : 'My Drive Forms'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    activeTab === 'create'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إنشاء نموذج جديد' : 'Create Form'}</span>
                </button>

                {selectedForm && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('inspector')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      activeTab === 'inspector'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    <span className="max-w-[160px] truncate">
                      {selectedForm.info?.title || (isAr ? 'تفاصيل النموذج' : 'Form Inspector')}
                    </span>
                  </button>
                )}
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

            {/* Main Scrollable Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
              {/* TAB 1: Drive Forms Library */}
              {activeTab === 'library' && (
                <div className="space-y-5">
                  {/* Open Form Directly by URL or ID */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                    <label className="block text-xs font-bold text-slate-200">
                      {isAr
                        ? 'فتح نموذج مباشر بالرابط أو المعرف (Form URL / ID)'
                        : 'Open Form Directly by URL or ID'}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={directFormInput}
                        onChange={(e) => setDirectFormInput(e.target.value)}
                        placeholder={
                          isAr
                            ? 'https://docs.google.com/forms/d/... أو معرف النموذج'
                            : 'https://docs.google.com/forms/d/... or Form ID'
                        }
                        dir="ltr"
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => void openFormDetails(directFormInput)}
                        disabled={isLoadingForm || !directFormInput.trim()}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        {isLoadingForm ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                        <span>{isAr ? 'فتح النموذج' : 'Open Form'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Drive Filter & Refresh */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 right-3 rtl:right-3 rtl:left-auto ltr:left-3 ltr:right-auto" />
                      <input
                        type="text"
                        value={driveSearch}
                        onChange={(e) => setDriveSearch(e.target.value)}
                        placeholder={
                          isAr ? 'ابحث في نماذج Google Drive...' : 'Search your Google Drive forms...'
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pr-9 pl-3 rtl:pr-9 rtl:pl-3 ltr:pl-9 ltr:pr-3 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadDriveForms()}
                      disabled={isLoadingDrive}
                      className="px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-xs font-bold text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`} />
                      <span>{isAr ? 'تحديث القائمة' : 'Refresh'}</span>
                    </button>
                  </div>

                  {/* Drive Forms List */}
                  {isLoadingDrive ? (
                    <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                      <span className="text-xs">
                        {isAr ? 'جاري جلب النماذج من Google Drive...' : 'Loading forms from Google Drive...'}
                      </span>
                    </div>
                  ) : filteredDriveForms.length === 0 ? (
                    <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-3">
                      <p className="text-sm font-bold text-white">
                        {isAr
                          ? 'لم يتم العثور على نماذج Google Forms مطابقة في حسابك.'
                          : 'No matching Google Forms found in your Drive.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('create')}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <FilePlus2 className="w-4 h-4" />
                        <span>{isAr ? 'أنشئ أول نموذج الآن' : 'Create Your First Form'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {filteredDriveForms.map((file) => (
                        <div
                          key={file.id}
                          className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="text-sm font-extrabold text-white line-clamp-1">
                              {file.name}
                            </div>
                            <div className="text-xs text-slate-400 flex items-center gap-2 font-mono">
                              <span className="truncate">{file.id}</span>
                              {file.modifiedTime && (
                                <>
                                  <span>·</span>
                                  <span className="shrink-0">
                                    {new Date(file.modifiedTime).toLocaleDateString(
                                      isAr ? 'ar-SA' : 'en-US'
                                    )}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                            <button
                              type="button"
                              onClick={() => void openFormDetails(file.id)}
                              disabled={isLoadingForm}
                              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer flex items-center gap-1"
                            >
                              <ListChecks className="w-3.5 h-3.5" />
                              <span>{isAr ? 'عرض وتعديل' : 'Open & Edit'}</span>
                            </button>

                            <div className="flex items-center gap-1.5">
                              {file.webViewLink && (
                                <a
                                  href={file.webViewLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white"
                                  title={isAr ? 'فتح في Google Forms' : 'Open in Google Forms'}
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => requestConfirmTrashForm(file)}
                                className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-rose-500/50 text-slate-400 hover:text-rose-400 cursor-pointer"
                                title={isAr ? 'نقل لسلة المهملات' : 'Move to Trash'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: Create New Form */}
              {activeTab === 'create' && (
                <form onSubmit={(e) => void handleCreateForm(e)} className="space-y-5">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-200">
                      {isAr ? 'اختر قالب نموذج جاهز أو فارغ' : 'Choose a Qitah Template or Blank Form'}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {(
                        [
                          {
                            id: 'special_part_request',
                            titleAr: 'طلب قطعة نادرة',
                            titleEn: 'Special Part Request',
                            subAr: '5 أسئلة جاهزة للسيارة والـ VIN',
                            subEn: '5 fields incl. VIN & WhatsApp',
                          },
                          {
                            id: 'yard_quality_survey',
                            titleAr: 'تقييم جودة تشليح',
                            titleEn: 'Yard Quality Survey',
                            subAr: '4 أسئلة لمطابقة القطع والضمان',
                            subEn: '4 quality & warranty rating fields',
                          },
                          {
                            id: 'rescue_partner_onboarding',
                            titleAr: 'تسجيل سطحة / ورشة',
                            titleEn: 'As’efni Partner Signup',
                            subAr: '4 حقول لانضمام مزودي الإنجاد',
                            subEn: '4 dispatch partner onboarding fields',
                          },
                          {
                            id: 'blank',
                            titleAr: 'نموذج فارغ مخصص',
                            titleEn: 'Custom Blank Form',
                            subAr: 'ابدأ بعنوان ووصف مخصص',
                            subEn: 'Start with a clean empty form',
                          },
                        ] as const
                      ).map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleTemplateSelect(tpl.id)}
                          className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer space-y-1 ${
                            selectedTemplate === tpl.id
                              ? 'bg-amber-500/15 border-amber-500 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="text-xs font-extrabold">
                            {isAr ? tpl.titleAr : tpl.titleEn}
                          </div>
                          <div className="text-xs text-slate-400">
                            {isAr ? tpl.subAr : tpl.subEn}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3 p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1.5">
                        {isAr ? 'عنوان النموذج *' : 'Form Title *'}
                      </label>
                      <input
                        type="text"
                        value={newFormTitle}
                        onChange={(e) => setNewFormTitle(e.target.value)}
                        required
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1.5">
                        {isAr ? 'وصف النموذج (يظهر للمستجيبين)' : 'Form Description'}
                      </label>
                      <textarea
                        rows={3}
                        value={newFormDescription}
                        onChange={(e) => setNewFormDescription(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-2"
                    >
                      {isSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FilePlus2 className="w-4 h-4" />
                      )}
                      <span>
                        {isSubmitting
                          ? isAr
                            ? 'جاري الإنشاء في Google Forms...'
                            : 'Creating in Google Forms...'
                          : isAr
                          ? 'إنشاء النموذج الآن'
                          : 'Create Google Form'}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: Form Inspector & Responses */}
              {activeTab === 'inspector' && selectedForm && (
                <div className="space-y-5">
                  {/* Top Form Bar */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-base font-extrabold text-white truncate">
                        {selectedForm.info?.title || (isAr ? 'نموذج بدون عنوان' : 'Untitled Form')}
                      </h3>
                      <div className="text-xs text-slate-400 font-mono truncate" dir="ltr">
                        ID: {selectedForm.formId}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {selectedForm.responderUri && (
                        <>
                          <button
                            type="button"
                            onClick={handleCopyResponderUrl}
                            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-500 text-xs font-bold text-slate-200 cursor-pointer flex items-center gap-1.5"
                          >
                            {copiedUrl ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-amber-400" />
                            )}
                            <span>
                              {copiedUrl
                                ? isAr
                                  ? 'تم نسخ رابط التعبئة'
                                  : 'Link Copied'
                                : isAr
                                ? 'نسخ رابط التعبئة'
                                : 'Copy Share Link'}
                            </span>
                          </button>
                          <a
                            href={selectedForm.responderUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>{isAr ? 'فتح رابط التعبئة' : 'Open Live Form'}</span>
                          </a>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => void openFormDetails(selectedForm.formId)}
                        disabled={isLoadingForm}
                        className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 cursor-pointer"
                        title={isAr ? 'إعادة التحميل' : 'Reload Form'}
                      >
                        <RefreshCw className={`w-4 h-4 ${isLoadingForm ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Sub-Tabs */}
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                    <button
                      type="button"
                      onClick={() => setInspectorTab('questions')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                        inspectorTab === 'questions'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      <ListChecks className="w-3.5 h-3.5" />
                      <span>
                        {isAr
                          ? `الأسئلة والتعديل (${selectedForm.items?.length || 0})`
                          : `Questions & Edit (${selectedForm.items?.length || 0})`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setInspectorTab('responses')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                        inspectorTab === 'responses'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      <span>
                        {isAr
                          ? `الردود المستلمة (${formResponses.length})`
                          : `Responses (${formResponses.length})`}
                      </span>
                    </button>
                  </div>

                  {inspectorTab === 'questions' ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      {/* Left: Existing Questions List */}
                      <div className="lg:col-span-7 space-y-3">
                        <h4 className="text-xs font-extrabold text-white">
                          {isAr ? 'بنود وأسئلة النموذج الحالية' : 'Current Form Items'}
                        </h4>

                        {!selectedForm.items || selectedForm.items.length === 0 ? (
                          <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 text-center">
                            {isAr
                              ? 'لا توجد أسئلة في هذا النموذج بعد. أضف سؤالاً من النموذج المجاور.'
                              : 'No questions in this form yet. Add one using the form builder.'}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {selectedForm.items.map((item, idx) => {
                              const q = item.questionItem?.question;
                              const typeLabel = q?.choiceQuestion
                                ? isAr
                                  ? `اختيار (${q.choiceQuestion.options?.length || 0})`
                                  : `Choice (${q.choiceQuestion.options?.length || 0})`
                                : q?.textQuestion?.paragraph
                                ? isAr
                                  ? 'نص طويل'
                                  : 'Paragraph'
                                : q?.dateQuestion
                                ? isAr
                                  ? 'تاريخ'
                                  : 'Date'
                                : q?.scaleQuestion
                                ? isAr
                                  ? 'مقياس'
                                  : 'Scale'
                                : isAr
                                ? 'نص قصير'
                                : 'Short Answer';

                              return (
                                <div
                                  key={item.itemId || idx}
                                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-3"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                                      <span className="font-mono text-amber-400 tabular-nums">
                                        {idx + 1}.
                                      </span>
                                      <span>{item.title || (isAr ? 'بند نصي' : 'Text Item')}</span>
                                      {q?.required && (
                                        <span className="text-rose-400 font-bold">*</span>
                                      )}
                                    </div>
                                    <div className="text-xs text-slate-400">
                                      {typeLabel}
                                      {q?.choiceQuestion?.options &&
                                        q.choiceQuestion.options.length > 0 && (
                                          <span className="text-slate-500">
                                            {' '}
                                            ·{' '}
                                            {q.choiceQuestion.options
                                              .map((o) => o.value)
                                              .join(' / ')}
                                          </span>
                                        )}
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      requestConfirmDeleteQuestion(idx, item.title || '')
                                    }
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 bg-slate-900 border border-slate-800 hover:border-rose-500/40 cursor-pointer shrink-0"
                                    title={isAr ? 'حذف السؤال' : 'Delete Question'}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Right: Add Question & Edit Metadata */}
                      <div className="lg:col-span-5 space-y-4">
                        {/* Add Question Form */}
                        <form
                          onSubmit={(e) => void handleAddQuestion(e)}
                          className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
                        >
                          <h4 className="text-xs font-extrabold text-amber-400 flex items-center gap-1.5">
                            <Plus className="w-4 h-4" />
                            <span>{isAr ? 'إضافة سؤال جديد' : 'Add New Question'}</span>
                          </h4>

                          <div>
                            <label className="block text-xs font-semibold text-slate-300 mb-1">
                              {isAr ? 'نص السؤال *' : 'Question Title *'}
                            </label>
                            <input
                              type="text"
                              value={newQuestionTitle}
                              onChange={(e) => setNewQuestionTitle(e.target.value)}
                              placeholder={
                                isAr ? 'مثال: رقم اللوحة أو الموديل' : 'e.g., Vehicle Model Year'
                              }
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-xs font-semibold text-slate-300 mb-1">
                                {isAr ? 'نوع الإجابة' : 'Answer Type'}
                              </label>
                              <select
                                value={newQuestionType}
                                onChange={(e) =>
                                  setNewQuestionType(
                                    e.target.value as 'short' | 'paragraph' | 'radio'
                                  )
                                }
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                              >
                                <option value="short">{isAr ? 'نص قصير' : 'Short Answer'}</option>
                                <option value="paragraph">{isAr ? 'فقرة طويلة' : 'Paragraph'}</option>
                                <option value="radio">
                                  {isAr ? 'اختيار متعدد' : 'Multiple Choice'}
                                </option>
                              </select>
                            </div>

                            <div className="flex items-end pb-1.5">
                              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={newQuestionRequired}
                                  onChange={(e) => setNewQuestionRequired(e.target.checked)}
                                  className="rounded border-slate-600 text-amber-500 focus:ring-amber-500"
                                />
                                <span>{isAr ? 'حقل إلزامي' : 'Required'}</span>
                              </label>
                            </div>
                          </div>

                          {newQuestionType === 'radio' && (
                            <div>
                              <label className="block text-xs font-semibold text-slate-300 mb-1">
                                {isAr
                                  ? 'الخيارات (مفصولة بفاصلة)'
                                  : 'Options (comma separated)'}
                              </label>
                              <input
                                type="text"
                                value={newQuestionOptions}
                                onChange={(e) => setNewQuestionOptions(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                              />
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
                          >
                            {isSubmitting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Plus className="w-3.5 h-3.5" />
                            )}
                            <span>{isAr ? 'إضافة السؤال للنموذج' : 'Add Question'}</span>
                          </button>
                        </form>

                        {/* Update Form Title / Description (Confirmation Protected) */}
                        <form
                          onSubmit={requestConfirmUpdateFormInfo}
                          className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
                        >
                          <h4 className="text-xs font-extrabold text-white">
                            {isAr ? 'تعديل عنوان ووصف النموذج' : 'Edit Form Title & Description'}
                          </h4>

                          <div>
                            <label className="block text-xs font-semibold text-slate-300 mb-1">
                              {isAr ? 'العنوان' : 'Title'}
                            </label>
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-300 mb-1">
                              {isAr ? 'الوصف' : 'Description'}
                            </label>
                            <textarea
                              rows={2}
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                            />
                          </div>

                          <button
                            type="submit"
                            className="w-full py-2 rounded-lg bg-slate-900 border border-amber-500/40 hover:border-amber-400 text-amber-400 text-xs font-bold cursor-pointer"
                          >
                            {isAr ? 'حفظ تعديلات النموذج' : 'Save Form Changes'}
                          </button>
                        </form>
                      </div>
                    </div>
                  ) : (
                    /* Sub-Tab: Responses */
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-300">
                          {isAr
                            ? `إجمالي الردود المستلمة: ${formResponses.length}`
                            : `Total Submitted Responses: ${formResponses.length}`}
                        </span>
                        {formResponses.length > 0 && (
                          <button
                            type="button"
                            onClick={handleDownloadResponsesCsv}
                            className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{isAr ? 'تصدير الردود CSV' : 'Export CSV'}</span>
                          </button>
                        )}
                      </div>

                      {formResponses.length === 0 ? (
                        <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
                          <p className="text-sm font-bold text-white">
                            {isAr ? 'لا توجد ردود مسجلة على هذا النموذج حتى الآن.' : 'No responses submitted yet.'}
                          </p>
                          <p className="text-xs text-slate-400">
                            {isAr
                              ? 'انسخ رابط التعبئة وشاركه مع العملاء أو الشركاء لتبدأ الردود بالظهور هنا فوراً.'
                              : 'Share the responder link with customers or partners to collect answers here.'}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {formResponses.map((resp, rIdx) => {
                            const answersList = Object.entries(resp.answers || {});
                            return (
                              <div
                                key={resp.responseId}
                                className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80 text-xs">
                                  <span className="font-extrabold text-amber-400 font-mono">
                                    #{rIdx + 1} · {resp.responseId.slice(0, 12)}
                                  </span>
                                  <div className="flex items-center gap-2 text-slate-400">
                                    {resp.respondentEmail && <span>{resp.respondentEmail}</span>}
                                    {(resp.lastSubmittedTime || resp.createTime) && (
                                      <span className="font-mono">
                                        {new Date(
                                          resp.lastSubmittedTime || resp.createTime || ''
                                        ).toLocaleString(isAr ? 'ar-SA' : 'en-US')}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  {answersList.map(([qId, ans]) => {
                                    const qTitle = questionTitleById.get(qId) || qId;
                                    const val = (ans.textAnswers?.answers || [])
                                      .map((a) => a.value || '')
                                      .filter(Boolean)
                                      .join('، ');
                                    return (
                                      <div
                                        key={qId}
                                        className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-0.5"
                                      >
                                        <div className="text-xs text-slate-400">{qTitle}</div>
                                        <div className="text-xs font-bold text-white">
                                          {val || '—'}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* Explicit User Confirmation Dialog for Mutating / Destructive Workspace Calls */}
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
