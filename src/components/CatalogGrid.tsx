import React, { useState, useMemo } from 'react';
import { 
  Filter, 
  Search, 
  Shield, 
  MapPin, 
  Check, 
  Plus, 
  Eye, 
  Sparkles, 
  Info,
  Car,
  CheckCircle,
  SlidersHorizontal,
  ChevronDown,
  Heart,
  Box
} from 'lucide-react';
import { AutoPart, PartCondition } from '../types';

interface CatalogGridProps {
  parts: AutoPart[];
  lang: 'ar' | 'en';
  selectedMake: string;
  selectedModel: string;
  selectedYear: string;
  selectedCategory: string;
  selectedCity?: string;
  onFilterChange: (filters: { make?: string; model?: string; year?: string; category?: string; query?: string; city?: string }) => void;
  onSelectPart: (part: AutoPart) => void;
  onAddToCart: (part: AutoPart) => void;
  onOpenDispatch: () => void;
  onOpenPart3D?: (part: AutoPart) => void;
  onOpen3DStudio?: () => void;
  favoriteIds?: Set<string>;
  onToggleFavoritePart?: (part: AutoPart) => void;
}

export const CatalogGrid: React.FC<CatalogGridProps> = ({
  parts,
  lang,
  selectedMake,
  selectedModel,
  selectedYear,
  selectedCategory,
  selectedCity: propSelectedCity,
  onFilterChange,
  onSelectPart,
  onAddToCart,
  onOpenDispatch,
  onOpenPart3D,
  onOpen3DStudio,
  favoriteIds,
  onToggleFavoritePart
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCondition, setSelectedCondition] = useState<string>('all');
  const [internalCity, setInternalCity] = useState<string>('all');
  const selectedCity = propSelectedCity !== undefined ? propSelectedCity : internalCity;
  const setSelectedCity = (city: string) => {
    setInternalCity(city);
    onFilterChange({ city });
  };
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'warranty'>('featured');
  const [addedPartId, setAddedPartId] = useState<string | null>(null);

  // Filter parts based on all criteria
  const filteredParts = useMemo(() => {
    return parts.filter((part) => {
      // Search query (name, oem, make, model)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = part.nameAr.toLowerCase().includes(q) || part.nameEn.toLowerCase().includes(q);
        const matchesOem = part.oemNumber.toLowerCase().includes(q);
        const matchesMake = part.make.toLowerCase().includes(q);
        const matchesModel = part.model.toLowerCase().includes(q);
        if (!matchesName && !matchesOem && !matchesMake && !matchesModel) return false;
      }

      // Make
      if (selectedMake !== 'all' && part.make.toLowerCase() !== selectedMake.toLowerCase()) {
        return false;
      }

      // Model (bidirectional match so 'لاند كروزر VXR' matches 'لاند كروزر')
      if (selectedModel !== 'all' && selectedModel !== 'مطابق لرقم الهيكل') {
        const modLower = selectedModel.toLowerCase();
        const partModLower = part.model.toLowerCase();
        if (!partModLower.includes(modLower) && !modLower.includes(partModLower)) {
          return false;
        }
      }

      // Year
      if (selectedYear !== 'all') {
        const yrNum = parseInt(selectedYear, 10);
        if (!part.years.includes(yrNum)) return false;
      }

      // Category (matches both sub-category and mainCategory)
      if (selectedCategory !== 'all' && part.category !== selectedCategory && part.mainCategory !== selectedCategory) {
        return false;
      }

      // Condition
      if (selectedCondition !== 'all' && part.condition !== selectedCondition) {
        return false;
      }

      // City
      if (selectedCity !== 'all' && part.yardCityAr !== selectedCity && part.yardCityEn.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'warranty') return b.warrantyDays - a.warrantyDays;
      return 0; // default order
    });
  }, [parts, searchQuery, selectedMake, selectedModel, selectedYear, selectedCategory, selectedCondition, selectedCity, sortBy]);

  const handleQuickAdd = (part: AutoPart) => {
    onAddToCart(part);
    setAddedPartId(part.id);
    setTimeout(() => {
      setAddedPartId(null);
    }, 1500);
  };

  return (
    <section id="catalog" className="py-12 bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className={`flex items-center gap-2 text-xs font-semibold text-amber-500 mb-1 ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              <span>{lang === 'ar' ? 'المستودع الرقمي الموحد' : 'Unified Digital Inventory'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400 font-mono tabular-nums">{filteredParts.length} {lang === 'ar' ? 'قطعة متوفرة' : 'Parts In Stock'}</span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-extrabold text-white ${lang === 'en' ? 'tracking-tight' : ''}`}>
              {lang === 'ar' ? 'قطع الغيار المفحوصة والمضمونة' : 'Certified Inspected Spare Parts'}
            </h2>
          </div>

          {/* Quick Request & 3D Studio CTA */}
          <div className="flex flex-wrap items-center gap-2.5">
            {onOpen3DStudio && (
              <button
                type="button"
                onClick={onOpen3DStudio}
                className="px-3.5 py-2 text-xs font-bold text-sky-400 hover:text-slate-950 bg-slate-900 hover:bg-sky-400 border border-sky-500/35 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Box className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'مشاهدة ثلاثية الأبعاد 3D' : 'Interactive 3D Studio'}</span>
              </button>
            )}
            <span className="text-xs text-slate-400 hidden sm:inline">
              {lang === 'ar' ? 'لم تجد القطعة المطلوبة؟' : 'Can\'t find your specific part?'}
            </span>
            <button
              onClick={onOpenDispatch}
              className="px-3.5 py-2 text-xs font-bold text-amber-400 hover:text-slate-950 bg-slate-900 hover:bg-amber-400 border border-amber-500/30 hover:border-amber-400 rounded-lg transition-colors cursor-pointer"
            >
              {lang === 'ar' ? 'إرسال طلب لـ 350+ تشليح' : 'Broadcast to 350+ Yards'}
            </button>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-8 space-y-4">
          
          <div className="flex flex-col md:flex-row items-center gap-3">
            
            {/* Search Input (Part Name, OEM, Model) */}
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 rtl:right-3.5 rtl:left-auto ltr:left-3.5 ltr:right-auto top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'ar' ? 'ابحث باسم القطعة، رقم القطعة OEM (مثل 04465-AZ201)، أو الموديل...' : 'Search by part name, OEM code (e.g. 04465-AZ201), or vehicle...'}
                className="w-full h-11 bg-slate-950 border border-slate-700/80 rounded-lg pr-10 pl-9 rtl:pr-10 rtl:pl-9 ltr:pl-10 ltr:pr-9 text-xs sm:text-sm text-white leading-normal placeholder-slate-500 focus:outline-none focus:border-amber-500"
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

            {/* City Filter */}
            <div className="w-full md:w-52">
              <div className="relative">
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="w-full h-11 bg-slate-950 border border-slate-700/80 rounded-lg pr-3 pl-9 rtl:pr-3 rtl:pl-9 ltr:pl-3 ltr:pr-9 text-xs sm:text-sm text-slate-200 leading-normal focus:outline-none focus:border-amber-500 appearance-none cursor-pointer"
                >
                  <option value="all">{lang === 'ar' ? 'جميع المناطق والمدن' : 'All Regions'}</option>
                  <option value="الرياض">{lang === 'ar' ? 'الرياض (الحائر)' : 'Riyadh (Al-Ha\'ir)'}</option>
                  <option value="جدة">{lang === 'ar' ? 'جدة (بريمان)' : 'Jeddah (Briman)'}</option>
                  <option value="الدمام">{lang === 'ar' ? 'المنطقة الشرقية (الدمام)' : 'Dammam Hub'}</option>
                  <option value="القصيم">{lang === 'ar' ? 'القصيم (بريدة)' : 'Qassim'}</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute left-3 rtl:left-3 rtl:right-auto ltr:right-3 ltr:left-auto top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Sort Select */}
            <div className="w-full md:w-52">
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full h-11 bg-slate-950 border border-slate-700/80 rounded-lg pr-3 pl-9 rtl:pr-3 rtl:pl-9 ltr:pl-3 ltr:pr-9 text-xs sm:text-sm text-slate-200 leading-normal focus:outline-none focus:border-amber-500 appearance-none cursor-pointer"
                >
                  <option value="featured">{lang === 'ar' ? 'الترتيب: المقترح' : 'Sort: Featured'}</option>
                  <option value="price_asc">{lang === 'ar' ? 'السعر: من الأقل للأعلى' : 'Price: Low to High'}</option>
                  <option value="price_desc">{lang === 'ar' ? 'السعر: من الأعلى للأقل' : 'Price: High to Low'}</option>
                  <option value="warranty">{lang === 'ar' ? 'أطول فترة ضمان' : 'Longest Warranty'}</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute left-3 rtl:left-3 rtl:right-auto ltr:right-3 ltr:left-auto top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

          </div>

          {/* Condition Filter Segmented Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950 rounded-lg text-xs">
              <button
                onClick={() => setSelectedCondition('all')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer font-medium ${
                  selectedCondition === 'all' 
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-sm' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang === 'ar' ? 'كافة القطع' : 'All Conditions'}
              </button>

              <button
                onClick={() => setSelectedCondition('used_tashlih')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer font-medium ${
                  selectedCondition === 'used_tashlih' 
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-sm' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang === 'ar' ? 'تشليح مفحوص ومضمون' : 'Certified Salvage (Tashlih)'}
              </button>

              <button
                onClick={() => setSelectedCondition('oem_new')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer font-medium ${
                  selectedCondition === 'oem_new' 
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-sm' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang === 'ar' ? 'أصلي وكالة جديد' : 'Brand New OEM'}
              </button>

              <button
                onClick={() => setSelectedCondition('certified_aftermarket')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer font-medium ${
                  selectedCondition === 'certified_aftermarket' 
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-sm' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang === 'ar' ? 'بديل تجاري معتمد' : 'Certified Aftermarket'}
              </button>
            </div>

            {/* Active Filters Clear Button */}
            {(selectedMake !== 'all' || selectedModel !== 'all' || selectedYear !== 'all' || selectedCategory !== 'all' || selectedCondition !== 'all' || selectedCity !== 'all' || searchQuery) && (
              <button
                onClick={() => {
                  onFilterChange({ make: 'all', model: 'all', year: 'all', category: 'all', query: '', city: 'all' });
                  setSelectedCondition('all');
                  setSelectedCity('all');
                  setSearchQuery('');
                }}
                className="text-xs text-amber-400 hover:underline cursor-pointer"
              >
                {lang === 'ar' ? 'مسح جميع الفلاتر' : 'Clear All Filters'}
              </button>
            )}
          </div>

        </div>

        {/* Parts Grid */}
        {filteredParts.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredParts.map((part) => {
              const isAdded = addedPartId === part.id;
              
              return (
                <div
                  key={part.id}
                  className="bg-[#14161f] border border-white/10 rounded-sm overflow-hidden flex flex-col justify-between hover:border-[#ffb800]/50 transition-all duration-200 group"
                >
                  
                  {/* Lead with imagery (65-75% visual weight) */}
                  <div className="relative aspect-[4/3] bg-slate-950 overflow-hidden cursor-pointer" onClick={() => onSelectPart(part)}>
                    <img
                      src={part.image}
                      alt={lang === 'ar' ? part.nameAr : part.nameEn}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Favorite Heart Button */}
                    {onToggleFavoritePart && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavoritePart(part);
                        }}
                        aria-label={
                          favoriteIds?.has(`part__${part.id}`)
                            ? lang === 'ar'
                              ? 'إزالة من المفضلة'
                              : 'Remove from favorites'
                            : lang === 'ar'
                            ? 'حفظ في المفضلة'
                            : 'Save to favorites'
                        }
                        title={
                          favoriteIds?.has(`part__${part.id}`)
                            ? lang === 'ar'
                              ? 'محفوظ في المفضلة'
                              : 'Saved'
                            : lang === 'ar'
                            ? 'إضافة للمفضلة'
                            : 'Favorite'
                        }
                        className="absolute top-3 left-3 rtl:left-3 rtl:right-auto ltr:right-3 ltr:left-auto p-2.5 rounded-full bg-slate-950/85 backdrop-blur-md border border-slate-700 hover:border-rose-500/60 text-slate-200 transition-colors cursor-pointer"
                      >
                        <Heart
                          className={`w-5 h-5 transition-colors ${
                            favoriteIds?.has(`part__${part.id}`)
                              ? 'text-rose-500 fill-rose-500'
                              : 'text-slate-300 hover:text-rose-400'
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Card Content & Metadata */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    
                    <div>
                      {/* Clean Status Badges Row */}
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className="px-2.5 py-1 text-[11px] font-bold rounded-md bg-slate-950 text-amber-400 border border-amber-500/30">
                          {part.grade}
                        </span>
                        {part.isRare && (
                          <span className="px-2.5 py-1 text-[10px] font-bold rounded-md bg-rose-500/90 text-white">
                            {lang === 'ar' ? 'قطعة نادرة' : 'Rare Item'}
                          </span>
                        )}
                        <span className="bg-slate-950 border border-slate-800 text-emerald-400 text-[10px] font-semibold px-2.5 py-1 rounded flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5 shrink-0" />
                          <span>{part.warrantyDays} {lang === 'ar' ? 'يوماً ضمان فحص' : 'Days Warranty'}</span>
                        </span>
                      </div>

                      {/* Quiet Unboxed Metadata */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 mb-2 font-medium">
                        <span>{part.make} {part.model}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-400">{part.oemNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400">{lang === 'ar' ? part.yardCityAr : part.yardCityEn}</span>
                      </div>

                      {/* Part Title */}
                      <h3 
                        onClick={() => onSelectPart(part)}
                        className="text-base font-bold text-white group-hover:text-amber-400 transition-colors cursor-pointer leading-snug"
                      >
                        {lang === 'ar' ? part.nameAr : part.nameEn}
                      </h3>

                      {/* Donor Vehicle Note if Tashlih */}
                      {part.donorVehicle && (
                        <div className="mt-2 text-[11px] text-slate-400 bg-slate-950/50 p-2 rounded border border-slate-800/80">
                          <span className="text-amber-400/90 font-semibold block">
                            {lang === 'ar' ? 'مستخرج من: ' : 'Salvaged from: '}
                            {part.donorVehicle.make} {part.donorVehicle.model} ({part.donorVehicle.year})
                          </span>
                          <span className="font-mono text-slate-400">
                            {lang === 'ar' ? `ممشى ${part.donorVehicle.odometerKm.toLocaleString()} كم` : `${part.donorVehicle.odometerKm.toLocaleString()} km`}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Price and CTA Strip */}
                    <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-xl font-extrabold text-amber-400 tabular-nums">
                            {part.price.toLocaleString()}
                          </span>
                          <span className="text-xs font-semibold text-slate-300">
                            {lang === 'ar' ? 'ر.س' : 'SAR'}
                          </span>
                        </div>
                        {part.originalPrice && (
                          <span className="text-[11px] text-slate-400 line-through font-mono">
                            {part.originalPrice.toLocaleString()} {lang === 'ar' ? 'ر.س' : 'SAR'}
                          </span>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-1.5">
                        {onOpenPart3D && (
                          <button
                            type="button"
                            onClick={() => onOpenPart3D(part)}
                            className="px-2 py-2 rounded-lg bg-slate-800 hover:bg-sky-500/20 border border-slate-700 hover:border-sky-500/40 text-sky-400 text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                            title={lang === 'ar' ? 'معاينة ثلاثية الأبعاد 360°' : '3D Interactive View'}
                          >
                            <Box className="w-3.5 h-3.5" />
                            <span>3D</span>
                          </button>
                        )}
                        <button
                          onClick={() => onSelectPart(part)}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          title={lang === 'ar' ? 'تقرير الفحص ومطابقة الهيكل' : 'Inspection Report'}
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleQuickAdd(part)}
                          disabled={part.stockCount === 0}
                          className={`px-3 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                            isAdded
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'تمت الإضافة' : 'Added'}</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'شراء' : 'Buy'}</span>
                            </>
                          )}
                        </button>
                      </div>

                    </div>

                  </div>

                </div>
              );
            })}
          </div>
        ) : (
          /* Empty Search State with Dispatch Action */
          <div className="text-center py-16 px-4 bg-slate-900/60 border border-dashed border-slate-800 rounded-xl space-y-4 max-w-xl mx-auto">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">
              {lang === 'ar' ? 'لم نعثر على قطع متطابقة مع هذا الفلتر' : 'No exact matching parts found'}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {lang === 'ar' ? (
                'القطع النادرة للتشليح لا تُعرض كلها فوراً على المتجر. اضغط الزر أدناه لبث طلبك فوراً لـ 350+ ورشة وتشليح في الحائر وبريمان لتلقي العروض خلال دقائق.'
              ) : (
                'Many rare salvaged parts are in staging. Broadcast your request to 350+ yards in Al-Ha\'ir and Briman to receive live competitive quotes.'
              )}
            </p>
            <button
              onClick={onOpenDispatch}
              className="px-5 py-2.5 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
            >
              {lang === 'ar' ? 'بث طلب فوري للتشاليح' : 'Broadcast Part Request Now'}
            </button>
          </div>
        )}

      </div>
    </section>
  );
};
