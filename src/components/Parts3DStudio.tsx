import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {
  X,
  RotateCw,
  Layers,
  ChevronDown,
  ChevronUp,
  Eye,
  Box,
  RotateCcw,
  Sun,
  Scan,
  Sparkles,
  Crosshair,
  AlertTriangle,
} from 'lucide-react';

export type PartAssemblyId =
  | 'turbocharger'
  | 'brake_assembly'
  | 'hydraulic_pump'
  | 'differential_gearbox';

export type InspectionViewMode = 'studio' | 'inspect' | 'xray';

export interface SubPartInspectMeta {
  id: string;
  labelAr: string;
  labelEn: string;
  materialAr: string;
  materialEn: string;
  noteAr: string;
  noteEn: string;
}

interface Parts3DStudioProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  initialAssembly?: PartAssemblyId;
  contextPartTitle?: string | null;
}

interface ExplodablePart {
  mesh: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeDelta: THREE.Vector3;
  meta: SubPartInspectMeta;
}

interface AssemblyMetadata {
  id: PartAssemblyId;
  shortAr: string;
  shortEn: string;
  titleAr: string;
  titleEn: string;
  oemCode: string;
}

const ASSEMBLIES: AssemblyMetadata[] = [
  {
    id: 'turbocharger',
    shortAr: 'تيربو مزدوج',
    shortEn: 'Twin Turbo',
    titleAr: 'شاحن تيربو مزدوج (Twin-Scroll Turbo)',
    titleEn: 'Twin-Scroll Turbocharger Assembly',
    oemCode: 'GT35-844-SA',
  },
  {
    id: 'brake_assembly',
    shortAr: 'هوب وكليبر 6 بساتم',
    shortEn: 'Brake Kit',
    titleAr: 'طقم هوب رياضي وكليبر 6 بساتم',
    titleEn: 'Ventilated Rotor & 6-Piston Caliper',
    oemCode: 'BRM-380-KIT',
  },
  {
    id: 'differential_gearbox',
    shortAr: 'دفرنس وتروس',
    shortEn: 'Differential',
    titleAr: 'مجموعة دفرنس وتروس تفاضلية مقوّاة',
    titleEn: 'Heavy-Duty Crown & Pinion Differential',
    oemCode: 'DFR-4110-HD',
  },
  {
    id: 'hydraulic_pump',
    shortAr: 'طرمبة هيدروليك',
    shortEn: 'Hydraulic Pump',
    titleAr: 'طرمبة هيدروليك مكبسية للشيول والمعدات',
    titleEn: 'Heavy Axial-Piston Hydraulic Pump',
    oemCode: 'KMT-WA470-PTO',
  },
];

// Reusable module-scope scratch objects to avoid per-frame allocations
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _boxCenter = new THREE.Vector3();

let rectAreaLibInitialized = false;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const probeGl =
      (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!probeGl) return true;
    const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
    const unmasked = dbg ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const basic = String(probeGl.getParameter(probeGl.RENDERER) || '');
    const software = /SwiftShader|llvmpipe|Software/i.test(`${unmasked} ${basic}`);
    probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    return software;
  } catch {
    return false;
  }
}

function createBrushedPlatformTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b1f2a';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255,255,255,0.038)';
  ctx.lineWidth = 1;
  for (let r = 18; r < 256; r += 4) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function createPbrMaterial(
  variant: 'aluminum' | 'castIron' | 'darkSteel' | 'goldAnodized' | 'brass' | 'ceramic' | 'copper',
  isSoftwareGl: boolean
): THREE.MeshStandardMaterial {
  const specs: Record<typeof variant, { color: number; metalness: number; roughness: number }> = {
    aluminum: { color: 0xd0d6df, metalness: 0.9, roughness: 0.24 },
    castIron: { color: 0x4b4744, metalness: 0.72, roughness: 0.62 },
    darkSteel: { color: 0x2a2f3a, metalness: 0.85, roughness: 0.36 },
    goldAnodized: { color: 0xf59e0b, metalness: 0.82, roughness: 0.28 },
    brass: { color: 0xc99c42, metalness: 0.88, roughness: 0.3 },
    ceramic: { color: 0x2b2d32, metalness: 0.12, roughness: 0.82 },
    copper: { color: 0xb86f42, metalness: 0.86, roughness: 0.32 },
  };
  const cfg = specs[variant];
  return new THREE.MeshStandardMaterial({
    color: cfg.color,
    metalness: cfg.metalness,
    roughness: isSoftwareGl ? Math.max(cfg.roughness, 0.32) : cfg.roughness,
  });
}

function buildCompositeAssembly(
  id: PartAssemblyId,
  isSoftwareGl: boolean
): {
  group: THREE.Group;
  explodables: ExplodablePart[];
  partMaterials: THREE.MeshStandardMaterial[];
} {
  const group = new THREE.Group();
  const explodables: ExplodablePart[] = [];
  const partMaterials: THREE.MeshStandardMaterial[] = [];

  const trackMat = (mat: THREE.MeshStandardMaterial) => {
    partMaterials.push(mat);
    return mat;
  };

  const registerPart = (
    mesh: THREE.Object3D,
    delta: THREE.Vector3,
    meta: SubPartInspectMeta
  ) => {
    mesh.userData.inspectMeta = meta;
    mesh.traverse((child) => {
      child.userData.inspectRoot = mesh;
      child.userData.inspectMeta = meta;
    });
    explodables.push({
      mesh,
      basePos: mesh.position.clone(),
      explodeDelta: delta,
      meta,
    });
  };

  if (id === 'turbocharger') {
    // 1. Center CHRA cartridge
    const chraPoints = [
      new THREE.Vector2(0.0, -0.45),
      new THREE.Vector2(0.42, -0.45),
      new THREE.Vector2(0.46, -0.25),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.48, 0.25),
      new THREE.Vector2(0.42, 0.45),
      new THREE.Vector2(0.0, 0.45),
    ];
    const chraGeo = new THREE.LatheGeometry(chraPoints, 36);
    chraGeo.rotateZ(Math.PI / 2);
    const chraMesh = new THREE.Mesh(chraGeo, trackMat(createPbrMaterial('darkSteel', isSoftwareGl)));
    chraMesh.castShadow = !isSoftwareGl;
    chraMesh.receiveShadow = !isSoftwareGl;
    group.add(chraMesh);
    registerPart(chraMesh, new THREE.Vector3(0, 0.35, 0), {
      id: 'turbo-chra',
      labelAr: 'قلب التبريد الأوسط (CHRA)',
      labelEn: 'Center Bearing Housing (CHRA)',
      materialAr: 'فولاذ مبرد بالزيت والماء',
      materialEn: 'Oil & Water Cooled Forged Steel',
      noteAr: 'خلوص عمود الدوران ضمن الحدود المصنعية 0.02 مم',
      noteEn: 'Shaft play verified within 0.02mm OEM tolerance',
    });

    // 2. Compressor Aluminum Scroll Housing
    const compMat = trackMat(createPbrMaterial('aluminum', isSoftwareGl));
    const compGroup = new THREE.Group();
    compGroup.position.set(0.62, 0, 0);
    const compScroll = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.26, 22, 42), compMat);
    compScroll.rotation.y = Math.PI / 2;
    compScroll.castShadow = !isSoftwareGl;
    compGroup.add(compScroll);

    const intakeHornMat = trackMat(createPbrMaterial('aluminum', isSoftwareGl));
    intakeHornMat.side = THREE.DoubleSide;
    const intakeHorn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.48, 0.55, 32, 1, true),
      intakeHornMat
    );
    intakeHorn.rotation.z = Math.PI / 2;
    intakeHorn.position.set(0.36, 0, 0);
    compGroup.add(intakeHorn);

    const outletCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.68, 0),
      new THREE.Vector3(0.05, 1.02, 0.2),
      new THREE.Vector3(0.18, 1.12, 0.55),
    ]);
    const outletPipe = new THREE.Mesh(
      new THREE.TubeGeometry(outletCurve, 20, 0.19, 18, false),
      compMat
    );
    outletPipe.castShadow = !isSoftwareGl;
    compGroup.add(outletPipe);
    group.add(compGroup);
    registerPart(compGroup, new THREE.Vector3(0.75, 0.1, 0), {
      id: 'turbo-comp',
      labelAr: 'حلزون سحب الهواء البارد',
      labelEn: 'Compressor Aluminum Volute',
      materialAr: 'ألمنيوم مسبوك خفيف الوزن A356',
      materialEn: 'Cast Aluminum A356 Housing',
      noteAr: 'مجرى هواء مصقول داخلياً بدون تشققات أو احتكاك',
      noteEn: 'Internal shroud smooth with zero wheel contact marks',
    });

    // 3. Compressor Impeller Blades
    const impellerGroup = new THREE.Group();
    impellerGroup.position.set(0.86, 0, 0);
    const hub = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.42, 20),
      trackMat(createPbrMaterial('goldAnodized', isSoftwareGl))
    );
    hub.rotation.z = -Math.PI / 2;
    impellerGroup.add(hub);

    const bladeGeo = new THREE.BoxGeometry(0.28, 0.26, 0.025);
    const bladeCount = 11;
    const bladesInstanced = new THREE.InstancedMesh(
      bladeGeo,
      trackMat(createPbrMaterial('aluminum', isSoftwareGl)),
      bladeCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < bladeCount; i++) {
      const a = (i / bladeCount) * Math.PI * 2;
      dummy.position.set(0, Math.cos(a) * 0.18, Math.sin(a) * 0.18);
      dummy.rotation.set(a, 0.35, 0.25);
      dummy.updateMatrix();
      bladesInstanced.setMatrixAt(i, dummy.matrix);
    }
    impellerGroup.add(bladesInstanced);
    group.add(impellerGroup);
    registerPart(impellerGroup, new THREE.Vector3(1.38, 0, 0), {
      id: 'turbo-impeller',
      labelAr: 'مروحة الضغط (11 شفرة CNC)',
      labelEn: '11-Blade Billet Compressor Wheel',
      materialAr: 'ألمنيوم بليت مخرّط بدقة 7075',
      materialEn: 'Forged Billet 7075 Aluminum',
      noteAr: 'متزنة ديناميكياً حتى 120,000 دورة/دقيقة',
      noteEn: 'VSR dynamically balanced up to 120,000 RPM',
    });

    // 4. Cast Iron Turbine Volute + Twin-Scroll Flange
    const turbMat = trackMat(createPbrMaterial('castIron', isSoftwareGl));
    const turbineGroup = new THREE.Group();
    turbineGroup.position.set(-0.66, 0, 0);
    const turbVolute = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.24, 20, 40), turbMat);
    turbVolute.rotation.y = Math.PI / 2;
    turbVolute.castShadow = !isSoftwareGl;
    turbineGroup.add(turbVolute);

    const flangeShape = new THREE.Shape();
    flangeShape.moveTo(-0.34, -0.34);
    flangeShape.lineTo(0.34, -0.34);
    flangeShape.lineTo(0.34, 0.34);
    flangeShape.lineTo(-0.34, 0.34);
    flangeShape.closePath();
    const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    const flangeMesh = new THREE.Mesh(flangeGeo, turbMat);
    flangeMesh.position.set(-0.18, -0.85, -0.07);
    flangeMesh.rotation.x = Math.PI / 2;
    flangeMesh.castShadow = !isSoftwareGl;
    turbineGroup.add(flangeMesh);
    group.add(turbineGroup);
    registerPart(turbineGroup, new THREE.Vector3(-0.78, 0.1, 0), {
      id: 'turbo-turbine',
      labelAr: 'توربين العادم الحراري',
      labelEn: 'Twin-Scroll Exhaust Turbine Housing',
      materialAr: 'حديد زهر عالي التحمل الحراري SiMo',
      materialEn: 'High-Temp SiMo Ductile Cast Iron',
      noteAr: 'سليم من أي شروخ حرارية حول بوابة العادم',
      noteEn: 'Zero thermal hairline cracks around wastegate port',
    });

    // 5. V-Band Clamp & Wastegate Actuator
    const clamp = new THREE.Mesh(
      new THREE.TorusGeometry(0.49, 0.05, 14, 36),
      trackMat(createPbrMaterial('brass', isSoftwareGl))
    );
    clamp.rotation.y = Math.PI / 2;
    clamp.position.set(-0.32, 0, 0);
    group.add(clamp);
    registerPart(clamp, new THREE.Vector3(-0.32, 0.62, 0), {
      id: 'turbo-clamp',
      labelAr: 'طوق التثبيت الفولاذي V-Band',
      labelEn: 'V-Band Stainless Retaining Clamp',
      materialAr: 'ستانلس ستيل مقاوم للحرارة',
      materialEn: '304 Stainless Steel Clamp',
      noteAr: 'إحكام عزم مصنعي بدون تسريب غازات',
      noteEn: 'Verified flange seal torque with zero exhaust leak',
    });

    const actuator = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.38, 24),
      trackMat(createPbrMaterial('goldAnodized', isSoftwareGl))
    );
    actuator.position.set(0.15, 0.82, -0.35);
    actuator.castShadow = !isSoftwareGl;
    group.add(actuator);
    registerPart(actuator, new THREE.Vector3(0, 0.72, -0.35), {
      id: 'turbo-actuator',
      labelAr: 'صمام الويست جيت (Wastegate)',
      labelEn: 'Pneumatic Wastegate Actuator',
      materialAr: 'ألمنيوم أنودايزد + نابض معاير',
      materialEn: 'Anodized Aluminum & Calibrated Spring',
      noteAr: 'يفتح بسلاسة عند ضغط 1.1 بار بالاختبار المخبري',
      noteEn: 'Bench pressure-tested to open smoothly at 1.1 Bar',
    });
  } else if (id === 'brake_assembly') {
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.62, 0.34, 36),
      trackMat(createPbrMaterial('darkSteel', isSoftwareGl))
    );
    hat.rotation.x = Math.PI / 2;
    hat.castShadow = !isSoftwareGl;
    group.add(hat);
    registerPart(hat, new THREE.Vector3(0, 0, 0.48), {
      id: 'brake-hat',
      labelAr: 'صرة الهوب المركزية (Rotor Hat)',
      labelEn: 'Machined Forged Rotor Hat',
      materialAr: 'فولاذ معالج حرارياً ومقاوم للصدأ',
      materialEn: 'Heat-Treated Forged Carbon Steel',
      noteAr: 'سطح التمركز على الفلنجة مستوٍ بنسبة 100%',
      noteEn: 'Hub mounting face runout verified under 0.03mm',
    });

    const studGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.22, 12);
    studGeo.rotateX(Math.PI / 2);
    const studs = new THREE.InstancedMesh(
      studGeo,
      trackMat(createPbrMaterial('goldAnodized', isSoftwareGl)),
      5
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.18);
      dummy.updateMatrix();
      studs.setMatrixAt(i, dummy.matrix);
    }
    group.add(studs);
    registerPart(studs, new THREE.Vector3(0, 0, 0.85), {
      id: 'brake-studs',
      labelAr: 'مسامير تثبيت الجنط المقوّاة (5 مسامير)',
      labelEn: 'High-Tensile Wheel Lug Studs (5x)',
      materialAr: 'كروم موليبدينوم Grade 10.9',
      materialEn: 'Chromoly Grade 10.9 Steel',
      noteAr: 'أسنان المسامير سليمة ومفحوصة بالقياس',
      noteEn: 'All 5 stud threads gauge-checked',
    });

    const rotorGroup = new THREE.Group();
    const rotorMat = trackMat(createPbrMaterial('aluminum', isSoftwareGl));
    const rotorOuterMat = trackMat(createPbrMaterial('aluminum', isSoftwareGl));
    rotorOuterMat.side = THREE.DoubleSide;
    const rotorOuter = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.32, 48), rotorOuterMat);
    rotorOuter.position.z = 0.09;
    rotorGroup.add(rotorOuter);

    const rotorBody = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.16, 48), rotorMat);
    rotorBody.rotation.x = Math.PI / 2;
    rotorBody.castShadow = !isSoftwareGl;
    rotorBody.receiveShadow = !isSoftwareGl;
    rotorGroup.add(rotorBody);

    const vaneGeo = new THREE.BoxGeometry(0.58, 0.04, 0.12);
    const vanes = new THREE.InstancedMesh(
      vaneGeo,
      trackMat(createPbrMaterial('castIron', isSoftwareGl)),
      24
    );
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0);
      dummy.rotation.set(0, 0, a + 0.2);
      dummy.updateMatrix();
      vanes.setMatrixAt(i, dummy.matrix);
    }
    rotorGroup.add(vanes);
    group.add(rotorGroup);
    registerPart(rotorGroup, new THREE.Vector3(0, 0, -0.35), {
      id: 'brake-rotor',
      labelAr: 'قرص الهوب المهوّى 380 مم + 24 زعنفة تبريد',
      labelEn: '380mm Ventilated Rotor + 24 Cooling Vanes',
      materialAr: 'حديد عالي الكربون G3500',
      materialEn: 'High-Carbon G3500 Alloy',
      noteAr: 'سماكة الهوب 33.8 مم بدون حواف تأكل أو تموّج',
      noteEn: 'Disc thickness 33.8mm with zero lipping or warp',
    });

    const calShape = new THREE.Shape();
    calShape.moveTo(-0.35, -0.62);
    calShape.quadraticCurveTo(0.45, -0.55, 0.52, 0);
    calShape.quadraticCurveTo(0.45, 0.55, -0.35, 0.62);
    calShape.lineTo(-0.48, 0.35);
    calShape.lineTo(-0.48, -0.35);
    calShape.closePath();

    const calGeo = new THREE.ExtrudeGeometry(calShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    const caliper = new THREE.Mesh(calGeo, trackMat(createPbrMaterial('goldAnodized', isSoftwareGl)));
    caliper.position.set(0.95, 0.12, -0.22);
    caliper.castShadow = !isSoftwareGl;
    group.add(caliper);
    registerPart(caliper, new THREE.Vector3(0.75, 0.25, 0.2), {
      id: 'brake-caliper',
      labelAr: 'كليبر أحادي الكتلة 6 بساتم',
      labelEn: 'Monoblock 6-Piston Anodized Caliper',
      materialAr: 'ألمنيوم مطروق 6061-T6',
      materialEn: 'Forged 6061-T6 Monoblock Alloy',
      noteAr: 'الجلد والأختام مختبرة بضغط زيت 140 بار',
      noteEn: 'Piston seals bench-tested at 140 Bar hydraulic load',
    });

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.72, 0.09),
      trackMat(createPbrMaterial('ceramic', isSoftwareGl))
    );
    pad.position.set(0.96, 0.12, 0.16);
    group.add(pad);
    registerPart(pad, new THREE.Vector3(0.45, 0.15, 0.38), {
      id: 'brake-pad',
      labelAr: 'فحمات سيراميك مزدوجة',
      labelEn: 'Low-Dust Ceramic Brake Pads',
      materialAr: 'مركب سيراميك - كاربون عالي الاحتكاك',
      materialEn: 'Ceramic-Carbon Composite',
      noteAr: 'سماكة البطانة المتبقية 95% بدون صفير',
      noteEn: '95% pad material remaining, chamfered anti-squeal',
    });

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.15, 0.55, -0.05),
      new THREE.Vector3(1.38, 0.95, -0.2),
      new THREE.Vector3(1.1, 1.25, -0.45),
    ]);
    const hose = new THREE.Mesh(
      new THREE.TubeGeometry(hoseCurve, 20, 0.045, 12, false),
      trackMat(createPbrMaterial('darkSteel', isSoftwareGl))
    );
    group.add(hose);
    registerPart(hose, new THREE.Vector3(0.82, 0.42, -0.25), {
      id: 'brake-hose',
      labelAr: 'لي ضغط فولاذي مضفّر',
      labelEn: 'Braided Stainless Hydraulic Line',
      materialAr: 'تيفلون داخلي + جديلة ستانلس',
      materialEn: 'PTFE Core + Braided Stainless',
      noteAr: 'لا يوجد انتفاخ أو تهريب عند الكبس الكامل',
      noteEn: 'Zero bulge under max pedal line pressure',
    });
  } else if (id === 'differential_gearbox') {
    // 4th Assembly: Heavy-Duty Crown & Pinion Differential
    const dummy = new THREE.Object3D();

    // 1. Cast Iron Carrier Housing Base
    const housingGroup = new THREE.Group();
    const housingMain = new THREE.Mesh(
      new THREE.SphereGeometry(0.82, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.72),
      trackMat(createPbrMaterial('castIron', isSoftwareGl))
    );
    housingMain.rotation.x = Math.PI / 2;
    housingMain.castShadow = !isSoftwareGl;
    housingMain.receiveShadow = !isSoftwareGl;
    housingGroup.add(housingMain);

    const coverRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.085, 14, 36),
      trackMat(createPbrMaterial('darkSteel', isSoftwareGl))
    );
    coverRing.position.z = 0.04;
    housingGroup.add(coverRing);
    group.add(housingGroup);
    registerPart(housingGroup, new THREE.Vector3(0, 0, -0.78), {
      id: 'diff-housing',
      labelAr: 'جرم الدفرنس الخلفي المسبوك',
      labelEn: 'Heavy Cast-Iron Carrier Housing',
      materialAr: 'حديد زهر مقوّى لتحمل العزم الثقيل',
      materialEn: 'Nodular Ductile Cast Iron',
      noteAr: 'مفحوص من الصدأ والشروخ مع وجه نظيف',
      noteEn: 'Crack-free nodular casting with clean gasket flange',
    });

    // 2. Crown Ring Gear + 28 Precision Teeth (InstancedMesh)
    const crownGroup = new THREE.Group();
    crownGroup.position.set(-0.22, 0, 0.14);
    const ringMat = trackMat(createPbrMaterial('aluminum', isSoftwareGl));
    const crownPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.16, 40), ringMat);
    crownPlate.rotation.z = Math.PI / 2;
    crownPlate.castShadow = !isSoftwareGl;
    crownGroup.add(crownPlate);

    const toothGeo = new THREE.BoxGeometry(0.14, 0.09, 0.19);
    const teethCount = 28;
    const crownTeeth = new THREE.InstancedMesh(
      toothGeo,
      trackMat(createPbrMaterial('darkSteel', isSoftwareGl)),
      teethCount
    );
    for (let i = 0; i < teethCount; i++) {
      const a = (i / teethCount) * Math.PI * 2;
      dummy.position.set(0.08, Math.cos(a) * 0.68, Math.sin(a) * 0.68);
      dummy.rotation.set(a, 0.22, 0);
      dummy.updateMatrix();
      crownTeeth.setMatrixAt(i, dummy.matrix);
    }
    crownGroup.add(crownTeeth);
    group.add(crownGroup);
    registerPart(crownGroup, new THREE.Vector3(-0.78, 0.12, 0), {
      id: 'diff-crown',
      labelAr: 'ترس التاج الكبير (Crown Ring 41:10)',
      labelEn: '41-Tooth Helical Crown Ring Gear',
      materialAr: 'فولاذ سبائكي مصلّد بالحث 8620',
      materialEn: 'Case-Hardened 8620 Alloy Steel',
      noteAr: 'أسنان التاج مكتملة بدون تآكل أو كسر',
      noteEn: 'Gear tooth contact pattern centered & unpitted',
    });

    // 3. Pinion Gear & Splined Input Shaft (LatheGeometry)
    const pinionPts = [
      new THREE.Vector2(0, -0.35),
      new THREE.Vector2(0.24, -0.35),
      new THREE.Vector2(0.17, -0.05),
      new THREE.Vector2(0.17, 0.52),
      new THREE.Vector2(0.13, 0.56),
      new THREE.Vector2(0.13, 0.96),
      new THREE.Vector2(0, 0.96),
    ];
    const pinionGeo = new THREE.LatheGeometry(pinionPts, 28);
    pinionGeo.rotateX(Math.PI / 2);
    const pinionMesh = new THREE.Mesh(
      pinionGeo,
      trackMat(createPbrMaterial('goldAnodized', isSoftwareGl))
    );
    pinionMesh.position.set(0.26, -0.36, 0.62);
    pinionMesh.castShadow = !isSoftwareGl;
    group.add(pinionMesh);
    registerPart(pinionMesh, new THREE.Vector3(0.32, -0.32, 0.72), {
      id: 'diff-pinion',
      labelAr: 'ترس البنيون وعمود الدوران (Pinion)',
      labelEn: 'Splined Input Pinion Gear',
      materialAr: 'فولاذ مطروق عالي الصلابة HRC 60',
      materialEn: 'Induction-Hardened Forged Steel',
      noteAr: 'تطابق تام مع ترس التاج وخلوص مضبوط',
      noteEn: 'Matched lapped gear set with verified backlash',
    });

    // 4. Spider Gears & Cross Pin Carrier
    const spiderGroup = new THREE.Group();
    spiderGroup.position.set(0.16, 0.02, 0.14);
    const carrierCage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.58, 24),
      trackMat(createPbrMaterial('brass', isSoftwareGl))
    );
    carrierCage.rotation.z = Math.PI / 2;
    spiderGroup.add(carrierCage);

    const crossPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.86, 16),
      trackMat(createPbrMaterial('aluminum', isSoftwareGl))
    );
    spiderGroup.add(crossPin);
    group.add(spiderGroup);
    registerPart(spiderGroup, new THREE.Vector3(0.45, 0.56, 0.1), {
      id: 'diff-spider',
      labelAr: 'تروس الكارونة الداخلية والبنز',
      labelEn: 'Internal Spider Gears & Cross Pin',
      materialAr: 'فولاذ كرومي معالج ضد الاحتكاك',
      materialEn: 'Chrome-Moly Differential Spider Set',
      noteAr: 'دوران سلس للتروس الكوكبية بدون فضاوة زائدة',
      noteEn: 'Smooth planetary action with tight tolerances',
    });

    // 5. Dual Side Axle Output Flanges
    const flangeGroup = new THREE.Group();
    const flangeMat = trackMat(createPbrMaterial('copper', isSoftwareGl));
    const leftFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.34, 24), flangeMat);
    leftFlange.rotation.z = Math.PI / 2;
    leftFlange.position.set(-0.98, 0, 0.14);
    flangeGroup.add(leftFlange);

    const rightFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.26, 0.34, 24), flangeMat);
    rightFlange.rotation.z = Math.PI / 2;
    rightFlange.position.set(0.98, 0, 0.14);
    flangeGroup.add(rightFlange);
    group.add(flangeGroup);
    registerPart(flangeGroup, new THREE.Vector3(0.92, 0, 0), {
      id: 'diff-flanges',
      labelAr: 'فلنجات العكوس الجانبية',
      labelEn: 'Dual Axle Output Bearing Flanges',
      materialAr: 'سبائك برونز وفولاذ مقوى',
      materialEn: 'Phosphor Bronze & Forged Steel',
      noteAr: 'كراسي الرمان بيلي سليمة بدون صوت أو اهتزاز',
      noteEn: 'Side carrier bearings spin silently without play',
    });
  } else {
    // Heavy-Duty Hydraulic Axial Piston Pump
    const pumpBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.72, 1.28, 32),
      trackMat(createPbrMaterial('castIron', isSoftwareGl))
    );
    pumpBody.rotation.z = Math.PI / 2;
    pumpBody.castShadow = !isSoftwareGl;
    pumpBody.receiveShadow = !isSoftwareGl;
    group.add(pumpBody);
    registerPart(pumpBody, new THREE.Vector3(0, 0.15, 0), {
      id: 'pump-body',
      labelAr: 'جرم الطرمبة الرئيسي عالي الضغط',
      labelEn: 'Main High-Pressure Pump Barrel',
      materialAr: 'حديد مصبوب FCD500',
      materialEn: 'Ductile Cast Iron FCD500',
      noteAr: 'مفحوص بالموجات فوق الصوتية لسلامة الجدران',
      noteEn: 'Ultrasonically inspected for casting integrity',
    });

    const finGeo = new THREE.BoxGeometry(0.05, 1.52, 1.52);
    const fins = new THREE.InstancedMesh(
      finGeo,
      trackMat(createPbrMaterial('darkSteel', isSoftwareGl)),
      8
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 8; i++) {
      dummy.position.set(-0.42 + i * 0.12, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      fins.setMatrixAt(i, dummy.matrix);
    }
    group.add(fins);
    registerPart(fins, new THREE.Vector3(0, 0.52, 0), {
      id: 'pump-fins',
      labelAr: 'مشتتات وزعانف التبريد الحرارية',
      labelEn: 'Thermal Dissipation Fin Stack',
      materialAr: 'فولاذ حراري معالج',
      materialEn: 'Heat-Conductive Carbon Steel',
      noteAr: 'تبديد حراري ممتاز لعمل المعدات في الصيف',
      noteEn: 'Optimal cooling clearance for desert operations',
    });

    const shaftPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.22, 0),
      new THREE.Vector2(0.22, 0.42),
      new THREE.Vector2(0.16, 0.44),
      new THREE.Vector2(0.16, 0.95),
      new THREE.Vector2(0, 0.95),
    ];
    const shaftGeo = new THREE.LatheGeometry(shaftPts, 24);
    shaftGeo.rotateZ(-Math.PI / 2);
    const shaft = new THREE.Mesh(
      shaftGeo,
      trackMat(createPbrMaterial('aluminum', isSoftwareGl))
    );
    shaft.position.set(0.62, 0, 0);
    shaft.castShadow = !isSoftwareGl;
    group.add(shaft);
    registerPart(shaft, new THREE.Vector3(0.85, 0, 0), {
      id: 'pump-shaft',
      labelAr: 'عمود نقل الحركة المسنن (PTO)',
      labelEn: 'Splined PTO Drive Shaft',
      materialAr: 'فولاذ نيكل-كروم مقسى',
      materialEn: 'Case-Hardened Ni-Cr Steel',
      noteAr: 'تسنين العمود سليم 100% ومطابق لمضخات كوماتسو',
      noteEn: 'Drive splines intact, fits Komatsu / CAT PTO',
    });

    const flange = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.65, 1.65),
      trackMat(createPbrMaterial('darkSteel', isSoftwareGl))
    );
    flange.position.set(0.62, 0, 0);
    flange.castShadow = !isSoftwareGl;
    group.add(flange);
    registerPart(flange, new THREE.Vector3(0.45, 0, 0), {
      id: 'pump-flange',
      labelAr: 'فلنجة التثبيت القياسية SAE-C',
      labelEn: 'SAE-C Heavy Mounting Flange',
      materialAr: 'فولاذ مشكّل بالـ CNC',
      materialEn: 'CNC Machined Mounting Plate',
      noteAr: 'ثقوب التثبيت الـ 4 مطابقة للمقاسات المصنعية',
      noteEn: '4-bolt SAE-C pattern verified true',
    });

    const controlHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1.15, 1.15),
      trackMat(createPbrMaterial('brass', isSoftwareGl))
    );
    controlHead.position.set(-0.88, 0.06, 0);
    controlHead.castShadow = !isSoftwareGl;
    group.add(controlHead);
    registerPart(controlHead, new THREE.Vector3(-0.76, 0, 0), {
      id: 'pump-control',
      labelAr: 'بلوك التحكم النحاسي 350 بار',
      labelEn: '350-Bar Brass Compensator Head',
      materialAr: 'نحاس صناعي مقوّى ضد التآكل',
      materialEn: 'High-Pressure Forged Brass',
      noteAr: 'مفحوص على جهاز الضغط الهيدروليكي حتى 350 بار',
      noteEn: 'Dyno pressure tested up to 350 Bar continuous',
    });

    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.9, 0.62, 0.25),
      new THREE.Vector3(-0.55, 0.96, 0.25),
      new THREE.Vector3(0.15, 0.96, 0.25),
      new THREE.Vector3(0.25, 0.68, 0.25),
    ]);
    const manifold = new THREE.Mesh(
      new THREE.TubeGeometry(pipeCurve, 24, 0.08, 14, false),
      trackMat(createPbrMaterial('goldAnodized', isSoftwareGl))
    );
    manifold.castShadow = !isSoftwareGl;
    group.add(manifold);
    registerPart(manifold, new THREE.Vector3(-0.2, 0.68, 0.25), {
      id: 'pump-manifold',
      labelAr: 'ماسورة موازنة الضغط العالي',
      labelEn: 'High-Pressure Pilot Feedback Tube',
      materialAr: 'أنبوب فولاذي غير ملحوم',
      materialEn: 'Seamless Hydraulic Steel Tubing',
      noteAr: 'صامولات الربط محكمة وخالية من الترشيح',
      noteEn: 'Zero hydraulic weeping under load cycling',
    });
  }

  // Ground assembly bottom-center cleanly at y = 0.14 above plinth
  const box = new THREE.Box3().setFromObject(group);
  box.getCenter(_boxCenter);
  group.position.x -= _boxCenter.x;
  group.position.z -= _boxCenter.z;
  group.position.y -= box.min.y - 0.14;

  return { group, explodables, partMaterials };
}

export const Parts3DStudio: React.FC<Parts3DStudioProps> = ({
  isOpen,
  onClose,
  lang,
  initialAssembly,
  contextPartTitle,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [selectedAssembly, setSelectedAssembly] = useState<PartAssemblyId>(
    initialAssembly || 'turbocharger'
  );
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'side' | 'top' | 'detail'>(
    'overview'
  );
  const [viewMode, setViewMode] = useState<InspectionViewMode>('studio');
  const [inspectedSubPart, setInspectedSubPart] = useState<SubPartInspectMeta | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const explodeTargetRef = useRef(0);
  const autoSpinRef = useRef(true);
  const viewModeRef = useRef<InspectionViewMode>('studio');
  const inspectedSubPartIdRef = useRef<string | null>(null);
  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  // Sync incoming initialAssembly whenever studio opens
  useEffect(() => {
    if (isOpen && initialAssembly) {
      setSelectedAssembly(initialAssembly);
      setExplodeFactor(0);
      setCameraPreset('overview');
      setInspectedSubPart(null);
    }
  }, [isOpen, initialAssembly]);

  useEffect(() => {
    explodeTargetRef.current = explodeFactor;
  }, [explodeFactor]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    inspectedSubPartIdRef.current = inspectedSubPart?.id || null;
  }, [inspectedSubPart]);

  const applyCameraPreset = (preset: 'overview' | 'side' | 'top' | 'detail') => {
    setCameraPreset(preset);
    if (preset === 'overview') {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(3.4, 2.2, 3.8),
        target: new THREE.Vector3(0, 0.85, 0),
      };
    } else if (preset === 'side') {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0.0, 1.3, 4.6),
        target: new THREE.Vector3(0, 0.9, 0),
      };
    } else if (preset === 'top') {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0.1, 4.8, 0.8),
        target: new THREE.Vector3(0, 0.6, 0),
      };
    } else {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(2.1, 1.45, 2.2),
        target: new THREE.Vector3(0.2, 0.95, 0),
      };
    }
  };

  useEffect(() => {
    if (!isOpen || !hostRef.current) return;
    const container = hostRef.current;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: isSoftwareGl ? 'default' : 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    setContextLost(false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const studioBg = new THREE.Color(0x161922);
    const inspectBg = new THREE.Color(0x232938);
    scene.background = studioBg.clone();
    scene.fog = new THREE.FogExp2(0x161922, 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(3.4, 2.2, 3.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 1.6;
    controls.maxDistance = 9.5;
    controls.target.set(0, 0.85, 0);

    const stopCameraPresetOnInteract = () => {
      cameraGoalRef.current = null;
    };
    controls.addEventListener('start', stopCameraPresetOnInteract);

    // Calibrated Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xc7d8f0, 0x2a2620, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.2);
    keyLight.position.set(4.5, 6.2, 4.0);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -3.2;
      keyLight.shadow.camera.right = 3.2;
      keyLight.shadow.camera.top = 3.2;
      keyLight.shadow.camera.bottom = -3.2;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 0.85);
    rimLight.position.set(-4.2, 2.8, -3.5);
    scene.add(rimLight);

    // Studio softbox highlights on real GPU only
    if (!isSoftwareGl) {
      if (!rectAreaLibInitialized) {
        RectAreaLightUniformsLib.init();
        rectAreaLibInitialized = true;
      }
      const topSoftbox = new THREE.RectAreaLight(0xffffff, 2.4, 4.2, 2.2);
      topSoftbox.position.set(0, 4.5, 1.5);
      topSoftbox.lookAt(0, 0.8, 0);
      scene.add(topSoftbox);
    }

    // Grounded Inspection Plinth with Procedural CanvasTexture + Contact Shadow
    const platformTexture = createBrushedPlatformTexture();
    const contactTexture = createContactShadowTexture();

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.55, 0.16, 64),
      new THREE.MeshStandardMaterial({
        map: platformTexture,
        metalness: 0.45,
        roughness: 0.65,
      })
    );
    plinth.position.y = -0.08;
    plinth.receiveShadow = !isSoftwareGl;
    scene.add(plinth);

    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.36, 0.018, 12, 64),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.28 })
    );
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.005;
    scene.add(trimRing);

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6),
      new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.008;
    scene.add(contactShadow);

    // Build selected spare part assembly
    const assemblyHolder = new THREE.Group();
    scene.add(assemblyHolder);
    const {
      group: partGroup,
      explodables,
      partMaterials,
    } = buildCompositeAssembly(selectedAssembly, isSoftwareGl);
    assemblyHolder.add(partGroup);

    // Pre-compile shaders once on hardware GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Interactive Raycasting (throttled hover + click-not-drag selection)
    let lastHoverCheck = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const findInspectTarget = (clientX: number, clientY: number): ExplodablePart | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(partGroup.children, true);
      for (const hit of hits) {
        const meta = hit.object.userData.inspectMeta as SubPartInspectMeta | undefined;
        if (meta) {
          const found = explodables.find((e) => e.meta.id === meta.id);
          if (found) return found;
        }
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 65) return;
      lastHoverCheck = now;
      const hit = findInspectTarget(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return; // Ignore orbit drags
      const hit = findInspectTarget(e.clientX, e.clientY);
      if (hit) {
        setInspectedSubPart((prev) => (prev?.id === hit.meta.id ? null : hit.meta));
      } else {
        setInspectedSubPart(null);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Animation loop + Software WebGL fence-synced pacing
    let currentExplode = 0;
    let frameId = 0;
    let syncTimerId = 0;
    let cancelled = false;
    let lastTime = performance.now();

    const glCtx = renderer.getContext();
    const afterDraw = (cb: () => void) => {
      const gl2 = glCtx as WebGL2RenderingContext;
      if (typeof WebGL2RenderingContext !== 'undefined' && glCtx instanceof WebGL2RenderingContext) {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl2.flush();
          const poll = () => {
            if (cancelled) {
              gl2.deleteSync(sync);
              return;
            }
            const status = gl2.clientWaitSync(sync, 0, 0);
            if (status === gl2.TIMEOUT_EXPIRED) {
              syncTimerId = window.setTimeout(poll, 16);
              return;
            }
            gl2.deleteSync(sync);
            syncTimerId = window.setTimeout(cb, 80);
          };
          syncTimerId = window.setTimeout(poll, 16);
          return;
        }
      }
      syncTimerId = window.setTimeout(cb, 100);
    };

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // View mode updates (lighting, background, wireframe, sub-part highlight)
      const mode = viewModeRef.current;
      const targetBg = mode === 'inspect' ? inspectBg : studioBg;
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetBg, 0.15);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(targetBg, 0.15);
      }
      renderer.toneMappingExposure = THREE.MathUtils.damp(
        renderer.toneMappingExposure,
        mode === 'inspect' ? 1.24 : 1.05,
        6,
        dt
      );
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        mode === 'inspect' ? 1.35 : 0.65,
        6,
        dt
      );

      const isXray = mode === 'xray';
      for (const m of partMaterials) {
        if (m.wireframe !== isXray) {
          m.wireframe = isXray;
          m.needsUpdate = true;
        }
      }

      const activeSubId = inspectedSubPartIdRef.current;
      for (const item of explodables) {
        const isSelected = activeSubId === item.meta.id;
        item.mesh.traverse((child) => {
          const m = (child as THREE.Mesh).material;
          if (m && !Array.isArray(m) && m instanceof THREE.MeshStandardMaterial) {
            m.emissive.setHex(isSelected ? 0xf59e0b : 0x000000);
            m.emissiveIntensity = isSelected ? 0.34 : 0;
          }
        });
      }

      // Smooth damped explode interpolation
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 6, dt);
      for (const item of explodables) {
        item.mesh.position.x = item.basePos.x + item.explodeDelta.x * currentExplode;
        item.mesh.position.y = item.basePos.y + item.explodeDelta.y * currentExplode;
        item.mesh.position.z = item.basePos.z + item.explodeDelta.z * currentExplode;
      }

      if (autoSpinRef.current) {
        assemblyHolder.rotation.y += dt * 0.4;
      }

      if (cameraGoalRef.current) {
        const goal = cameraGoalRef.current;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.pos.x, 5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.pos.y, 5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.pos.z, 5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, 5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, 5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, 5, dt);
        if (camera.position.distanceTo(goal.pos) < 0.03) {
          cameraGoalRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => {
          if (!cancelled) {
            frameId = requestAnimationFrame(tick);
          }
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(syncTimerId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.removeEventListener('start', stopCameraPresetOnInteract);
      controls.dispose();
      platformTexture.dispose();
      contactTexture.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
    };
  }, [isOpen, selectedAssembly]);

  if (!isOpen) return null;

  const activeMeta = ASSEMBLIES.find((a) => a.id === selectedAssembly) || ASSEMBLIES[0];

  return (
    <div className="fixed inset-0 z-50 w-screen h-screen overflow-hidden bg-[#161922] select-none">
      {/* Full-bleed WebGL Canvas Host (Isolated ref container) */}
      <div ref={hostRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Context Lost Fallback Banner */}
      {contextLost && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/95 p-6">
          <div className="max-w-md rounded-2xl border border-amber-500/40 bg-slate-900 p-6 text-center space-y-3 shadow-2xl">
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
            <h3 className="text-base font-extrabold text-white">
              {lang === 'ar'
                ? 'تعذر تشغيل محرك الرسوميات ثلاثي الأبعاد'
                : '3D Graphics Context Unavailable'}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {lang === 'ar'
                ? 'يرجى تحديث الصفحة أو التأكد من تفعيل تسريع الرسوميات WebGL في المتصفح.'
                : 'Please refresh the page or ensure WebGL hardware acceleration is enabled in your browser.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              {lang === 'ar' ? 'العودة للمتجر' : 'Return to Store'}
            </button>
          </div>
        </div>
      )}

      {/* Minimal Top Bar Overlay (No backdrop-filter over WebGL) */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 shadow-xl max-w-[82vw]">
          <Box className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-extrabold text-white truncate">
              {contextPartTitle || (lang === 'ar' ? activeMeta.titleAr : activeMeta.titleEn)}
            </h2>
            <div className="flex items-center gap-2 text-[10px] text-slate-400">
              <span className="font-mono text-amber-400" dir="ltr">
                OEM: {activeMeta.oemCode}
              </span>
              <span aria-hidden="true">·</span>
              <span className="hidden sm:inline">
                {lang === 'ar'
                  ? 'اسحب للتدوير · انقر على أي جزء لفحصه'
                  : 'Drag to orbit · Click any sub-part to inspect'}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-white hover:border-amber-500/60 transition-colors cursor-pointer shadow-xl shrink-0"
          aria-label={lang === 'ar' ? 'إغلاق العارض ثلاثي الأبعاد' : 'Close 3D Viewer'}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Collapsible Bottom Control Dock (Unobstructed viewport, no backdrop-filter) */}
      <div className="absolute bottom-3 left-3 right-3 max-w-5xl mx-auto">
        <div className="bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
          {/* Inspected Sub-part Readout Bar (shown inside dock when clicked) */}
          {inspectedSubPart && !dockCollapsed && (
            <div className="px-4 py-2 bg-slate-900 border-b border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Crosshair className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-extrabold text-white">
                  {lang === 'ar' ? inspectedSubPart.labelAr : inspectedSubPart.labelEn}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="text-amber-400 font-semibold">
                  {lang === 'ar' ? inspectedSubPart.materialAr : inspectedSubPart.materialEn}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-emerald-400">
                  {lang === 'ar' ? inspectedSubPart.noteAr : inspectedSubPart.noteEn}
                </span>
                <button
                  type="button"
                  onClick={() => setInspectedSubPart(null)}
                  className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                  aria-label={lang === 'ar' ? 'إلغاء تحديد الجزء' : 'Clear selection'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Assembly Switcher Row */}
          <div className="px-4 py-2 flex items-center justify-between gap-2 border-b border-slate-800/80">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {ASSEMBLIES.map((asm) => (
                <button
                  key={asm.id}
                  type="button"
                  onClick={() => {
                    setSelectedAssembly(asm.id);
                    setExplodeFactor(0);
                    setInspectedSubPart(null);
                    applyCameraPreset('overview');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    selectedAssembly === asm.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                  }`}
                >
                  {lang === 'ar' ? asm.shortAr : asm.shortEn}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDockCollapsed((p) => !p)}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white cursor-pointer shrink-0"
              aria-label={lang === 'ar' ? 'طي أو فتح لوحة التحكم' : 'Toggle Controls'}
            >
              {dockCollapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {/* Interactive Controls Row */}
          {!dockCollapsed && (
            <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              {/* Exploded View Slider */}
              <div className="flex items-center gap-2.5 flex-1 min-w-[190px]">
                <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-[11px] font-bold text-slate-300 whitespace-nowrap">
                  {lang === 'ar' ? 'تفكيك القطعة:' : 'Explode:'}
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={explodeFactor}
                  onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
                  className="flex-1 accent-amber-500 cursor-pointer"
                  aria-label={lang === 'ar' ? 'تفكيك القطعة ثلاثية الأبعاد' : 'Explode 3D assembly'}
                />
                <span className="font-mono text-[11px] text-amber-400 w-9 text-end tabular-nums">
                  {Math.round(explodeFactor * 100)}%
                </span>
              </div>

              {/* View Mode Switcher (Studio / Inspect / X-Ray) */}
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                {(
                  [
                    { id: 'studio', labelAr: 'استوديو', labelEn: 'Studio', Icon: Sparkles },
                    { id: 'inspect', labelAr: 'فحص ساطع', labelEn: 'Inspect', Icon: Sun },
                    { id: 'xray', labelAr: 'هيكل X-Ray', labelEn: 'X-Ray', Icon: Scan },
                  ] as const
                ).map(({ id, labelAr, labelEn, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setViewMode(id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                      viewMode === id
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{lang === 'ar' ? labelAr : labelEn}</span>
                  </button>
                ))}
              </div>

              {/* Camera Presets, Auto Spin & Reset */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'overview', labelAr: 'الكل', labelEn: 'Overview' },
                    { id: 'detail', labelAr: 'تركيز', labelEn: 'Detail' },
                    { id: 'side', labelAr: 'جانبي', labelEn: 'Side' },
                    { id: 'top', labelAr: 'علوي', labelEn: 'Top' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyCameraPreset(preset.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                      cameraPreset === preset.id
                        ? 'bg-slate-800 text-amber-400 border-amber-500/40'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>{lang === 'ar' ? preset.labelAr : preset.labelEn}</span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setAutoSpin((p) => !p)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                    autoSpin
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  <RotateCw className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'دوران' : 'Spin'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setExplodeFactor(0);
                    setViewMode('studio');
                    setInspectedSubPart(null);
                    setAutoSpin(true);
                    applyCameraPreset('overview');
                  }}
                  className="px-2 py-1 rounded-lg text-[11px] font-bold border border-slate-800 bg-slate-900 text-slate-300 hover:text-white cursor-pointer flex items-center gap-1"
                  title={lang === 'ar' ? 'إعادة ضبط المنظور' : 'Reset 3D View'}
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'إعادة ضبط' : 'Reset'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
