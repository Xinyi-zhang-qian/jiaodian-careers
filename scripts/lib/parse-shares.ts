// 群友分享的文字只作线索。网页原文单独解析，二者不互相补值。
import { normalizeHtml } from './recheck-core';

export const names = {
  organization: '单位', title: '岗位', location: '地点', education: '学历',
  original_major_requirements: '专业', salary: '薪资', published_at: '发布日期',
  application_opens_at: '报名开始', deadline: '截止日期',
};
type Field = keyof typeof names;
type Fields = Partial<Record<Field, string>>;
const labels: Record<Field, string[]> = {
  organization: ['招聘单位', '用人单位', '单位名称', '单位', '公司名称', '公司', '机构'],
  title: ['招聘岗位', '招聘职位', '岗位名称', '职位名称', '岗位', '职位', '职务'],
  location: ['工作地点', '工作城市', '工作地区', '工作地址', '地点', '城市', '地区'],
  education: ['学历要求', '学历学位', '学历'],
  original_major_requirements: ['专业要求', '招聘专业', '专业'],
  salary: ['薪资待遇', '薪酬待遇', '薪资', '薪酬', '待遇', '工资'],
  published_at: ['发布日期', '发布时间', '公告日期', '发布'],
  application_opens_at: ['报名开始时间', '报名开始', '报名起始日期'],
  deadline: ['报名截止日期', '报名截止时间', '报名截止', '申请截止', '投递截止', '截止日期', '截止时间', '截止至', '截止'],
};
const keys = Object.keys(labels) as Field[];
const byLabel = new Map(keys.flatMap(key => labels[key].map(label => [label, key] as const)));
const alternatives = [...byLabel.keys()].sort((a,b) => b.length - a.length).join('|');
const tag = new RegExp(`【(${alternatives})】[ \\t]*[：:]?|(${alternatives})[ \\t]*[：:]`, 'g');
const dates = new Set<Field>(['published_at', 'application_opens_at', 'deadline']);

function calendarDate(value: string) {
  const match = /^(\d{4})[年./-](\d{1,2})[月./-](\d{1,2})日?(?!\d)/.exec(value);
  if (!match || /\d{4}[年./-]|[至到~～]|延期|延长/.test(value.slice(match[0].length))) return;
  const [,y,m,d] = match;
  const iso = [y,m.padStart(2,'0'),d.padStart(2,'0')].join('-');
  const date = new Date(iso);
  if (Number.isFinite(date.getTime()) && date.toISOString().startsWith(iso)) return iso;
}

export function parseFields(text: string) {
  const fields: Fields = {};
  const snippets: Partial<Record<Field, string>> = {};
  const issues = new Set<string>();
  const ambiguous = new Set<Field>();
  function add(key: Field, raw: string, snippet: string) {
    if (!raw || ambiguous.has(key)) return;
    const value = dates.has(key) ? calendarDate(raw) : raw;
    const multiple = key === 'title' && /、|多个岗位|[/／].*[/／]/.test(raw);
    if (!value || value.length > 100 || multiple || /@|1\d{10}|https?:/.test(raw)
        || (fields[key] && fields[key] !== value)) {
      ambiguous.add(key);
      delete fields[key];
      delete snippets[key];
      issues.add(`${names[key]}需要复核`);
      return;
    }
    fields[key] = value;
    snippets[key] = snippet;
  }
  for (const line of text.split(/\r?\n/)) {
    const matches = [...line.matchAll(tag)];
    for (const [i, match] of matches.entries()) {
      const start = match.index!;
      const raw = line.slice(start + match[0].length, matches[i+1]?.index)
        .split(/[|｜；;。】]|[,，](?!\d{3})|【|https?:\/\/|联系人|电话|邮箱|微信号|链接|详情|职责|人数|报名方式|\s+[\u4e00-\u9fa5]{2,6}[：:]/)[0].trim();
      add(byLabel.get(match[1] || match[2])!, raw, match[0] + raw);
    }
    // 无标签的短句只识别明确的“单位招聘岗位”和完整的截止日期。
    if (!matches.length || matches[0].index! > 0) {
      const simple = /^(?:【[^】]{1,12}】\s*)?([\u4e00-\u9fffA-Za-z0-9·]{2,45}?(?:大学|学院|研究院|研究所|实验室|中心|公司|出版社|博物馆))\s*(?:公开招聘|招聘|诚聘|招收)\s*([^，,。；;：:\s|｜]{2,35})/.exec(line.slice(0, matches[0]?.index).trim());
      if (simple && !/公告|启事|简章|通知|岗位如下/.test(simple[2])) {
        add('organization', simple[1], simple[1]);
        add('title', simple[2].replace(/\d+[名人]$/, ''), simple[2]);
      }
    }
    for (const end of line.matchAll(/(?:报名|投递|申请)?截止(?:日期|时间)?(?:为|至)?\s*(\d{4}[年./-]\d{1,2}[月./-]\d{1,2}日?)(?!\d)/g)) {
      add('deadline', end[1], end[0]);
    }
  }
  if (ambiguous.has('title') || ambiguous.has('organization')) {
    issues.add('可能涉及多个岗位，请按岗位拆分后核对条件');
    for (const key of keys) {
      if (key === 'organization' || key === 'published_at') continue;
      delete fields[key];
      delete snippets[key];
    }
  }
  if (fields.application_opens_at && fields.deadline && fields.application_opens_at > fields.deadline) {
    issues.add('报名开始日期晚于截止日期');
    delete fields.application_opens_at;
    delete fields.deadline;
    delete snippets.application_opens_at;
    delete snippets.deadline;
  }
  return { fields, snippets, issues: [...issues] };
}

const urlPattern = /https?:\/\/[^\s<>"'，。；、！？【】（）《》「」]+/gi;

export function parseShares(input: string) {
  const messages = new Set(input.replace(/\r\n?/g, '\n').split(/^[ \t]*---+[ \t]*$/m).map(s => s.trim()).filter(Boolean));
  const result = [];
  for (const message of messages) {
    const urls = new Set<string>();
    const body = message.replace(urlPattern, ' ');
    const parsed = parseFields(body);
    const headline = body.split('\n').map(line => line.trim()).find(line =>
      /招聘公告|招聘启事|招聘简章|招收公告|招募公告|拟聘用公示/.test(line)
      && line.length <= 120 && !/联系人|微信|电话|邮箱|@|1\d{10}/.test(line));
    for (const fragment of message.match(urlPattern) ?? []) {
      try {
        const url = new URL(fragment.replace(/[.,;!?)\]]+$/, '').replaceAll('&amp;', '&'));
        if (url.username || url.password) throw new Error();
        urls.add(url.href);
      } catch {
        parsed.issues.push('已忽略格式异常或含凭据的链接');
      }
    }
    if (!headline && !urls.size && !Object.keys(parsed.fields).length && !/招聘|招收|诚聘|岗位|职位|内推/.test(message)) continue;
    if (!urls.size) parsed.issues.push('请补充公告链接');
    if (!urls.size && !Object.keys(parsed.fields).length) parsed.issues.push('未能识别字段，请按“单位：… 岗位：…”补充');
    if (urls.size > 1) parsed.issues.push('有多个链接，请确认各自对应的岗位');
    if (/拟聘用|拟录用|停止招聘|已截止|已过期|已下架/.test(message)) parsed.issues.push('可能已停止招聘或仅为公示');
    result.push({ message: { ...parsed, headline }, urls: [...urls] });
  }
  return result;
}

export function parsePage(html: string) {
  const clean = html.replace(/<!--[\s\S]*?-->|<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const heading = clean.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || clean.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '';
  const source_title = normalizeHtml(heading);
  const text = clean.replace(/<\/?(?:p|div|li|br|h[1-6]|tr|section)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&');
  const parsed = parseFields(text);
  const original = normalizeHtml(html);
  const source_evidence = [...new Set([source_title, ...Object.values(parsed.snippets)]
    .filter(part => part && original.includes(normalizeHtml(part))))];
  if (!source_title || !Object.keys(parsed.fields).length) parsed.issues.push('网页缺少可解析的标题或字段，请查看原文');
  if (/拟聘用|拟录用|停止招聘|已截止|已过期|已下架/.test(source_title)) parsed.issues.push('可能已停止招聘或仅为公示');
  return { source_title, source_evidence, ...parsed };
}
