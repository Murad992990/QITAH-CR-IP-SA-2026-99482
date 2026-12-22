import { StaffMember } from '../types';

export const STAFF_MEMBERS: StaffMember[] = [
  {
    id: 'staff-1',
    nameAr: 'خالد الزهراني',
    roleAr: 'المالك والمشرف العام على المنصة والتطبيق',
    roleType: 'owner',
    phone: '0500606601',
    whatsapp: '0500606601',
    departmentAr: 'الإدارة العامة والملكية الفكرية',
    badgeLabelAr: 'المالك والمشرف العام',
    isOwner: true,
    isInquiryDesk: true,
    availableHoursAr: 'متاح للاتصال والواتساب يومياً (9:00 ص - 11:00 م)',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    responsibilitiesAr: [
      'الإشراف المباشر والملكية الكاملة لمنصة وتطبيق قطعة',
      'اعتماد متاجر التشاليح الكبرى وعقود الساحات المركزية',
      'متابعة تحويلات نسب الأمانة (3% للتشاليح و 1.5% للأفراد)',
      'الشكاوى والنزاعات التجارية وحماية حقوق المشترين'
    ]
  },
  {
    id: 'staff-2',
    nameAr: 'مراد الزهراني',
    roleAr: 'المشرف التنفيذي ومسؤول الاستعلامات المباشرة',
    roleType: 'inquiry_lead',
    phone: '0507738454',
    whatsapp: '0507738454',
    departmentAr: 'خدمة العملاء والاستعلامات المركزية',
    badgeLabelAr: 'مسؤول الاستعلامات المباشر',
    isOwner: false,
    isInquiryDesk: true,
    availableHoursAr: 'خدمة العملاء واتساب واتصال على مدار اليوم (24/7)',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
    responsibilitiesAr: [
      'استقبال استعلامات قطع الغيار الصعبة والنادرة فوراً',
      'التواصل المباشر مع الورش وأصحاب السيارات عبر الواتساب',
      'توجيه الطلبات لساحات تشاليح الحائر وبريمان وسيهات',
      'التأكد من جاهزية القطعة للشحن والتسليم السريع'
    ]
  },
  {
    id: 'staff-3',
    nameAr: 'فهد الزهراني',
    roleAr: 'أخصائي استعلامات تشاليح السيارات والصالون والجيوب 4x4',
    roleType: 'specialist',
    phone: '0507738454',
    whatsapp: '0507738454',
    departmentAr: 'قسم تشاليح سيارات الركاب والجيوب',
    badgeLabelAr: 'أخصائي سيارات وركاب',
    isOwner: false,
    isInquiryDesk: false,
    availableHoursAr: 'السبت - الخميس (8:00 ص - 10:00 م)',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=300&q=80',
    responsibilitiesAr: [
      'مطابقة مكائن وجيرات سيارات فورد، تويوتا، لكزس، نيسان وهيونداي',
      'فحص كود القطع والتوافق الصريح عبر رقم الهيكل VIN',
      'ضمان سلامة قطع البودي والواجهات الأمامية والمساعدات'
    ]
  },
  {
    id: 'staff-4',
    nameAr: 'سلطان القحطاني',
    roleAr: 'أخصائي استعلامات التريلات والشاحنات والديزل',
    roleType: 'specialist',
    phone: '0507738454',
    whatsapp: '0507738454',
    departmentAr: 'قسم الشاحنات ومحركات الديزل',
    badgeLabelAr: 'أخصائي ديزل وتريلات',
    isOwner: false,
    isInquiryDesk: false,
    availableHoursAr: 'يومياً (7:00 ص - 9:00 م)',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80',
    responsibilitiesAr: [
      'تشاليح شاحنات أكتروس Actros MP4/MP3، فولفو FH، مان ومرسيدس',
      'استعلامات طرمبات الديزل ضغط عالي والبخاخات والتيربو',
      'فحص قيور الشاحنات ZF والدفرنسات وتريلات النقل'
    ]
  },
  {
    id: 'staff-5',
    nameAr: 'م. عبد العزيز العتيبي',
    roleAr: 'مهندس استعلامات الشيولات والمعدات الثقيلة والهيدروليك',
    roleType: 'specialist',
    phone: '0507738454',
    whatsapp: '0507738454',
    departmentAr: 'قسم الشيولات والمعدات الثقيلة',
    badgeLabelAr: 'مهندس معدات ثقيلة',
    isOwner: false,
    isInquiryDesk: false,
    availableHoursAr: 'السبت - الخميس (8:00 ص - 8:00 م)',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80',
    responsibilitiesAr: [
      'قطع تشليح شيولات كوماتسو Komatsu 470/430 وبوكلينات كات CAT',
      'استعلامات بساتم ومضخات الهيدروليك وصمامات التحكم والمحركات',
      'معاينة واختبار الضغط والتسليم الميداني في ساحات التشليح'
    ]
  },
  {
    id: 'staff-6',
    nameAr: 'أبو راكان الحربي',
    roleAr: 'مسؤول تثمين ومشتريات سكراب المعادن والحديد والنحاس',
    roleType: 'specialist',
    phone: '0500606601',
    whatsapp: '0500606601',
    departmentAr: 'قسم مشتريات وتجارة السكراب والموازين',
    badgeLabelAr: 'مسؤول سكراب ومعادن',
    isOwner: false,
    isInquiryDesk: false,
    availableHoursAr: 'يومياً (7:00 ص - 10:00 م)',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=300&q=80',
    responsibilitiesAr: [
      'تثمين وشراء سكراب حديد المباني والهياكل بالطن وحسب الميزان',
      'استعلامات أسعار النحاس الأحمر والأصفر وكابلات الكهرباء',
      'شراء بطاريات السيارات وسكراب الألمنيوم والجنوط التالفة'
    ]
  }
];
