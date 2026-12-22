import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Search, 
  Filter, 
  MapPin, 
  ShieldCheck, 
  Phone, 
  MessageCircle, 
  Building2, 
  User, 
  Plus, 
  Mic, 
  Sparkles, 
  Calculator, 
  Car, 
  Truck, 
  Wrench, 
  Recycle, 
  CheckCircle2,
  Clock,
  Eye,
  SlidersHorizontal,
  ChevronDown,
  Check,
  RotateCcw,
  ArrowUpDown,
  Star,
  Scale,
  Lock,
  Users,
  Heart
} from 'lucide-react';
import { ClassifiedAd, MainCategory, SellerType, YardStore } from '../types';

interface DropdownOption {
  value: string;
  label: string;
  hint?: string;
  icon?: React.ReactNode;
}

interface FilterDropdownProps {
  id: string;
  ariaLabel: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  leadingIcon?: React.ReactNode;
  isActive?: boolean;
  lang: 'ar' | 'en';
}

const FilterDropdown: React.FC<FilterDropdownProps> = ({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  leadingIcon,
  isActive = false,
  lang,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(() =>
    Math.max(0, options.findIndex((opt) => opt.value === value))
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const idx = Math.max(0, options.findIndex((opt) => opt.value === value));
      setFocusedIndex(idx);
      requestAnimationFrame(() => {
        optionRefs.current[idx]?.focus();
      });
    }
  }, [isOpen, options, value]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsOpen(true);
    }
  };

  const handleOptionKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (index + 1) % options.length;
      setFocusedIndex(next);
      optionRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (index - 1 + options.length) % options.length;
      setFocusedIndex(prev);
      optionRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setFocusedIndex(0);
      optionRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = options.length - 1;
      setFocusedIndex(last);
      optionRefs.current[last]?.focus();
    } else if (e.key === 'Tab') {
      setIsOpen(false);
    }
  };

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        id={`${id}-button`}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-listbox`}
        aria-label={ariaLabel}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full h-11 px-3 rounded-lg border text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
          isActive
            ? 'bg-amber-500/10 border-amber-500/60 text-white font-semibold'
            : 'bg-slate-900 border-slate-700 hover:border-slate-600 text-slate-200 font-medium'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {leadingIcon && <span className="shrink-0 text-amber-500">{leadingIcon}</span>}
          <span className="truncate">{selectedOption?.label}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-amber-400' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-labelledby={`${id}-button`}
          aria-activedescendant={`${id}-option-${focusedIndex}`}
          className={`absolute top-full mt-1.5 w-full min-w-[210px] bg-slate-950 border border-slate-700 rounded-xl shadow-2xl p-1.5 z-40 space-y-0.5 ${
            lang === 'ar' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <li key={option.value} role="none">
                <button
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  id={`${id}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(option.value)}
                  onKeyDown={(e) => handleOptionKeyDown(e, index)}
                  className={`w-full min-h-[40px] px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    isSelected
                      ? 'bg-amber-500/15 text-amber-400 font-bold'
                      : 'text-slate-200 hover:bg-slate-900 hover:text-white font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0 text-start">
                    {option.icon && (
                      <span className={`shrink-0 ${isSelected ? 'text-amber-400' : 'text-slate-400'}`}>
                        {option.icon}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate">{option.label}</span>
                      {option.hint && (
                        <span className="block text-[10px] text-slate-400 font-normal truncate">
                          {option.hint}
                        </span>
                      )}
                    </span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-amber-400" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

interface ClassifiedsFeedProps {
  ads: ClassifiedAd[];
  stores?: YardStore[];
  lang: 'ar' | 'en';
  externalCategory?: 'all' | MainCategory;
  externalCity?: string;
  externalSearchQuery?: string;
  selectedStoreId?: string | null;
  selectedStoreName?: string;
  onClearStoreFilter?: () => void;
  onOpenPostAd: () => void;
  onOpenCreateStore: () => void;
  onOpenVoiceSearch: () => void;
  onOpenCommissionCalc: () => void;
  onOpenOathModal: (sellerType: SellerType) => void;
  onOpenStaffDirectory?: () => void;
  onSelectAdForDetail: (ad: ClassifiedAd) => void;
  favoriteIds?: Set<string>;
  onToggleFavoriteAd?: (ad: ClassifiedAd) => void;
}

export const ClassifiedsFeed: React.FC<ClassifiedsFeedProps> = ({
  ads,
  stores = [],
  lang,
  externalCategory,
  externalCity,
  externalSearchQuery,
  selectedStoreId,
  selectedStoreName,
  onClearStoreFilter,
  onOpenPostAd,
  onOpenCreateStore,
  onOpenVoiceSearch,
  onOpenCommissionCalc,
  onOpenOathModal,
  onOpenStaffDirectory,
  onSelectAdForDetail,
  favoriteIds,
  onToggleFavoriteAd
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | MainCategory>('all');
  const [activeSellerType, setActiveSellerType] = useState<'all' | SellerType | 'multi_car'>('all');
  const [adStatusFilter, setAdStatusFilter] = useState<'all' | 'verified' | 'standard'>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'lowest_price' | 'highest_rating'>('newest');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (externalCategory !== undefined) setActiveCategory(externalCategory);
  }, [externalCategory]);

  useEffect(() => {
    if (externalCity !== undefined) setSelectedCity(externalCity);
  }, [externalCity]);

  useEffect(() => {
    if (externalSearchQuery !== undefined) setSearchQuery(externalSearchQuery);
  }, [externalSearchQuery]);

  const storeRatingMap = useMemo(() => {
    const map = new Map<string, number>();
    stores.forEach((store) => {
      const score = typeof store.averageRating === 'number' ? store.averageRating : store.rating;
      if (typeof score === 'number' && Number.isFinite(score)) {
        map.set(store.id, score);
      }
    });
    return map;
  }, [stores]);

  const getAdRating = (ad: ClassifiedAd): number => {
    if (ad.yardStoreId && storeRatingMap.has(ad.yardStoreId)) {
      return storeRatingMap.get(ad.yardStoreId)!;
    }
    if (ad.sellerType === 'yard_store') return 4.6;
    if (ad.phoneVerified && ad.warrantyDays > 0) return 4.5;
    if (ad.phoneVerified) return 4.2;
    return 3.8;
  };

  const filteredAds = useMemo(() => {
    const matched = ads.filter(ad => {
      // Store filter if triggered from StoresDirectoryModal
      if (selectedStoreId && ad.yardStoreId !== selectedStoreId) {
        return false;
      }

      // Category filter
      if (activeCategory !== 'all' && ad.category !== activeCategory) {
        return false;
      }

      // Seller Type / Multi-car filter
      if (activeSellerType === 'multi_car') {
        if (!ad.isMultiCarListing) return false;
      } else if (activeSellerType !== 'all') {
        if (ad.sellerType !== activeSellerType) return false;
      }

      // Ad Status filter: Verified (موقع موثق) vs Standard (أفراد)
      if (adStatusFilter === 'verified' && ad.sellerType !== 'yard_store') {
        return false;
      }
      if (adStatusFilter === 'standard' && ad.sellerType !== 'individual') {
        return false;
      }

      // City filter
      if (selectedCity !== 'all' && !ad.city.includes(selectedCity)) {
        return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = ad.titleAr.toLowerCase().includes(q) || ad.titleEn.toLowerCase().includes(q);
        const matchesDesc = ad.descriptionAr.toLowerCase().includes(q);
        const matchesVehicle = ad.vehicleCompatible.toLowerCase().includes(q);
        const matchesLocation = ad.locationDetails?.toLowerCase().includes(q) || false;
        const matchesCars = ad.includedCars?.some(c => c.toLowerCase().includes(q)) || false;
        if (!matchesTitle && !matchesDesc && !matchesVehicle && !matchesLocation && !matchesCars) return false;
      }

      return true;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'lowest_price') {
        const priceDiff = a.price - b.price;
        if (priceDiff !== 0) return priceDiff;
        return (b.postedTimestamp || 0) - (a.postedTimestamp || 0);
      }
      if (sortBy === 'highest_rating') {
        const ratingDiff = getAdRating(b) - getAdRating(a);
        if (Math.abs(ratingDiff) > 0.001) return ratingDiff;
        const viewsDiff = (b.viewsCount || 0) - (a.viewsCount || 0);
        if (viewsDiff !== 0) return viewsDiff;
        return (b.postedTimestamp || 0) - (a.postedTimestamp || 0);
      }
      return (b.postedTimestamp || 0) - (a.postedTimestamp || 0);
    });
  }, [ads, storeRatingMap, selectedStoreId, activeCategory, activeSellerType, adStatusFilter, selectedCity, searchQuery, sortBy]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedStoreId) count += 1;
    if (activeCategory !== 'all') count += 1;
    if (activeSellerType !== 'all') count += 1;
    if (adStatusFilter !== 'all') count += 1;
    if (selectedCity !== 'all') count += 1;
    if (sortBy !== 'newest') count += 1;
    if (searchQuery.trim()) count += 1;
    return count;
  }, [selectedStoreId, activeCategory, activeSellerType, adStatusFilter, selectedCity, sortBy, searchQuery]);

  const hasActiveFilters = activeFilterCount > 0;

  const handleResetFilters = () => {
    setActiveCategory('all');
    setActiveSellerType('all');
    setAdStatusFilter('all');
    setSelectedCity('all');
    setSortBy('newest');
    setSearchQuery('');
    onClearStoreFilter?.();
  };

  const cityOptions: DropdownOption[] = useMemo(
    () => [
      { value: 'all', label: lang === 'ar' ? 'جميع المناطق والمدن' : 'All Cities', icon: <MapPin className="w-3.5 h-3.5" /> },
      { value: 'الرياض', label: lang === 'ar' ? 'الرياض (الحائر / السلي)' : 'Riyadh (Al-Hair / Al-Sulai)', icon: <MapPin className="w-3.5 h-3.5" /> },
      { value: 'جدة', label: lang === 'ar' ? 'جدة (بريمان)' : 'Jeddah (Briman)', icon: <MapPin className="w-3.5 h-3.5" /> },
      { value: 'الدمام', label: lang === 'ar' ? 'الدمام (سيهات)' : 'Dammam (Saihat)', icon: <MapPin className="w-3.5 h-3.5" /> },
      { value: 'القصيم', label: lang === 'ar' ? 'القصيم / بريدة' : 'Qassim / Buraydah', icon: <MapPin className="w-3.5 h-3.5" /> },
      { value: 'خميس مشيط', label: lang === 'ar' ? 'خميس مشيط والجنوب' : 'Khamis Mushait & South', icon: <MapPin className="w-3.5 h-3.5" /> },
    ],
    [lang]
  );

  const verificationOptions: DropdownOption[] = useMemo(
    () => [
      {
        value: 'all',
        label: lang === 'ar' ? 'جميع الحالات (الكل)' : 'All Statuses',
        hint: lang === 'ar' ? 'المواقع الموثقة والأفراد' : 'Verified yards & standard ads',
        icon: <SlidersHorizontal className="w-3.5 h-3.5" />,
      },
      {
        value: 'verified',
        label: lang === 'ar' ? 'موقع موثق' : 'Verified',
        hint: lang === 'ar' ? 'متاجر وتشاليح معتمدة (3%)' : 'Certified yard stores (3%)',
        icon: <ShieldCheck className="w-3.5 h-3.5" />,
      },
      {
        value: 'standard',
        label: lang === 'ar' ? 'أفراد' : 'Standard',
        hint: lang === 'ar' ? 'إعلانات الملاك والأفراد (1.5%)' : 'Individual seller listings (1.5%)',
        icon: <User className="w-3.5 h-3.5" />,
      },
    ],
    [lang]
  );

  const sortOptions: DropdownOption[] = useMemo(
    () => [
      {
        value: 'newest',
        label: lang === 'ar' ? 'الأحدث أولاً' : 'Newest First',
        hint: lang === 'ar' ? 'أحدث الإعلانات المنشورة' : 'Most recently posted ads',
        icon: <Clock className="w-3.5 h-3.5" />,
      },
      {
        value: 'lowest_price',
        label: lang === 'ar' ? 'الأقل سعراً' : 'Lowest Price',
        hint: lang === 'ar' ? 'ترتيب تصاعدي حسب السعر' : 'Price ascending (SAR)',
        icon: <ArrowUpDown className="w-3.5 h-3.5" />,
      },
      {
        value: 'highest_rating',
        label: lang === 'ar' ? 'الأعلى تقييماً' : 'Highest Rating',
        hint: lang === 'ar' ? 'حسب تقييم التشاليح والموثوقية' : 'Top-rated yards & verified sellers',
        icon: <Star className="w-3.5 h-3.5" />,
      },
    ],
    [lang]
  );

  return (
    <section id="classifieds" className="py-14 bg-slate-900 border-t border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header & Main Actions */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 mb-8">
          <div>
            <div className={`flex items-center gap-2 text-xs font-semibold text-amber-500 mb-1.5 ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              <span>{lang === 'ar' ? 'سوق إعلانات التشليح والسكراب المفتوح' : 'Open Auto & Equipment Marketplace'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400 font-mono tabular-nums">{filteredAds.length} {lang === 'ar' ? 'إعلان نشط' : 'Active Ads'}</span>
            </div>
            
            <h2 className={`text-2xl sm:text-3xl font-extrabold text-white ${lang === 'en' ? 'tracking-tight' : ''}`}>
              {lang === 'ar' ? 'إعلانات قطع الغيار، الديزل، الشيولات، وسكراب المعادن' : 'Classifieds: Cars, Diesel, Loaders & Scrap'}
            </h2>
            
            <p className="mt-1.5 text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
              {lang === 'ar' ? (
                'النشر مجاناً للجميع 100% · للتشاليح 3% مع إمكانية إعلان أكثر من سيارة وقسم مغلظ · للأفراد 1.5% مع إعلان واحد كل 24 ساعة وقفل الحذف ليوم كامل.'
              ) : (
                'Free posting · 3% for yards with multi-car listings and oath · 1.5% for individuals with 1 ad/24h and 24h delete lock.'
              )}
            </p>
          </div>

          {/* Action Hub Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => onOpenOathModal('yard_store')}
              className="px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-950 border border-amber-500/30 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Scale className="w-3.5 h-3.5 text-amber-500" />
              <span>{lang === 'ar' ? 'قَسَم التشاليح (3%)' : 'Yard Oath'}</span>
            </button>

            <button
              onClick={onOpenCommissionCalc}
              className="px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-950 border border-slate-800 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Calculator className="w-3.5 h-3.5 text-slate-400" />
              <span>{lang === 'ar' ? 'حاسبة العمولة' : 'Calculator'}</span>
            </button>

            {onOpenStaffDirectory && (
              <button
                onClick={onOpenStaffDirectory}
                className="px-3 py-2 text-xs font-bold text-emerald-400 hover:text-white bg-slate-950 border border-emerald-500/30 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'الموظفون (6)' : 'Staff (6)'}</span>
              </button>
            )}

            <button
              onClick={onOpenCreateStore}
              className="px-3.5 py-2 text-xs font-bold text-white hover:text-slate-950 bg-slate-800 hover:bg-amber-400 border border-slate-700 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Building2 className="w-4 h-4 text-amber-400" />
              <span>{lang === 'ar' ? 'افتح متجر تشليح (مجاناً)' : 'Open Free Yard Store'}</span>
            </button>

            <button
              onClick={onOpenPostAd}
              className="px-4 py-2 text-xs font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'ar' ? 'أضف إعلانك مجاناً' : 'Post Free Ad'}</span>
            </button>
          </div>
        </div>

        {/* Categories Tab Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6 text-xs">
          <button
            onClick={() => setActiveCategory('all')}
            className={`py-2.5 px-3 rounded-xl border text-center transition-all cursor-pointer font-bold ${
              activeCategory === 'all' 
                ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md' 
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
            }`}
          >
            {lang === 'ar' ? 'كافة الأقسام' : 'All Categories'}
          </button>

          <button
            onClick={() => setActiveCategory('cars')}
            className={`py-2.5 px-3 rounded-xl border text-center transition-all cursor-pointer font-bold flex items-center justify-center gap-1.5 ${
              activeCategory === 'cars' 
                ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md' 
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'سيارات وتشاليح' : 'Cars & 4x4'}</span>
          </button>

          <button
            onClick={() => setActiveCategory('trucks')}
            className={`py-2.5 px-3 rounded-xl border text-center transition-all cursor-pointer font-bold flex items-center justify-center gap-1.5 ${
              activeCategory === 'trucks' 
                ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md' 
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تريلات وشاحنات ديزل' : 'Heavy Trucks'}</span>
          </button>

          <button
            onClick={() => setActiveCategory('heavy_machinery')}
            className={`py-2.5 px-3 rounded-xl border text-center transition-all cursor-pointer font-bold flex items-center justify-center gap-1.5 ${
              activeCategory === 'heavy_machinery' 
                ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md' 
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'شيولات ومعدات ثقيلة' : 'Heavy Equipment'}</span>
          </button>

          <button
            onClick={() => setActiveCategory('scrap_metals')}
            className={`py-2.5 px-3 rounded-xl border text-center transition-all cursor-pointer font-bold flex items-center justify-center gap-1.5 col-span-2 sm:col-span-1 ${
              activeCategory === 'scrap_metals' 
                ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md' 
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
            }`}
          >
            <Recycle className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'سكراب وحديد ونحاس' : 'Scrap & Metals'}</span>
          </button>
        </div>

        {/* Filter Toolbar (Search, City, Status, Seller Type) */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 mb-8 space-y-3">
          {/* Row 1: Search, City & Verification Status */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            
            {/* Search Input */}
            <div className="relative md:col-span-6">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 rtl:right-3.5 rtl:left-auto ltr:left-3.5 ltr:right-auto top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'ar' ? 'ابحث في الإعلانات: اسم القطعة، مكان تركيبها (مثال: خلف المكينة)، فورد، أكتروس، شيول، نحاس...' : 'Search ads, mounting location, model, scrap...'}
                className="w-full h-11 bg-slate-900 border border-slate-700 rounded-lg pr-10 pl-9 rtl:pr-10 rtl:pl-9 ltr:pl-10 ltr:pr-9 text-xs sm:text-sm text-white leading-normal placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute left-3 rtl:left-3 rtl:right-auto ltr:right-3 ltr:left-auto top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* City Dropdown */}
            <div className="md:col-span-3">
              <FilterDropdown
                id="classifieds-city-filter"
                ariaLabel={lang === 'ar' ? 'تصفية حسب المدينة' : 'Filter by city'}
                value={selectedCity}
                options={cityOptions}
                onChange={setSelectedCity}
                leadingIcon={<MapPin className="w-4 h-4" aria-hidden="true" />}
                isActive={selectedCity !== 'all'}
                lang={lang}
              />
            </div>

            {/* Verification / Ad Status Dropdown */}
            <div className="md:col-span-3">
              <FilterDropdown
                id="classifieds-verification-filter"
                ariaLabel={lang === 'ar' ? 'تصفية حسب الحالة: موقع موثق أو أفراد' : 'Filter by status: Verified or Standard'}
                value={adStatusFilter}
                options={verificationOptions}
                onChange={(nextVal) => setAdStatusFilter(nextVal as 'all' | 'verified' | 'standard')}
                leadingIcon={<ShieldCheck className="w-4 h-4" aria-hidden="true" />}
                isActive={adStatusFilter !== 'all'}
                lang={lang}
              />
            </div>

          </div>

          {/* Row 2: Seller Type Segmented Control & Reset Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-900 rounded-lg border border-slate-800 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setActiveSellerType('all')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeSellerType === 'all' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang === 'ar' ? 'الكل' : 'All'}
              </button>
              <button
                type="button"
                onClick={() => setActiveSellerType('yard_store')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeSellerType === 'yard_store' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'متاجر التشاليح (3%)' : 'Yard Stores (3%)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSellerType('multi_car')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeSellerType === 'multi_car' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'أكثر من سيارة' : 'Multi-Car'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSellerType('individual')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activeSellerType === 'individual' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'أفراد (1.5%)' : 'Individuals (1.5%)'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-between sm:justify-end">
              <div className="min-w-[200px] flex-1 sm:flex-initial">
                <FilterDropdown
                  id="classifieds-sort-filter"
                  ariaLabel={lang === 'ar' ? 'ترتيب الإعلانات' : 'Sort classifieds'}
                  value={sortBy}
                  options={sortOptions}
                  onChange={(nextVal) => setSortBy(nextVal as 'newest' | 'lowest_price' | 'highest_rating')}
                  leadingIcon={<ArrowUpDown className="w-4 h-4" aria-hidden="true" />}
                  isActive={sortBy !== 'newest'}
                  lang={lang}
                />
              </div>

              <button
                type="button"
                onClick={handleResetFilters}
                disabled={!hasActiveFilters}
                aria-label={lang === 'ar' ? 'إعادة ضبط جميع الفلاتر' : 'Reset all filters'}
                className={`h-11 px-4 rounded-lg border text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  hasActiveFilters
                    ? 'bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border-amber-500/40 cursor-pointer'
                    : 'bg-slate-900 text-slate-500 border-slate-800 opacity-60 cursor-not-allowed'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'ar' ? 'إعادة ضبط' : 'Reset'}</span>
                {hasActiveFilters && (
                  <span className="font-mono tabular-nums text-[11px]">({activeFilterCount})</span>
                )}
              </button>
            </div>
          </div>

          {selectedStoreId && (
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-amber-400 font-bold">
                {lang === 'ar' ? `عرض إعلانات متجر: ${selectedStoreName || selectedStoreId}` : `Store: ${selectedStoreName || selectedStoreId}`}
              </span>
            </div>
          )}
        </div>

        {/* Ads Cards Grid */}
        {filteredAds.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredAds.map((ad) => {
              const whatsappLink = `https://wa.me/${ad.sellerPhone.replace(/^0/, '966')}?text=${encodeURIComponent(
                `السلام عليكم، بخصوص إعلانك في منصة قطعة: ${ad.titleAr} المعروض بسعر ${ad.price} ${ad.priceUnitAr || 'ر.س'}`
              )}`;

              return (
                <div
                  key={ad.id}
                  className="bg-[#14161f] border border-white/10 hover:border-[#ffb800]/50 rounded-sm overflow-hidden flex flex-col justify-between transition-all duration-200 group"
                >
                  
                  {/* Lead with Imagery */}
                  <div 
                    className="relative aspect-[4/3] bg-slate-900 overflow-hidden cursor-pointer"
                    onClick={() => onSelectAdForDetail(ad)}
                  >
                    <img
                      src={ad.images[0]}
                      alt={ad.titleAr}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Favorite toggle */}
                    {onToggleFavoriteAd && (
                      <div className="absolute top-3 left-3 rtl:left-3 rtl:right-auto ltr:right-3 ltr:left-auto flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavoriteAd(ad);
                          }}
                          aria-label={
                            favoriteIds?.has(`ad__${ad.id}`)
                              ? lang === 'ar'
                                ? 'إزالة من المفضلة'
                                : 'Remove from favorites'
                              : lang === 'ar'
                              ? 'حفظ في المفضلة'
                              : 'Save to favorites'
                          }
                          className="p-2.5 rounded-full bg-slate-950/85 backdrop-blur-md border border-slate-700 hover:border-rose-500/60 text-slate-200 transition-colors cursor-pointer"
                        >
                          <Heart
                            className={`w-5 h-5 transition-colors ${
                              favoriteIds?.has(`ad__${ad.id}`)
                                ? 'text-rose-500 fill-rose-500'
                                : 'text-slate-300 hover:text-rose-400'
                            }`}
                          />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Ad Body Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    
                    <div>
                      {/* Clean Seller & Testing Warranty Row */}
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        {ad.sellerType === 'yard_store' ? (
                          <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-950 text-amber-400 border border-amber-500/40 flex items-center gap-1.5">
                            <Building2 className="w-4 h-4 text-amber-500 shrink-0" />
                            <span>{lang === 'ar' ? 'متجر تشليح معتمد (3%)' : 'Yard Store (3%)'}</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-950 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                            <User className="w-4 h-4 shrink-0" />
                            <span>{lang === 'ar' ? 'معلن أفراد (1.5%)' : 'Individual'}</span>
                          </span>
                        )}
                        {ad.isMultiCarListing && (
                          <span className="bg-amber-500 text-slate-950 text-[10px] font-extrabold px-2.5 py-1 rounded">
                            أكثر من سيارة تشليح
                          </span>
                        )}
                        <span className="bg-slate-950 border border-slate-800 text-emerald-400 text-[10px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>
                            {ad.warrantyDays > 0 
                              ? `${lang === 'ar' ? 'نظيف ومفحوص · ضمان' : 'Clean & Tested ·'} ${ad.warrantyDays} ${lang === 'ar' ? 'يوم' : 'Days'}`
                              : (lang === 'ar' ? 'سكراب بالوزن والميزان' : 'Scrap by Weight')}
                          </span>
                        </span>
                      </div>

                      {/* Quiet unboxed metadata */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 font-medium mb-2">
                        <span className="text-amber-500 font-bold">{ad.city}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400">{ad.district}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400">{ad.createdAt}</span>
                      </div>

                      {/* Title */}
                      <h3 
                        onClick={() => onSelectAdForDetail(ad)}
                        className="text-base font-bold text-white group-hover:text-amber-400 transition-colors cursor-pointer leading-snug"
                      >
                        {ad.titleAr}
                      </h3>

                      {/* Location details callout if given */}
                      {ad.locationDetails && (
                        <div className="mt-2 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                          <span>{ad.locationDetails}</span>
                        </div>
                      )}

                      {/* Included cars if multi-car */}
                      {ad.includedCars && ad.includedCars.length > 0 && (
                        <div className="mt-2 text-[11px] text-slate-300 bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800 flex flex-wrap gap-1">
                          <span className="text-amber-400 font-bold">السيارات:</span>
                          {ad.includedCars.join(' · ')}
                        </div>
                      )}

                      {/* Vehicle Compatibility */}
                      {!ad.includedCars && (
                        <p className="mt-2 text-xs text-slate-400">
                          <strong className="text-slate-300">{lang === 'ar' ? 'التوافق: ' : 'Fits: '}</strong>
                          {ad.vehicleCompatible}
                        </p>
                      )}
                    </div>

                    {/* Price & Actions */}
                    <div className="pt-3 border-t border-slate-800/80 space-y-3">
                      
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="font-mono text-xl font-extrabold text-amber-400 tabular-nums">
                            {ad.price.toLocaleString()}
                          </span>
                          <span className="text-xs font-bold text-slate-300">
                            {ad.priceUnitAr || 'ر.س'}
                          </span>
                          {ad.priceType === 'negotiable' && (
                            <span className="text-[10px] text-slate-500">
                              ({lang === 'ar' ? 'قابل للتفاوض' : 'Negotiable'})
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span>{ad.sellerName}</span>
                          {ad.yardStoreId && storeRatingMap.has(ad.yardStoreId) && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-0.5 text-amber-400 font-mono font-bold tabular-nums shrink-0">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                                <span>{storeRatingMap.get(ad.yardStoreId)!.toFixed(1)}</span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={whatsappLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-3 text-xs font-bold text-emerald-400 hover:text-slate-950 bg-emerald-500/10 hover:bg-emerald-400 border border-emerald-500/30 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                        </a>

                        <a
                          href={`tel:${ad.sellerPhone}`}
                          className="py-2 px-3 text-xs font-bold text-amber-400 hover:text-slate-950 bg-amber-500/10 hover:bg-amber-400 border border-amber-500/30 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'اتصال مباشر' : 'Call'}</span>
                        </a>
                      </div>

                    </div>

                  </div>

                </div>
              );
            })}
          </div>
        ) : (
          /* Empty search state */
          <div className="text-center py-16 px-4 bg-slate-950/60 border border-dashed border-slate-800 rounded-2xl max-w-lg mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 mx-auto">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">
              {lang === 'ar' ? 'لم يتم العثور على إعلانات متطابقة' : 'No matching classifieds found'}
            </h3>
            <p className="text-xs text-slate-400">
              {lang === 'ar' ? 'كن أول من ينشر إعلاناً في هذا القسم مجاناً مع التعهد بالقسم' : 'Post your ad free with our verified covenant'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2.5 text-xs font-bold text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'ar' ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenPostAd}
                className="px-5 py-2.5 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors cursor-pointer"
              >
                {lang === 'ar' ? 'أضف إعلاناً جديداً' : 'Post Ad Now'}
              </button>
            </div>
          </div>
        )}

      </div>
    </section>
  );
};
