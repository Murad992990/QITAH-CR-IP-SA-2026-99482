import React, { useState } from 'react';
import {
  X,
  Image as ImageIcon,
  Film,
  Sparkles,
  Upload,
  Download,
  Wand2,
  Loader2,
  ArrowRightLeft,
} from 'lucide-react';

interface MediaStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
}

export const MediaStudioModal: React.FC<MediaStudioModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const [activeTab, setActiveTab] = useState<'image' | 'video'>('image');

  // Image generation & editing state (gemini-nano-banana-2.1)
  const [imgPrompt, setImgPrompt] = useState(
    'صورة احترافية استوديو لتيربو سيارة رياضية نظيف ومفحوص موضوع على طاولة فحص معدنية مع إضاءة دافئة'
  );
  const [imgAspectRatio, setImgAspectRatio] = useState('1:1');
  const [imgSize, setImgSize] = useState<'1K' | '2K'>('1K');
  const [editSourceImage, setEditSourceImage] = useState<string | null>(null);
  const [editSourceMime, setEditSourceMime] = useState<string>('image/jpeg');
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedImageNote, setGeneratedImageNote] = useState<string>('');
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);

  // Video generation state (gemini-omni-1.2-flash — Text-to-Video & Image-to-Video)
  const [videoPrompt, setVideoPrompt] = useState(
    'لقطة سينمائية بطيئة تدور حول محرك V8 نظيف ومفحوص داخل مستودع قطع غيار حديث بإضاءة ذهبية'
  );
  const [videoAspectRatio, setVideoAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [videoDuration, setVideoDuration] = useState<'4s' | '5s' | '6s' | '8s' | '10s'>('5s');
  const [videoSourceImage, setVideoSourceImage] = useState<string | null>(null);
  const [videoSourceMime, setVideoSourceMime] = useState<string>('image/png');
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'image' | 'video'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const mime = file.type || 'image/jpeg';
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      if (target === 'image') {
        setEditSourceImage(result);
        setEditSourceMime(mime);
      } else {
        setVideoSourceImage(result);
        setVideoSourceMime(mime);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateImage = async () => {
    if (!imgPrompt.trim() || imgLoading) return;
    setImgLoading(true);
    setImgError(null);

    try {
      const res = await fetch('/api/gemini/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imgPrompt,
          aspectRatio: imgAspectRatio,
          imageSize: imgSize,
          inputImageBase64: editSourceImage,
          inputImageMimeType: editSourceMime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'فشل توليد الصورة');
      }
      setGeneratedImageUrl(data.imageDataUrl);
      setGeneratedImageNote(data.text || '');
    } catch (err: any) {
      setImgError(err?.message || 'حدث خطأ أثناء معالجة الصورة');
    } finally {
      setImgLoading(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!videoPrompt.trim() || videoLoading) return;
    setVideoLoading(true);
    setVideoError(null);

    try {
      const res = await fetch('/api/gemini/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: videoPrompt,
          aspectRatio: videoAspectRatio,
          duration: videoDuration,
          imageBase64: videoSourceImage,
          imageMimeType: videoSourceMime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'فشل إنشاء الفيديو');
      }
      setGeneratedVideoUrl(data.videoDataUrl);
    } catch (err: any) {
      setVideoError(err?.message || 'حدث خطأ أثناء إنشاء الفيديو');
    } finally {
      setVideoLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                {lang === 'ar'
                  ? 'استوديو قِطْعَة لتجهيز صور وفيديو القطع'
                  : 'Qitah Part Image & Video Studio'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {lang === 'ar'
                  ? 'تجهيز وتنقية صور قطع الغيار + تحريك صور الإعلانات وإخراج فيديو احترافي'
                  : 'Enhance Part Photos + Animate Listings & Create Video Showcases'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-4 bg-slate-950/60 border-b border-slate-800 flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('image')}
            className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'image'
                ? 'bg-slate-900 text-amber-400 border-amber-500'
                : 'text-slate-400 hover:text-white border-transparent'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>{lang === 'ar' ? 'تجهيز وتعديل الصور' : 'Create & Edit Images'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'video'
                ? 'bg-slate-900 text-amber-400 border-amber-500'
                : 'text-slate-400 hover:text-white border-transparent'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إخراج وتحريك الفيديو' : 'Text & Image-to-Video'}</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 max-h-[75vh] overflow-y-auto">
          {activeTab === 'image' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Controls */}
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {lang === 'ar'
                      ? 'وصف الصورة المطلوبة أو التعديلات المطلوبة:'
                      : 'Image generation or editing prompt:'}
                  </label>
                  <textarea
                    rows={3}
                    value={imgPrompt}
                    onChange={(e) => setImgPrompt(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'مثال: نظّف الخلفية وضع قطعة القير على طاولة فحص بإضاءة استوديو احترافية'
                        : 'Describe the part showcase photo or edits...'
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Optional Upload to Edit */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300">
                      {lang === 'ar'
                        ? 'صورة مرجعية للتعديل (اختياري):'
                        : 'Source photo to edit (optional):'}
                    </span>
                    <label className="px-3 py-1.5 rounded-lg bg-slate-900 border border-amber-500/30 text-amber-400 text-xs font-bold cursor-pointer hover:border-amber-400 flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{editSourceImage ? (lang === 'ar' ? 'تغيير' : 'Change') : (lang === 'ar' ? 'رفع صورة' : 'Upload')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, 'image')}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {editSourceImage && (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={editSourceImage}
                        alt="Edit Reference"
                        className="w-16 h-16 rounded-lg object-cover border border-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => setEditSourceImage(null)}
                        className="text-xs text-rose-400 hover:underline cursor-pointer"
                      >
                        {lang === 'ar' ? 'إزالة الصورة المرجعية' : 'Remove photo'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Aspect Ratio & Size */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      {lang === 'ar' ? 'نسبة الأبعاد' : 'Aspect Ratio'}
                    </label>
                    <select
                      value={imgAspectRatio}
                      onChange={(e) => setImgAspectRatio(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    >
                      <option value="1:1">1:1 (مربع للإعلانات)</option>
                      <option value="16:9">16:9 (عريض)</option>
                      <option value="9:16">9:16 (طولي للستوري)</option>
                      <option value="4:3">4:3</option>
                      <option value="3:4">3:4</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      {lang === 'ar' ? 'الدقة والجودة' : 'Resolution'}
                    </label>
                    <select
                      value={imgSize}
                      onChange={(e) => setImgSize(e.target.value as '1K' | '2K')}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    >
                      <option value="1K">1K (سريع وعالي الدقة)</option>
                      <option value="2K">2K (فائق الدقة)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateImage}
                  disabled={imgLoading || !imgPrompt.trim()}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {imgLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{lang === 'ar' ? 'جاري تصميم الصورة...' : 'Generating Image...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {editSourceImage
                          ? lang === 'ar'
                            ? 'حفظ وتعديل الصورة'
                            : 'Apply Photo Edits'
                          : lang === 'ar'
                          ? 'تجهيز صورة الإعلان'
                          : 'Create Showcase Image'}
                      </span>
                    </>
                  )}
                </button>

                {imgError && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
                    {imgError}
                  </p>
                )}
              </div>

              {/* Preview */}
              <div className="lg:col-span-6 flex flex-col justify-between bg-slate-950 border border-slate-800 rounded-2xl p-4 min-h-[300px]">
                {generatedImageUrl ? (
                  <div className="space-y-3">
                    <img
                      src={generatedImageUrl}
                      alt="Generated Showcase"
                      className="w-full max-h-[340px] object-contain rounded-xl border border-slate-800 bg-slate-900"
                    />
                    {generatedImageNote && (
                      <p className="text-xs text-slate-400">{generatedImageNote}</p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={generatedImageUrl}
                        download="qitah-part-studio.png"
                        className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'تحميل الصورة' : 'Download Image'}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoSourceImage(generatedImageUrl);
                          setVideoSourceMime('image/png');
                          setActiveTab('video');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 hover:bg-amber-500 hover:text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'تحريك هذه الصورة كفيديو' : 'Animate into Video'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 p-6">
                    <ImageIcon className="w-12 h-12 mb-2 text-slate-700" />
                    <p className="text-xs">
                      {lang === 'ar'
                        ? 'ستظهر هنا الصورة المولّدة أو المعدّلة بدقة عالية لرفعها في إعلاناتك أو متجرك'
                        : 'Your generated or edited automotive showcase image will appear here.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Video Controls */}
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {lang === 'ar'
                      ? 'وصف مشهد الفيديو أو حركة الصورة:'
                      : 'Video prompt / camera motion description:'}
                  </label>
                  <textarea
                    rows={3}
                    value={videoPrompt}
                    onChange={(e) => setVideoPrompt(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'مثال: حركة كاميرا بطيئة تستعرض نظافة المكينة واختبار تشغيلها في التشليح'
                        : 'Describe the motion and scene...'
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Optional Starting Frame for Image-to-Video */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300">
                      {lang === 'ar'
                        ? 'صورة بداية لتحريكها (اختياري - Image-to-Video):'
                        : 'Starting image frame to animate (optional):'}
                    </span>
                    <label className="px-3 py-1.5 rounded-lg bg-slate-900 border border-amber-500/30 text-amber-400 text-xs font-bold cursor-pointer hover:border-amber-400 flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{videoSourceImage ? (lang === 'ar' ? 'تغيير' : 'Change') : (lang === 'ar' ? 'رفع صورة' : 'Upload')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, 'video')}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {videoSourceImage && (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={videoSourceImage}
                        alt="Video Start Frame"
                        className="w-16 h-16 rounded-lg object-cover border border-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => setVideoSourceImage(null)}
                        className="text-xs text-rose-400 hover:underline cursor-pointer"
                      >
                        {lang === 'ar' ? 'تحويل إلى نص-لفيديو فقط' : 'Clear starting frame'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Aspect Ratio (16:9 / 9:16) & Duration */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      {lang === 'ar' ? 'أبعاد الفيديو' : 'Video Aspect Ratio'}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['16:9', '9:16'] as const).map((ratio) => (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => setVideoAspectRatio(ratio)}
                          className={`py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            videoAspectRatio === ratio
                              ? 'bg-amber-500 text-slate-950 border-amber-500'
                              : 'bg-slate-950 text-slate-300 border-slate-700'
                          }`}
                        >
                          {ratio === '16:9' ? '16:9 عرضي' : '9:16 طولي'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      {lang === 'ar' ? 'مدة المقطع' : 'Duration'}
                    </label>
                    <select
                      value={videoDuration}
                      onChange={(e) => setVideoDuration(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    >
                      <option value="4s">4 ثوانٍ</option>
                      <option value="5s">5 ثوانٍ</option>
                      <option value="6s">6 ثوانٍ</option>
                      <option value="8s">8 ثوانٍ</option>
                      <option value="10s">10 ثوانٍ</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateVideo}
                  disabled={videoLoading || !videoPrompt.trim()}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {videoLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {lang === 'ar'
                          ? 'جاري تجهيز وإخراج الفيديو (قد يستغرق ~60 ثانية)...'
                          : 'Rendering video (~60s)...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Film className="w-4 h-4" />
                      <span>
                        {videoSourceImage
                          ? lang === 'ar'
                            ? 'تحريك الصورة إلى فيديو الآن'
                            : 'Animate Image into Video'
                          : lang === 'ar'
                          ? 'توليد فيديو من النص الآن'
                          : 'Generate Video from Text'}
                      </span>
                    </>
                  )}
                </button>

                {videoError && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
                    {videoError}
                  </p>
                )}
              </div>

              {/* Video Player Preview */}
              <div className="lg:col-span-6 flex flex-col justify-between bg-slate-950 border border-slate-800 rounded-2xl p-4 min-h-[300px]">
                {generatedVideoUrl ? (
                  <div className="space-y-3">
                    <video
                      src={generatedVideoUrl}
                      controls
                      autoPlay
                      loop
                      playsInline
                      className="w-full max-h-[340px] rounded-xl border border-slate-800 bg-black"
                    />
                    <a
                      href={generatedVideoUrl}
                      download="qitah-showcase-video.mp4"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'تحميل الفيديو MP4' : 'Download Video'}</span>
                    </a>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 p-6">
                    <Film className="w-12 h-12 mb-2 text-slate-700" />
                    <p className="text-xs">
                      {lang === 'ar'
                        ? 'سيظهر هنا عرض الفيديو الجاهز للقطع أو تحريك صور السيارات المتوفرة للتفكيك بدقة 720p'
                        : 'Your generated 720p AI showcase video will appear here.'}
                    </p>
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
