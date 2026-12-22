export const GOOGLE_WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/forms.body',
  'https://www.googleapis.com/auth/forms.body.readonly',
  'https://www.googleapis.com/auth/forms.responses.readonly',
  'https://mail.google.com/',
  'https://www.googleapis.com/auth/gmail.addons.current.action.compose',
  'https://www.googleapis.com/auth/gmail.addons.current.message.action',
  'https://www.googleapis.com/auth/gmail.addons.current.message.metadata',
  'https://www.googleapis.com/auth/gmail.addons.current.message.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.insert',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.metadata',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.settings.basic',
  'https://www.googleapis.com/auth/gmail.settings.sharing',
] as const;

export interface DriveFormFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface GoogleFormQuestionOption {
  value: string;
}

export interface GoogleFormItem {
  itemId?: string;
  title?: string;
  description?: string;
  questionItem?: {
    question?: {
      questionId?: string;
      required?: boolean;
      textQuestion?: {
        paragraph?: boolean;
      };
      choiceQuestion?: {
        type?: 'RADIO' | 'CHECKBOX' | 'DROP_DOWN';
        options?: GoogleFormQuestionOption[];
      };
      scaleQuestion?: {
        low?: number;
        high?: number;
        lowLabel?: string;
        highLabel?: string;
      };
      dateQuestion?: {
        includeTime?: boolean;
        includeYear?: boolean;
      };
    };
  };
  questionGroupItem?: {
    questions?: Array<{
      questionId?: string;
      rowQuestion?: { title?: string };
    }>;
  };
  pageBreakItem?: Record<string, unknown>;
  textItem?: Record<string, unknown>;
}

export interface GoogleFormResource {
  formId: string;
  info?: {
    title?: string;
    description?: string;
    documentTitle?: string;
  };
  responderUri?: string;
  linkedSheetId?: string;
  items?: GoogleFormItem[];
}

export interface GoogleFormAnswer {
  questionId: string;
  textAnswers?: {
    answers?: Array<{ value?: string }>;
  };
}

export interface GoogleFormResponseItem {
  responseId: string;
  createTime?: string;
  lastSubmittedTime?: string;
  respondentEmail?: string;
  answers?: Record<string, GoogleFormAnswer>;
}

export type QitahFormTemplateKey =
  | 'blank'
  | 'special_part_request'
  | 'yard_quality_survey'
  | 'rescue_partner_onboarding';

export class WorkspaceAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'WorkspaceAuthError';
    this.status = status;
  }
}

export function extractGoogleFormId(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  // Match URLs like https://docs.google.com/forms/d/<ID>/edit or /d/e/<ID>
  const urlMatch = trimmed.match(/\/forms\/d\/(?:e\/)?([a-zA-Z0-9_-]{10,})/);
  const candidate = urlMatch ? urlMatch[1] : trimmed;
  const sanitized = candidate.replace(/[^a-zA-Z0-9_-]/g, '');
  return sanitized;
}

async function workspaceFetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new WorkspaceAuthError('Session expired or missing Google Forms permission.', 401);
  }

  const text = await res.text();
  let parsed: any = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = {};
  }

  if (!res.ok) {
    const apiMsg = parsed?.error?.message || `Google API request failed (${res.status})`;
    throw new Error(apiMsg);
  }

  return parsed as T;
}

export async function listGoogleFormsInDrive(accessToken: string): Promise<DriveFormFile[]> {
  const query = encodeURIComponent(
    "mimeType='application/vnd.google-apps.form' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
  const data = await workspaceFetch<{ files?: DriveFormFile[] }>(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime%20desc&pageSize=30`,
    accessToken
  );
  return Array.isArray(data.files) ? data.files : [];
}

export async function getGoogleForm(
  accessToken: string,
  formId: string
): Promise<GoogleFormResource> {
  const safeId = extractGoogleFormId(formId);
  if (!safeId) {
    throw new Error('Invalid Google Form ID.');
  }
  const encodedId = encodeURIComponent(safeId);
  return workspaceFetch<GoogleFormResource>(
    `https://forms.googleapis.com/v1/forms/${encodedId}`,
    accessToken
  );
}

export async function getGoogleFormResponses(
  accessToken: string,
  formId: string
): Promise<GoogleFormResponseItem[]> {
  const safeId = extractGoogleFormId(formId);
  if (!safeId) {
    throw new Error('Invalid Google Form ID.');
  }
  const encodedId = encodeURIComponent(safeId);
  const data = await workspaceFetch<{ responses?: GoogleFormResponseItem[] }>(
    `https://forms.googleapis.com/v1/forms/${encodedId}/responses`,
    accessToken
  );
  return Array.isArray(data.responses) ? data.responses : [];
}

export async function createGoogleForm(
  accessToken: string,
  title: string,
  documentTitle?: string
): Promise<GoogleFormResource> {
  const cleanTitle = title.trim().slice(0, 200) || 'نموذج قطعة جديد';
  const cleanDocTitle = (documentTitle || cleanTitle).trim().slice(0, 200);
  return workspaceFetch<GoogleFormResource>('https://forms.googleapis.com/v1/forms', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      info: {
        title: cleanTitle,
        documentTitle: cleanDocTitle,
      },
    }),
  });
}

export async function batchUpdateGoogleForm(
  accessToken: string,
  formId: string,
  requests: Array<Record<string, unknown>>
): Promise<GoogleFormResource> {
  const safeId = extractGoogleFormId(formId);
  if (!safeId) {
    throw new Error('Invalid Google Form ID.');
  }
  const encodedId = encodeURIComponent(safeId);
  const res = await workspaceFetch<{ form?: GoogleFormResource }>(
    `https://forms.googleapis.com/v1/forms/${encodedId}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        includeFormInResponse: true,
        requests,
      }),
    }
  );
  if (res.form) return res.form;
  return getGoogleForm(accessToken, safeId);
}

export async function trashGoogleFormFile(accessToken: string, formId: string): Promise<void> {
  const safeId = extractGoogleFormId(formId);
  if (!safeId) {
    throw new Error('Invalid Google Form ID.');
  }
  const encodedId = encodeURIComponent(safeId);
  await workspaceFetch<Record<string, unknown>>(
    `https://www.googleapis.com/drive/v3/files/${encodedId}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({ trashed: true }),
    }
  );
}

export function buildTemplateRequests(
  template: QitahFormTemplateKey,
  lang: 'ar' | 'en',
  description?: string
): Array<Record<string, unknown>> {
  const requests: Array<Record<string, unknown>> = [];
  const trimmedDesc = description?.trim();

  if (trimmedDesc) {
    requests.push({
      updateFormInfo: {
        info: { description: trimmedDesc },
        updateMask: 'description',
      },
    });
  }

  const pushQuestion = (
    index: number,
    title: string,
    required: boolean,
    kind: 'short' | 'paragraph' | 'radio',
    options?: string[]
  ) => {
    const question: Record<string, unknown> = { required };
    if (kind === 'radio' && options?.length) {
      question.choiceQuestion = {
        type: 'RADIO',
        options: options.map((value) => ({ value })),
      };
    } else {
      question.textQuestion = { paragraph: kind === 'paragraph' };
    }

    requests.push({
      createItem: {
        item: {
          title,
          questionItem: { question },
        },
        location: { index },
      },
    });
  };

  if (template === 'special_part_request') {
    pushQuestion(
      0,
      lang === 'ar' ? 'الشركة الصانعة والموديل وسنة الصنع' : 'Vehicle Make, Model & Year',
      true,
      'short'
    );
    pushQuestion(
      1,
      lang === 'ar' ? 'رقم الهيكل (VIN) - 17 خانة (اختياري)' : '17-Digit VIN Number (Optional)',
      false,
      'short'
    );
    pushQuestion(
      2,
      lang === 'ar' ? 'وصف القطعة المطلوبة بالتفصيل' : 'Requested Part Description',
      true,
      'paragraph'
    );
    pushQuestion(
      3,
      lang === 'ar' ? 'المدينة' : 'City',
      true,
      'radio',
      lang === 'ar'
        ? ['الرياض', 'جدة', 'الدمام', 'القصيم', 'مدينة أخرى']
        : ['Riyadh', 'Jeddah', 'Dammam', 'Qassim', 'Other City']
    );
    pushQuestion(
      4,
      lang === 'ar' ? 'رقم الجوال أو الواتساب للتواصل' : 'Mobile / WhatsApp Number',
      true,
      'short'
    );
  } else if (template === 'yard_quality_survey') {
    pushQuestion(
      0,
      lang === 'ar' ? 'اسم التشليح أو المتجر' : 'Salvage Yard / Store Name',
      true,
      'short'
    );
    pushQuestion(
      1,
      lang === 'ar' ? 'تقييم نظافة القطعة ومطابقتها للوصف' : 'Part Cleanliness & Description Accuracy',
      true,
      'radio',
      lang === 'ar'
        ? ['ممتاز ومطابق 100%', 'جيد جداً', 'مقبول', 'غير مطابق']
        : ['Excellent / 100% Match', 'Very Good', 'Acceptable', 'Not Matching']
    );
    pushQuestion(
      2,
      lang === 'ar' ? 'الالتزام بالضمان وسرعة الشحن' : 'Warranty Compliance & Shipping Speed',
      true,
      'radio',
      lang === 'ar'
        ? ['سريع وملتزم بالضمان', 'متوسط', 'يحتاج تحسين']
        : ['Fast & Warranty Honored', 'Average', 'Needs Improvement']
    );
    pushQuestion(
      3,
      lang === 'ar' ? 'ملاحظات إضافية أو اقتراحات' : 'Additional Feedback or Suggestions',
      false,
      'paragraph'
    );
  } else if (template === 'rescue_partner_onboarding') {
    pushQuestion(
      0,
      lang === 'ar' ? 'اسم الورشة أو السطحة أو البنشر' : 'Workshop / Flatbed / Mobile Tire Name',
      true,
      'short'
    );
    pushQuestion(
      1,
      lang === 'ar' ? 'نوع الخدمة المقدمة' : 'Service Type',
      true,
      'radio',
      lang === 'ar'
        ? ['سطحة هيدروليك / سحب', 'بنشر متنقل وإطارات', 'ورشة صيانة وميكانيكا', 'بطاريات وكهرباء']
        : ['Hydraulic Flatbed', 'Mobile Tire Repair', 'Mechanical Workshop', 'Battery & Electrical']
    );
    pushQuestion(
      2,
      lang === 'ar' ? 'المدينة والحي ونطاق التغطية' : 'City, District & Coverage Area',
      true,
      'short'
    );
    pushQuestion(
      3,
      lang === 'ar' ? 'رقم الجوال المتاح على مدار الساعة' : '24/7 Dispatch Phone Number',
      true,
      'short'
    );
  }

  return requests;
}
