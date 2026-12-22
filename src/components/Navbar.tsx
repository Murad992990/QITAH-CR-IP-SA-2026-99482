import React, { useState, useEffect, useRef } from 'react';
import { 
  Compass, 
  ShoppingBag, 
  Truck, 
  ShieldCheck, 
  Globe, 
  Plus, 
  Mic, 
  Building2, 
  Calculator,
  Download,
  Users,
  Phone,
  BookOpen,
  Menu,
  X,
  Send,
  MessageSquare,
  Wand2,
  Box,
  LogIn,
  LogOut,
  LifeBuoy,
  Heart,
  Bell,
  Sun,
  Moon,
  ClipboardList,
  Mail
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  cartCount: number;
  favoritesCount: number;
  unreadNotificationsCount: number;
  onOpenCart: () => void;
  onOpenFavorites: () => void;
  onOpenNotifications: () => void;
  onOpenDispatch: () => void;
  onOpenTracker: () => void;
  onOpenPostAd: () => void;
  onOpenVoiceSearch: () => void;
  onOpenStoresDirectory: () => void;
  onOpenCommissionCalc: () => void;
  onOpenGooglePlay: () => void;
  onOpenLegalCopyright: () => void;
  onOpenStaffDirectory: () => void;
  onOpenGuide: () => void;
  onOpenChatbot: () => void;
  onOpenMediaStudio: () => void;
  onOpen3DStudio: () => void;
  onOpenGoogleForms?: () => void;
  onOpenGmail?: () => void;
  lang: 'ar' | 'en';
  onToggleLang: () => void;
  theme: 'dark' | 'light';
  themePreference?: 'system' | 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  favoritesCount,
  unreadNotificationsCount,
  onOpenCart,
  onOpenFavorites,
  onOpenNotifications,
  onOpenDispatch,
  onOpenTracker,
  onOpenPostAd,
  onOpenVoiceSearch,
  onOpenStoresDirectory,
  onOpenCommissionCalc,
  onOpenGooglePlay,
  onOpenLegalCopyright,
  onOpenStaffDirectory,
  onOpenGuide,
  onOpenChatbot,
  onOpenMediaStudio,
  onOpen3DStudio,
  onOpenGoogleForms,
  onOpenGmail,
  lang,
  onToggleLang,
  theme,
  themePreference = 'system',
  onToggleTheme,
  onNavigateSection
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isSigningIn, signInWithGoogle, signOutUser } = useFirebase();
  const prevMobileMenuRef = useRef(false);
  const closingMenuViaPopstateRef = useRef(false);

  useEffect(() => {
    const wasOpen = prevMobileMenuRef.current;
    prevMobileMenuRef.current = mobileMenuOpen;

    if (!wasOpen && mobileMenuOpen) {
      if (window.history.state?.qitahNavMenu !== true) {
        window.history.pushState({ ...(window.history.state || {}), qitahNavMenu: true }, '');
      }
    } else if (wasOpen && !mobileMenuOpen) {
      if (closingMenuViaPopstateRef.current) {
        closingMenuViaPopstateRef.current = false;
      } else if (window.history.state?.qitahNavMenu === true) {
        const nextState = { ...(window.history.state || {}) };
        delete nextState.qitahNavMenu;
        window.history.replaceState(nextState, '');
      }
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handlePopState = () => {
      if (prevMobileMenuRef.current) {
        closingMenuViaPopstateRef.current = true;
        setMobileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && prevMobileMenuRef.current) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleMobileAction = (fn: () => void) => {
    if (window.history.state?.qitahNavMenu === true) {
      const nextState = { ...(window.history.state || {}) };
      delete nextState.qitahNavMenu;
      window.history.replaceState(nextState, '');
    }
    setMobileMenuOpen(false);
    fn();
  };

  return (
    <header className="relative 2xl:sticky 2xl:top-0 z-40 bg-[#0c0d12] border-b-2 border-white transition-colors">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 min-h-16 py-3">
          
          {/* Zone 1: Brand Wordmark (QITAH.NET) */}
          <button 
            onClick={() => onNavigateSection('hero')} 
            className="flex items-center gap-2.5 text-start group cursor-pointer shrink-0 whitespace-nowrap"
          >
            <div className="w-8 h-8 bg-[#ffb800]/10 border border-[#ffb800]/40 flex items-center justify-center text-[#ffb800] group-hover:bg-[#ffb800] group-hover:text-slate-950 transition-colors">
              <Compass className="w-4 h-4" />
            </div>
            <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#ffb800] whitespace-nowrap">
              {lang === 'ar' ? 'قطعة · QITAH.NET' : 'QITAH.NET'}
            </span>
          </button>

          {/* Zone 2: Quiet Platform Context Strip on Ultra-Wide Desktop */}
          <div className="hidden 2xl:flex items-center gap-3 font-mono text-[11px] text-slate-400 tracking-wider whitespace-nowrap">
            <span>{lang === 'ar' ? 'بوصلة قطع غيار السيارات والتشاليح' : 'KSA AUTOMOTIVE PARTS COMPASS'}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <button
              type="button"
              onClick={onOpenStaffDirectory}
              className="text-emerald-400 hover:text-[#ffb800] transition-colors cursor-pointer font-bold"
            >
              {lang === 'ar' ? 'الاستعلامات: 0507738454' : 'INQUIRIES: 0507738454'}
            </button>
          </div>

          {/* Zone 3: Auth + Theme/Lang + Alerts/Favorites/Cart + Primary CTA */}
          <div className="flex flex-wrap items-center gap-2.5">
            {user ? (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-[#14161f] border border-emerald-500/40 text-xs">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-5 h-5 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-5 h-5 bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                    {(user.displayName || 'Q')[0]}
                  </span>
                )}
                <span className="max-w-[85px] truncate text-slate-200 font-semibold">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="p-0.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                  title={lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void signInWithGoogle()}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-slate-950 bg-[#ffb800] hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'دخول Google' : 'Google Sign In'}</span>
              </button>
            )}

            <PWAInstallButton lang={lang} />

            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 bg-[#14161f] border border-white/10 hover:border-[#ffb800] text-slate-200 hover:text-[#ffb800] transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
              aria-label={theme === 'dark' ? (lang === 'ar' ? 'التبديل إلى الوضع النهاري' : 'Light Mode') : (lang === 'ar' ? 'التبديل إلى الوضع الليلي' : 'Dark Mode')}
              title={theme === 'dark' ? (lang === 'ar' ? 'الوضع النهاري' : 'Light Mode') : (lang === 'ar' ? 'الوضع الليلي' : 'Dark Mode')}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#ffb800] shrink-0" />
              ) : (
                <Moon className="w-4 h-4 text-amber-500 shrink-0" />
              )}
            </button>

            <button
              onClick={onToggleLang}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:text-[#ffb800] bg-[#14161f] border border-white/10 hover:border-[#ffb800] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Toggle Language"
            >
              <Globe className="w-3.5 h-3.5 text-[#ffb800]" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            <button
              onClick={onOpenNotifications}
              className="relative p-2 bg-[#14161f] border border-white/10 hover:border-[#ffb800] text-slate-200 hover:text-[#ffb800] transition-colors cursor-pointer shrink-0"
              aria-label={lang === 'ar' ? 'الإشعارات اللحظية' : 'Notifications'}
            >
              <Bell className={`w-4 h-4 ${unreadNotificationsCount > 0 ? 'text-[#ffb800]' : ''}`} />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#ffb800] text-slate-950 text-[10px] font-bold flex items-center justify-center font-mono">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenFavorites}
              className="relative p-2 bg-[#14161f] border border-white/10 hover:border-rose-500 text-slate-200 hover:text-rose-400 transition-colors cursor-pointer shrink-0"
              aria-label={lang === 'ar' ? 'المفضلة' : 'Favorites'}
            >
              <Heart className={`w-4 h-4 ${favoritesCount > 0 ? 'text-rose-500 fill-rose-500' : ''}`} />
              {favoritesCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center font-mono">
                  {favoritesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative p-2 bg-[#14161f] border border-white/10 hover:border-[#ffb800] text-slate-200 hover:text-[#ffb800] transition-colors cursor-pointer shrink-0"
              aria-label={lang === 'ar' ? `سلة المشتريات (${cartCount})` : `Shopping Cart (${cartCount})`}
            >
              <ShoppingBag className={`w-4 h-4 ${cartCount > 0 ? 'text-[#ffb800]' : ''}`} aria-hidden="true" />
              {cartCount > 0 && (
                <span
                  aria-live="polite"
                  className="absolute -top-1.5 -right-1.5 min-w-[18px] h-4 px-1 bg-[#ffb800] text-slate-950 text-[10px] font-extrabold leading-none flex items-center justify-center font-mono tabular-nums pointer-events-none"
                >
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenPostAd}
              className="px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-white hover:bg-[#ffb800] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{lang === 'ar' ? 'أضف إعلان' : 'Post Ad'}</span>
              <span className="sm:hidden">{lang === 'ar' ? 'أضف' : 'Post'}</span>
            </button>

            <button
              onClick={() => setMobileMenuOpen(prev => !prev)}
              className="2xl:hidden p-2 bg-[#14161f] border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
              aria-label={lang === 'ar' ? 'القائمة' : 'Menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Drawer Menu */}
        {mobileMenuOpen && (
          <div className="2xl:hidden py-4 border-t border-slate-800 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold">
              <button
                onClick={() => handleMobileAction(() => onNavigateSection('rescue-compass'))}
                className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-400 flex items-center gap-2 cursor-pointer"
              >
                <LifeBuoy className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'أسعفني والبوصلة' : 'Rescue & Compass'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenChatbot)}
                className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-2 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'مستشار قِطْعَة' : 'Parts Advisor'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenMediaStudio)}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-amber-400 flex items-center gap-2 cursor-pointer"
              >
                <Wand2 className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'استوديو الصور والفيديو' : 'Media Studio'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpen3DStudio)}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-sky-400 flex items-center gap-2 cursor-pointer"
              >
                <Box className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'معاينة القطع 3D' : '3D Viewer'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(() => (user ? void signOutUser() : void signInWithGoogle()))}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                {user ? <LogOut className="w-4 h-4 text-rose-400 shrink-0" /> : <LogIn className="w-4 h-4 text-amber-400 shrink-0" />}
                <span>{user ? (lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out') : (lang === 'ar' ? 'دخول Google' : 'Google Sign In')}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenGuide)}
                className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'تعليمات البرنامج' : 'App Guide'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(() => onNavigateSection('classifieds'))}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <Compass className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{lang === 'ar' ? 'سوق الإعلانات' : 'Classifieds'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenVoiceSearch)}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <Mic className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{lang === 'ar' ? 'البحث الصوتي و Live' : 'Voice & Live'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenDispatch)}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{lang === 'ar' ? 'اطلب قطعة' : 'Request Part'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenStoresDirectory)}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{lang === 'ar' ? 'متاجر التشاليح' : 'Yard Stores'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenCommissionCalc)}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{lang === 'ar' ? 'العمولة والقسم' : 'Fees & Oath'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenTracker)}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <Truck className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{lang === 'ar' ? 'تتبع الشحنة' : 'Track Order'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenLegalCopyright)}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{lang === 'ar' ? 'توثيق الملكية' : 'IP Rights'}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenNotifications)}
                className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center gap-2 cursor-pointer"
              >
                <Bell className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? `الإشعارات (${unreadNotificationsCount})` : `Alerts (${unreadNotificationsCount})`}</span>
              </button>
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenFavorites)}
                className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center gap-2 cursor-pointer"
              >
                <Heart className={`w-4 h-4 shrink-0 ${favoritesCount > 0 ? 'fill-rose-500' : ''}`} />
                <span>{lang === 'ar' ? `المفضلة (${favoritesCount})` : `Favorites (${favoritesCount})`}</span>
              </button>
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenCart)}
                className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">{lang === 'ar' ? `سلة المشتريات (${cartCount})` : `Cart (${cartCount})`}</span>
              </button>
              <button
                onClick={() => handleMobileAction(onOpenGooglePlay)}
                className="p-2.5 rounded-lg bg-slate-900 border border-emerald-500/30 text-emerald-400 flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'متاجر الجوال والنشر' : 'Mobile App Stores'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleMobileAction(onToggleTheme)}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span>
                  {theme === 'dark'
                    ? lang === 'ar'
                      ? 'الوضع النهاري'
                      : 'Light Mode'
                    : lang === 'ar'
                    ? 'الوضع الليلي'
                    : 'Dark Mode'}
                </span>
              </button>
              {onOpenGoogleForms && (
                <button
                  type="button"
                  onClick={() => handleMobileAction(onOpenGoogleForms)}
                  className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-2 cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'نماذج Google Forms' : 'Google Forms'}</span>
                </button>
              )}
              {onOpenGmail && (
                <button
                  type="button"
                  onClick={() => handleMobileAction(onOpenGmail)}
                  className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center gap-2 cursor-pointer"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'بريد Gmail' : 'Gmail Inbox'}</span>
                </button>
              )}
              <button
                onClick={() => handleMobileAction(onToggleLang)}
                className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{lang === 'ar' ? 'English' : 'عربي'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
