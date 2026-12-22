import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  CheckCircle2, 
  Scale, 
  Lock, 
  Printer, 
  Award, 
  BadgeCheck,
  Check,
  ExternalLink,
  Trash2,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { getPublicAppUrl } from '../lib/appUrl';
import { useFirebase } from '../contexts/FirebaseContext';

interface LegalAndCopyrightModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
}

export const LegalAndCopyrightModal: React.FC<LegalAndCopyrightModalProps> = ({
  isOpen,
  onClose,
  lang
}) => {
  const {
    user,
    signInWithGoogle,
    remoteFavorites,
    remoteChatMessages,
    remoteRescueRequests,
    deleteOwnAccountData,
  } = useFirebase();
  const [activeTab, setActiveTab] = useState<'certificate' | 'terms' | 'privacy' | 'scrap_laws'>('certificate');
  const [copiedLink, setCopiedLink] = useState(false);
  const [deleteScope, setDeleteScope] = useState<'full_account' | 'chats_and_favorites' | 'ads_and_requests'>('chats_and_favorites');
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [isDeletingData, setIsDeletingData] = useState(false);
  const [deleteResult, setDeleteResult] = useState<{ referenceId: string; deletedCount: number } | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSelfServiceDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !deleteConfirmed) return;
    setIsDeletingData(true);
    setDeleteError(null);
    setDeleteResult(null);
    try {
      const res = await deleteOwnAccountData(deleteScope, deleteReason);
      setDeleteResult(res);
      setDeleteConfirmed(false);
      setDeleteReason('');
    } catch (err) {
      setDeleteError(
        lang === 'ar'
          ? 'تعذر إتمام حذف البيانات حالياً، يرجى المحاولة مجدداً أو استخدام نموذج الحذف الإلكتروني.'
          : 'Unable to delete account data right now. Please try again or use the web deletion form.'
      );
      console.warn('Self-service deletion warning:', err);
    } finally {
      setIsDeletingData(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyRegistration = () => {
    navigator.clipboard?.writeText('QITAH-CR-IP-SA-2026-99482');
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto">
      <div 
        className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl my-8 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header with Official Emblem Style */}
        <div className="p-6 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border-2 border-amber-500/30 flex items-center justify-center text-amber-500 shadow-lg">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  شهادة موثقة ورسمية
                </span>
                <span className="text-[11px] text-slate-400 font-mono">SA-IP-2026</span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white">
                {lang === 'ar' ? 'توثيق الحقوق الملكية والامتثال التجاري والقانوني' : 'Intellectual Property, Copyright & Legal Center'}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-4 border-b border-slate-800 flex gap-2 overflow-x-auto text-xs">
          <button
            onClick={() => setActiveTab('certificate')}
            className={`pb-3 px-3 font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'certificate'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <BadgeCheck className="w-4 h-4" />
            <span>{lang === 'ar' ? 'شهادة توثيق الملكية' : 'IP Certificate'}</span>
          </button>

          <button
            onClick={() => setActiveTab('terms')}
            className={`pb-3 px-3 font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'terms'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>{lang === 'ar' ? 'ميثاق الأمانة والعمولة' : 'Commission Covenant'}</span>
          </button>

          <button
            onClick={() => setActiveTab('scrap_laws')}
            className={`pb-3 px-3 font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'scrap_laws'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{lang === 'ar' ? 'ضوابط التشاليح والسكراب' : 'Salvage & Scrap Laws'}</span>
          </button>

          <button
            onClick={() => setActiveTab('privacy')}
            className={`pb-3 px-3 font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'privacy'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>{lang === 'ar' ? 'الخصوصية وسرية البيانات' : 'Privacy & Security'}</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-5 text-xs text-slate-300">
          
          {/* TAB 1: Official Intellectual Property Certificate */}
          {activeTab === 'certificate' && (
            <div className="space-y-4">
              
              {/* Certificate Canvas / Card */}
              <div className="p-6 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border-2 border-amber-500/50 rounded-2xl relative shadow-2xl text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-amber-500/10 border-2 border-amber-500 flex items-center justify-center text-amber-500 mx-auto shadow-inner">
                  <ShieldCheck className="w-8 h-8" />
                </div>

                <div>
                  <span className="text-[11px] font-bold text-amber-500 block mb-1">
                    المملكة العربية السعودية · وثيقة حماية الملكية الفكرية الرقمية
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-white">
                    شهادة توثيق الحقوق والملكية الحصرية
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-1">
                    Digital Rights & Trademark Protection Certificate
                  </p>
                </div>

                {/* Key metadata grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-right rtl:text-right ltr:text-left pt-2 border-t border-slate-800">
                  <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-500 text-[10px] block">اسم المنصة والعلامة:</span>
                    <strong className="text-white text-xs block">قطعة | بوصلة قطع غيار السيارات والتشاليح</strong>
                    <span className="text-amber-400 text-[10px] font-mono">Qitah Parts Compass (Cloud App)</span>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-500 text-[10px] block">النطاق الرسمي المعتمد:</span>
                    <strong className="text-emerald-400 text-xs font-mono block truncate" dir="ltr">{getPublicAppUrl()}</strong>
                    <span className="text-slate-400 text-[10px]">نطاق رسمي موثق ومحمي بشهادة SSL عالمية</span>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-500 text-[10px] block">رقم الإيداع والتوثيق الرقمي:</span>
                    <strong className="text-white text-xs font-mono block">QITAH-CR-IP-SA-2026-99482</strong>
                    <span className="text-slate-400 text-[10px]">مسجل للمالك ومحمي بموجب أنظمة حماية المؤلف</span>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-500 text-[10px] block">الحقوق والترخيص:</span>
                    <strong className="text-amber-400 text-xs block">جميع الحقوق محفوظة ومسجلة © 2026</strong>
                    <span className="text-slate-400 text-[10px]">All Rights Reserved - Qitah Auto Parts</span>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-xl border border-amber-500/30">
                    <span className="text-amber-500 text-[10px] block font-bold">المالك والمشرف العام (صاحب الملكية الحصرية):</span>
                    <strong className="text-white text-xs block">خالد الزهراني</strong>
                    <span className="text-slate-300 text-[11px] font-mono block">0500606601 (اتصال / واتساب)</span>
                    <span className="text-amber-400 text-[10px] font-mono block" dir="ltr">theotherdhudbr@gmail.com</span>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-xl border border-emerald-500/30">
                    <span className="text-emerald-400 text-[10px] block font-bold">مسؤول الاستعلامات والطلبات:</span>
                    <strong className="text-white text-xs block">مراد الزهراني</strong>
                    <span className="text-slate-300 text-[11px] font-mono">0507738454 (اتصال / واتساب)</span>
                  </div>
                </div>

                {/* Certification Statement */}
                <p className="text-[11px] text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  تشهد هذه الوثيقة بأن كافة حقوق التصميم، الأكواد البرمجية، الخوارزميات التشخيصية الصوتية، الهوية البصرية، وقواعد بيانات قطع الغيار والتشاليح هي ملكية فكرية خاصة وخالصة مسجلة باسم المالك <strong>خالد الزهراني</strong> (البريد الموثق: <span dir="ltr" className="font-mono text-amber-300">theotherdhudbr@gmail.com</span>). وتدار الاستعلامات والدعم بإشراف <strong>مراد الزهراني</strong>. يُحظر تماماً استنساخ أو إعادة استخدام أي جزء دون إذن كتابي رسمي ومسبق.
                </p>

                {/* Verification Action Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={handleCopyRegistration}
                    className="py-2 px-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 font-mono text-[11px]"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Award className="w-3.5 h-3.5 text-amber-400" />}
                    <span>{copiedLink ? 'تم نسخ رقم التوثيق' : 'نسخ رقم التوثيق'}</span>
                  </button>

                  <button
                    onClick={handlePrint}
                    className="py-2 px-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 text-xs shadow-md"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>طباعة وثيقة الملكية</span>
                  </button>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: Commission Covenant & Oaths */}
          {activeTab === 'terms' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2.5">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-amber-500" />
                  <span>ميثاق الأمانة والعمولة عند البيع (التشاليح 3% · الأفراد 1.5%)</span>
                </h4>
                <p className="text-slate-300 leading-relaxed text-[11px]">
                  تعتمد منصة قطعة نظام الشفافية والأمانة الكاملة في التعاملات التجارية بين البائع والمشتري:
                </p>
                <ul className="space-y-2 list-disc list-inside text-slate-300 text-[11px] leading-relaxed">
                  <li><strong>النشر مجاني 100%:</strong> لا يدفع أي معلن (محل تشليح أو فرد) أي مبالغ مسبقة لنشر الإعلانات.</li>
                  <li><strong>نسبة متاجر التشاليح (3%):</strong> تحويل نسبة 3% من ثمن كل قطعة أو سيارة مباعة عند تمام البيع واستلام المبلغ، مع الالتزام بالقسم الصريح.</li>
                  <li><strong>نسبة الأفراد (1.5% - فوق 1%):</strong> أمانة في ذمة البائع الفردي تُدفع عند إتمام البيع بنجاح.</li>
                  <li><strong>قيد الـ 24 ساعة للإعلانات الفردية:</strong> يُسمح للمعلن الفرد بإعلان واحد كل 24 ساعة، ولا يُمكن حذف الإعلان إلا بعد مرور 24 ساعة كاملة منعاً للتلاعب والتكرار.</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 3: Salvage & Scrap Metal Regulations */}
          {activeTab === 'scrap_laws' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2.5">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>ضوابط تجارة السكراب وقطع غيار التشليح وفق الأنظمة المعتمدة</span>
                </h4>
                <ul className="space-y-2 text-slate-300 text-[11px] leading-relaxed">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>إلزامية توثيق الهوية ورقم الجوال:</strong> لا يُقبل أي إعلان دون توثيق مباشر برمز التحقق OTP ورقم اتصال ساري في المملكة.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>تعهد نظافة القطع وخلوها من العيوب الخفية:</strong> يلتزم البائع بالإفصاح الكامل عن حالة القطعة، وتوفير فترة ضمان تشغيل وفحص لا تقل عن 7 أيام (إلا في سكراب الخردة بالميزان).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>ضوابط سكراب النحاس والحديد:</strong> يجب أن تكون المواد المعدنية والمعادن السكرابية نظامية ومطابقة لضوابط السلامة والموازين المعتمدة.</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 4: Privacy, PDPL, Google Play Data Safety & Self-Service Account Deletion */}
          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-500" />
                    <span>
                      {lang === 'ar'
                        ? 'سياسة الخصوصية (Google Play Data Safety + نظام PDPL السعودي)'
                        : 'Privacy Policy (Google Play Data Safety & Saudi PDPL)'}
                    </span>
                  </h4>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="/privacy-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-amber-400 flex items-center gap-1.5"
                    >
                      <span>{lang === 'ar' ? 'الوثيقة الكاملة (عربي / EN)' : 'Full Policy (AR / EN)'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href="/delete-account"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-rose-500/35 text-[11px] font-bold text-rose-300 flex items-center gap-1.5"
                    >
                      <span>{lang === 'ar' ? 'نموذج حذف الحساب' : 'Deletion Form'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <ul className="space-y-2 text-[11px] text-slate-300 leading-relaxed list-disc list-inside">
                  <li>
                    <strong>{lang === 'ar' ? 'الشفافية والتشفير:' : 'Encryption & Minimization:'}</strong>{' '}
                    {lang === 'ar'
                      ? 'جميع البيانات تُنقل مشفّرة عبر HTTPS/TLS، ولا نبيع بياناتك لأي جهة إعلانية خارجية. أذونات الموقع والميكروفون والكاميرا اختيارية بالكامل.'
                      : 'All data is encrypted in transit via HTTPS/TLS and is never sold for ads. Location, microphone, and camera permissions are strictly optional.'}
                  </li>
                  <li>
                    <strong>{lang === 'ar' ? 'الخدمات السحابية:' : 'Cloud Services:'}</strong>{' '}
                    {lang === 'ar'
                      ? 'تُدار المصادقة والتخزين عبر Firebase، والخرائط عبر Google Maps Platform، والتشخيص الصوتي عبر خادم Google Gemini المحمي.'
                      : 'Auth and cloud sync use Firebase, maps use Google Maps Platform, and voice diagnostics run through a server-side Gemini proxy.'}
                  </li>
                  <li>
                    <strong>{lang === 'ar' ? 'نظام PDPL السعودي وخصوصية الأطفال:' : 'Saudi PDPL & Children:'}</strong>{' '}
                    {lang === 'ar'
                      ? 'تملك حق الاطلاع والتصحيح وطلب الإتلاف النهائي خلال 7 أيام عمل. التطبيق للبالغين ولا يستهدف الأطفال دون 13 عاماً.'
                      : 'You have full PDPL rights to access, correct, and erase data within 7 business days. Qitah is for adults and does not target children under 13.'}
                  </li>
                </ul>
              </div>

              {/* Self-Service Account & Data Deletion Panel */}
              <div className="p-4 bg-slate-950 border border-rose-500/30 rounded-2xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Trash2 className="w-4 h-4 text-rose-400" />
                    <span>
                      {lang === 'ar'
                        ? 'الحذف الذاتي الفوري لبيانات الحساب'
                        : 'Self-Service Account & Data Deletion'}
                    </span>
                  </h4>
                  <span className="text-[11px] font-mono text-slate-400">
                    {user
                      ? `${remoteFavorites.length + remoteChatMessages.length + remoteRescueRequests.length} ${lang === 'ar' ? 'سجل محفوظ' : 'cloud records'}`
                      : lang === 'ar'
                      ? 'زائر غير مسجّل'
                      : 'Guest session'}
                  </span>
                </div>

                {!user ? (
                  <div className="space-y-3">
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {lang === 'ar'
                        ? 'سجّل الدخول بحساب Google لتنفيذ مسح ذاتي فوري لسجلاتك، أو افتح نموذج طلب الحذف الإلكتروني المباشر إذا كنت ترغب في إرسال الطلب بدون تسجيل دخول.'
                        : 'Sign in with Google for instant self-service deletion of your synced records, or open the web deletion form without signing in.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
                      >
                        {lang === 'ar' ? 'تسجيل الدخول لإدارة وحذف بياناتي' : 'Sign In to Manage / Delete Data'}
                      </button>
                      <a
                        href="/delete-account"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5"
                      >
                        <span>{lang === 'ar' ? 'فتح صفحة حذف الحساب المستقلة' : 'Open Standalone Delete Page'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleSelfServiceDelete(e)} className="space-y-3">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-base font-extrabold text-white block tabular-nums">{remoteFavorites.length}</span>
                        <span className="text-[10px] text-slate-400">{lang === 'ar' ? 'المفضلة' : 'Favorites'}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-base font-extrabold text-white block tabular-nums">{remoteChatMessages.length}</span>
                        <span className="text-[10px] text-slate-400">{lang === 'ar' ? 'المحادثات' : 'Chats'}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-base font-extrabold text-white block tabular-nums">{remoteRescueRequests.length}</span>
                        <span className="text-[10px] text-slate-400">{lang === 'ar' ? 'طلبات أسعفني' : 'Rescue Reqs'}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-300 block">
                        {lang === 'ar' ? 'اختر نطاق الحذف:' : 'Select Deletion Scope:'}
                      </label>
                      <select
                        value={deleteScope}
                        onChange={(e) => setDeleteScope(e.target.value as typeof deleteScope)}
                        className="w-full min-h-[40px] px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
                      >
                        <option value="chats_and_favorites">
                          {lang === 'ar'
                            ? 'حذف سجل المحادثات والمفضلة فقط (مع بقاء الحساب)'
                            : 'Delete chat history & favorites only (keep account)'}
                        </option>
                        <option value="ads_and_requests">
                          {lang === 'ar'
                            ? 'حذف طلبات أسعفني والإنقاذ الخاصة بي فقط'
                            : 'Delete my roadside rescue requests only'}
                        </option>
                        <option value="full_account">
                          {lang === 'ar'
                            ? 'حذف الحساب بالكامل وجميع بياناتي الخاصة وتسجيل الخروج'
                            : 'Delete entire account profile, all private data & sign out'}
                        </option>
                      </select>
                    </div>

                    <input
                      type="text"
                      value={deleteReason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      maxLength={500}
                      placeholder={lang === 'ar' ? 'سبب الحذف (اختياري)...' : 'Reason (optional)...'}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />

                    <label className="flex items-start gap-2 text-[11px] text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deleteConfirmed}
                        onChange={(e) => setDeleteConfirmed(e.target.checked)}
                        className="mt-0.5 accent-rose-500 w-4 h-4 shrink-0"
                      />
                      <span>
                        {lang === 'ar'
                          ? `أؤكد رغبتي في حذف البيانات المحددة للحساب (${user.email || user.uid}) بشكل نهائي ولا يمكن التراجع عنه.`
                          : `I confirm permanent deletion of the selected records for (${user.email || user.uid}).`}
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={!deleteConfirmed || isDeletingData}
                      className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      {isDeletingData ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      <span>
                        {isDeletingData
                          ? lang === 'ar'
                            ? 'جارٍ تنفيذ الحذف...'
                            : 'Deleting Data...'
                          : lang === 'ar'
                          ? 'تأكيد وتنفيذ الحذف الآن'
                          : 'Confirm & Delete Selected Data'}
                      </span>
                    </button>
                  </form>
                )}

                {deleteResult && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-[11px] text-emerald-300 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? `تم حذف ${deleteResult.deletedCount} سجل وتسجيل طلب الحذف بنجاح.`
                          : `Deleted ${deleteResult.deletedCount} record(s) and logged request.`}
                      </span>
                    </div>
                    <div className="font-mono text-emerald-200" dir="ltr">
                      Ref: {deleteResult.referenceId}
                    </div>
                  </div>
                )}

                {deleteError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 text-[11px] text-rose-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{deleteError}</span>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
