import { WorkspaceAuthError } from './googleForms';

export interface GmailHeader {
  name: string;
  value: string;
}

export interface GmailMessagePart {
  mimeType?: string;
  filename?: string;
  body?: {
    data?: string;
    size?: number;
  };
  parts?: GmailMessagePart[];
}

export interface GmailRawMessage {
  id: string;
  threadId?: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: string;
  payload?: GmailMessagePart & {
    headers?: GmailHeader[];
  };
}

export interface GmailMessageSummary {
  id: string;
  threadId?: string;
  labelIds: string[];
  snippet: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  internalDateMs: number;
  isUnread: boolean;
  isStarred: boolean;
  bodyText: string;
}

export interface GmailLabel {
  id: string;
  name: string;
  type?: 'system' | 'user';
  messagesTotal?: number;
  messagesUnread?: number;
}

function sanitizeId(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '');
}

async function gmailFetch<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new WorkspaceAuthError('Session expired or missing Gmail authorization.', 401);
  }

  const text = await res.text();
  let parsed: any = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = {};
  }

  if (!res.ok) {
    const apiMsg = parsed?.error?.message || `Gmail API request failed (${res.status})`;
    if (res.status === 403 && /insufficient/i.test(apiMsg)) {
      throw new WorkspaceAuthError(apiMsg, 401);
    }
    throw new Error(apiMsg);
  }

  return parsed as T;
}

function decodeBase64UrlUtf8(encoded?: string): string {
  if (!encoded) return '';
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (base64.length % 4)) % 4;
    const padded = base64 + '='.repeat(padLen);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

function encodeBase64UrlUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeMimeHeaderUtf8(value: string): string {
  // Encode non-ASCII header text safely per RFC 2047
  if (/^[\x20-\x7E]*$/.test(value)) return value;
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

function stripHtmlTagsToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractBodyText(part?: GmailMessagePart): string {
  if (!part) return '';
  if (part.mimeType === 'text/plain' && part.body?.data) {
    return decodeBase64UrlUtf8(part.body.data);
  }
  if (Array.isArray(part.parts)) {
    for (const sub of part.parts) {
      const plain = extractBodyText(sub);
      if (plain) return plain;
    }
    for (const sub of part.parts) {
      if (sub.mimeType === 'text/html' && sub.body?.data) {
        return stripHtmlTagsToText(decodeBase64UrlUtf8(sub.body.data));
      }
    }
  }
  if (part.mimeType === 'text/html' && part.body?.data) {
    return stripHtmlTagsToText(decodeBase64UrlUtf8(part.body.data));
  }
  if (part.body?.data) {
    return decodeBase64UrlUtf8(part.body.data);
  }
  return '';
}

function normalizeMessage(raw: GmailRawMessage): GmailMessageSummary {
  const headers = raw.payload?.headers || [];
  const findHeader = (name: string) =>
    headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

  const labelIds = Array.isArray(raw.labelIds) ? raw.labelIds : [];
  const internalDateMs = Number(raw.internalDate || Date.now());
  const extractedBody = extractBodyText(raw.payload);

  return {
    id: raw.id,
    threadId: raw.threadId,
    labelIds,
    snippet: raw.snippet || '',
    subject: findHeader('Subject') || '(بدون موضوع / No Subject)',
    from: findHeader('From') || '',
    to: findHeader('To') || '',
    date: findHeader('Date') || new Date(internalDateMs).toISOString(),
    internalDateMs,
    isUnread: labelIds.includes('UNREAD'),
    isStarred: labelIds.includes('STARRED'),
    bodyText: extractedBody || raw.snippet || '',
  };
}

export async function listGmailLabels(accessToken: string): Promise<GmailLabel[]> {
  const data = await gmailFetch<{ labels?: GmailLabel[] }>(
    'https://gmail.googleapis.com/gmail/v1/users/me/labels',
    accessToken
  );
  return Array.isArray(data.labels) ? data.labels : [];
}

export async function listGmailMessages(
  accessToken: string,
  options: { query?: string; labelId?: string; maxResults?: number } = {}
): Promise<GmailMessageSummary[]> {
  const params = new URLSearchParams();
  params.set('maxResults', String(options.maxResults ?? 20));
  if (options.query?.trim()) {
    params.set('q', options.query.trim());
  }
  if (options.labelId && options.labelId !== 'ALL') {
    params.set('labelIds', options.labelId);
  }

  const listData = await gmailFetch<{ messages?: Array<{ id: string }> }>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`,
    accessToken
  );

  const refs = Array.isArray(listData.messages) ? listData.messages.slice(0, 20) : [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map((m) =>
      gmailFetch<GmailRawMessage>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
          sanitizeId(m.id)
        )}?format=full`,
        accessToken
      ).catch(() => null)
    )
  );

  return details
    .filter((item): item is GmailRawMessage => Boolean(item))
    .map(normalizeMessage);
}

export async function getGmailMessage(
  accessToken: string,
  messageId: string
): Promise<GmailMessageSummary> {
  const safeId = sanitizeId(messageId);
  if (!safeId) throw new Error('Invalid Gmail message ID.');
  const raw = await gmailFetch<GmailRawMessage>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(safeId)}?format=full`,
    accessToken
  );
  return normalizeMessage(raw);
}

function buildMimeRaw(to: string, subject: string, body: string): string {
  const cleanTo = to.replace(/[\r\n]+/g, '').trim();
  const cleanSubject = subject.replace(/[\r\n]+/g, ' ').trim();
  const lines = [
    `To: ${cleanTo}`,
    `Subject: ${encodeMimeHeaderUtf8(cleanSubject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    body,
  ];
  return encodeBase64UrlUtf8(lines.join('\r\n'));
}

export async function sendGmailEmail(
  accessToken: string,
  payload: { to: string; subject: string; body: string }
): Promise<{ id: string }> {
  const raw = buildMimeRaw(payload.to, payload.subject, payload.body);
  return gmailFetch<{ id: string }>(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ raw }),
    }
  );
}

export async function createGmailDraft(
  accessToken: string,
  payload: { to: string; subject: string; body: string }
): Promise<{ id: string }> {
  const raw = buildMimeRaw(payload.to, payload.subject, payload.body);
  return gmailFetch<{ id: string }>(
    'https://gmail.googleapis.com/gmail/v1/users/me/drafts',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ message: { raw } }),
    }
  );
}

export async function modifyGmailMessageLabels(
  accessToken: string,
  messageId: string,
  addLabelIds: string[],
  removeLabelIds: string[]
): Promise<GmailMessageSummary> {
  const safeId = sanitizeId(messageId);
  if (!safeId) throw new Error('Invalid Gmail message ID.');
  const raw = await gmailFetch<GmailRawMessage>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(safeId)}/modify`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ addLabelIds, removeLabelIds }),
    }
  );
  return normalizeMessage(raw);
}

export async function trashGmailMessage(
  accessToken: string,
  messageId: string
): Promise<void> {
  const safeId = sanitizeId(messageId);
  if (!safeId) throw new Error('Invalid Gmail message ID.');
  await gmailFetch<Record<string, unknown>>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(safeId)}/trash`,
    accessToken,
    {
      method: 'POST',
    }
  );
}
