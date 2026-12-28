// 报名方式提取纯函数：从招聘公告文本或 Excel 表格单元格中自动识别网页链接、电子邮箱与联系电话。

export interface ExtractedApplicationMethods {
  urls: string[];
  emails: string[];
  phones: string[];
}

// 仅匹配 ASCII URL 字符，避免紧随网址后的中文说明（如 “http://a.com/系统报名”）被一并吞入链接。
const URL_PATTERN = /https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/gi;
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
// 匹配常见中国大陆座机（如 025-52090262、86-010-82544652）或手机号（1[3-9]xxxxxxxxx）。
const PHONE_PATTERN = /(?:\+?86[-\s]?)?(?:0\d{2,3}[-\s]?\d{7,8}|1[3-9]\d{9})(?!\d)/g;

const TRAILING_PUNCT_PATTERN = /[.,;:!?'"`)\]}]+$/;

function cleanUrl(raw: string): string {
  return raw.replace(TRAILING_PUNCT_PATTERN, '');
}

function cleanPhone(raw: string): string {
  return raw.trim().replace(/\s+/g, '');
}

function dedupe(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.toLowerCase();
    if (!item || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/** 从单段文本中提取去重后的报名链接、邮箱与联系电话。 */
export function extractApplicationMethods(text: string): ExtractedApplicationMethods {
  if (!text) return { urls: [], emails: [], phones: [] };

  const urls = dedupe(
    Array.from(text.matchAll(URL_PATTERN), (m) => cleanUrl(m[0])).filter(
      (u) => u.length > 8 && /^https?:\/\//i.test(u),
    ),
  );

  // 先移除已识别的 URL 再提取邮箱与电话，避免 URL 路径中的数字或 @ 符号造成误识别。
  let textWithoutUrls = text;
  for (const url of urls) {
    textWithoutUrls = textWithoutUrls.split(url).join(' ');
  }

  const emails = dedupe(
    Array.from(textWithoutUrls.matchAll(EMAIL_PATTERN), (m) => m[0].trim()),
  );

  const phones = dedupe(
    Array.from(textWithoutUrls.matchAll(PHONE_PATTERN), (m) => cleanPhone(m[0])).filter(
      (p) => p.replace(/\D/g, '').length >= 7,
    ),
  );

  return { urls, emails, phones };
}

/** 合并多组已提取的报名方式并去重。 */
export function mergeApplicationMethods(
  list: ExtractedApplicationMethods[],
): ExtractedApplicationMethods {
  return {
    urls: dedupe(list.flatMap((x) => x.urls)),
    emails: dedupe(list.flatMap((x) => x.emails)),
    phones: dedupe(list.flatMap((x) => x.phones)),
  };
}

export function hasApplicationMethods(m: ExtractedApplicationMethods): boolean {
  return m.urls.length > 0 || m.emails.length > 0 || m.phones.length > 0;
}

export interface TextSegment {
  type: 'text' | 'url' | 'email';
  value: string;
  href?: string;
}

/** 将文本切分为普通文本、可点击网址与可点击邮箱片段，便于在表格和详情页直接渲染链接。 */
export function linkifyTextSegments(text: string): TextSegment[] {
  if (!text) return [];
  const tokenPattern =
    /(https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/gi;
  const segments: TextSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(tokenPattern)) {
    const start = match.index ?? 0;
    const raw = match[0];
    if (start > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, start) });
    }
    if (/^https?:\/\//i.test(raw)) {
      const cleaned = cleanUrl(raw);
      const trailing = raw.slice(cleaned.length);
      segments.push({ type: 'url', value: cleaned, href: cleaned });
      if (trailing) {
        segments.push({ type: 'text', value: trailing });
      }
    } else {
      segments.push({ type: 'email', value: raw, href: `mailto:${raw}` });
    }
    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return segments;
}
