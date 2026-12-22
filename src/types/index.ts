export type PartCategory = 'engine' | 'transmission' | 'suspension' | 'brakes' | 'body' | 'electrical' | 'cooling' | 'heavy_equipment' | 'scrap_metals';
export type PartCondition = 'oem_new' | 'used_tashlih' | 'certified_aftermarket' | 'scrap_raw';
export type ConditionGrade = 'Grade A+' | 'Grade A' | 'Grade B' | 'New OEM' | 'Scrap Batch';

export type MainCategory = 'cars' | 'trucks' | 'heavy_machinery' | 'scrap_metals';
export type SellerType = 'individual' | 'yard_store';

export interface StoreWorkingHours {
  openHour: number;
  openMinute: number;
  closeHour: number;
  closeMinute: number;
  daysOpen: number[]; // 0 = Sun ... 6 = Sat
  labelAr?: string;
}

export interface YardStore {
  id: string;
  nameAr: string;
  nameEn: string;
  category: MainCategory;
  categoryLabelAr: string;
  city: string;
  district: string;
  licenseNumber: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  verified: boolean;
  rating: number;
  reviewsCount: number;
  averageRating: number;
  ratingCount: number;
  totalListings: number;
  specialties: string[];
  descriptionAr: string;
  coverImage?: string;
  createdAt: string;
  freeSubscription: boolean; // اشتراك مجاني دائماً
  commissionRate: number; // 3% عند البيع
  oathPledgeAccepted: boolean; // أقسم بالله العظيم أي شيء ينباع أن يتم تحويل المبلغ 3 في المئة
  availableCarsForParts: string[]; // قائمة السيارات المعلنة للقطع داخل المتجر
  workingHours?: StoreWorkingHours;
  isOpen?: boolean;
  ratingDistribution?: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface ClassifiedAd {
  id: string;
  titleAr: string;
  titleEn: string;
  category: MainCategory;
  sellerType: SellerType;
  sellerName: string;
  sellerPhone: string;
  phoneVerified: boolean;
  city: string;
  district: string;
  price: number;
  priceUnitAr?: string; // 'ر.س' | 'ر.س / كجم' | 'ر.س / طن'
  priceType: 'fixed' | 'negotiable' | 'per_weight';
  cleanlinessPledgeAccepted: boolean;
  warrantyDays: number;
  warrantyTermsAr: string;
  images: string[];
  descriptionAr: string;
  vehicleCompatible: string;
  locationDetails?: string; // e.g. "خلف المكينة جهة القير"
  yardStoreId?: string;
  yardStoreName?: string;
  viewsCount: number;
  createdAt: string;
  postedTimestamp: number;
  canDeleteAfterTimestamp: number; // 24 hours lock
  status: 'active' | 'sold';
  commissionRate: number; // 3% for yards, 1.5% for individuals
  commissionDueSar: number;
  oathPledgeAccepted: boolean; // أقسم بالله العظيم...
  oathTextAr: string;
  isMultiCarListing?: boolean; // إعلان أكثر من سيارة تشليح
  includedCars?: string[]; // أسماء السيارات المشمولة في الإعلان
}

export interface DonorVehicle {
  make: string;
  model: string;
  year: number;
  vinSnippet: string;
  odometerKm: number;
  conditionNotesAr: string;
  conditionNotesEn: string;
  inspectionPassed: boolean;
  salvageTypeAr: string;
}

export interface AutoPart {
  id: string;
  nameAr: string;
  nameEn: string;
  oemNumber: string;
  category: PartCategory;
  mainCategory?: MainCategory;
  make: string;
  model: string;
  years: number[];
  condition: PartCondition;
  grade: ConditionGrade;
  price: number;
  originalPrice?: number;
  stockCount: number;
  yardNameAr: string;
  yardNameEn: string;
  yardCityAr: string;
  yardCityEn: string;
  warrantyDays: number;
  image: string;
  donorVehicle?: DonorVehicle;
  inspectionPoints: {
    pointAr: string;
    pointEn: string;
    passed: boolean;
  }[];
  compatibilityNotesAr: string;
  compatibilityNotesEn: string;
  isRare?: boolean;
}

export interface CartItem {
  part: AutoPart;
  quantity: number;
  selectedWarrantyDays: number;
  warrantyExtraPrice: number;
}

export interface VinDecodedData {
  vin: string;
  make: string;
  model: string;
  year: number;
  trim: string;
  engine: string;
  transmission: string;
  drivetrain: string;
  regionalSpec: string;
  assemblyPlant: string;
}

export interface YardOfferBid {
  id: string;
  yardName: string;
  yardCity: string;
  price: number;
  grade: ConditionGrade;
  warrantyDays: number;
  deliveryHours: number;
  notes: string;
  rating: number;
  reviewsCount: number;
}

export interface OrderItem {
  id: string;
  partName: string;
  oemNumber: string;
  price: number;
  quantity: number;
  grade: string;
  yardName: string;
}

export interface OrderDetails {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: 'cod' | 'mada' | 'apple_pay' | 'tabby';
  status: 'inspected' | 'dispatched' | 'in_transit' | 'delivered';
  currentStep: number;
  trackingCompany: string;
  trackingCode: string;
}

export interface DiagnosticResult {
  identifiedPartNameAr: string;
  identifiedPartNameEn: string;
  category: MainCategory;
  locationOnVehicle: string;
  symptomsExplained: string;
  suggestedKeywords: string[];
  estimatedPriceRangeSar: string;
  warrantyRecommendationDays: number;
  cleanlinessStandard: string;
}

export interface StaffMember {
  id: string;
  nameAr: string;
  roleAr: string;
  roleType: 'owner' | 'inquiry_lead' | 'specialist';
  phone: string;
  whatsapp: string;
  departmentAr: string;
  responsibilitiesAr: string[];
  availableHoursAr: string;
  avatar: string;
  badgeLabelAr: string;
  isOwner?: boolean;
  isInquiryDesk?: boolean;
}

export type RescueServiceType = 'bansher' | 'workshop' | 'flatbed' | 'mobile_mechanic';

export interface RescueProvider {
  id: string;
  nameAr: string;
  serviceType: RescueServiceType;
  city: string;
  district: string;
  streetDescription: string;
  nearestLandmark: string;
  phone: string;
  whatsapp: string;
  lat: number;
  lng: number;
  is24Hours: boolean;
  workingHours?: StoreWorkingHours;
  servicesOffered: string[];
  freeRegistered: boolean;
  verified: boolean;
  rating: number;
  ratingCount: number;
  ownerUid?: string;
  createdAt: string;
}

export interface RescueRequest {
  id: string;
  requesterName: string;
  phone: string;
  vehicleInfo: string;
  issueType: 'flatbed' | 'winch' | 'bansher' | 'battery' | 'mechanical';
  issueDetails: string;
  lat: number;
  lng: number;
  streetDescription: string;
  nearestLandmark: string;
  destinationText?: string;
  compassHeading?: number;
  status: 'pending' | 'dispatched' | 'completed';
  createdAt: string;
}

export type FavoriteItemType = 'part' | 'store' | 'ad';

export interface FavoriteItem {
  id: string;
  itemId: string;
  itemType: FavoriteItemType;
  titleAr: string;
  titleEn?: string;
  subtitleAr?: string;
  price?: number;
  priceUnitAr?: string;
  city?: string;
  image?: string;
  createdAt: string;
}

export type PushNotificationKind = 'order' | 'rescue' | 'price_drop' | 'system';

export interface PushNotificationItem {
  id: string;
  kind: PushNotificationKind;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  statusLabelAr: string;
  statusLabelEn: string;
  tone: 'amber' | 'emerald' | 'rose' | 'sky';
  createdAt: string;
  read: boolean;
  actionTarget?: 'tracker' | 'rescue' | 'favorites' | 'part' | 'ad';
  targetItemId?: string;
  referenceCode?: string;
}
