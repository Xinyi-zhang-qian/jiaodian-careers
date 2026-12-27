import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { NoJobInput, organizeShares, saveShares } from '../lib/organize-shares';

const form = readFileSync(new URL('./form.html', import.meta.url), 'utf8');
const maxBytes = 32 * 1024;

export function createInbox(key: string, root?: string) {
  let busy = false;
  const recent = new Map<string, number>();
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    function reply(status: number, message: string, type = 'text/plain') {
      res.writeHead(status, {'Content-Type': type + '; charset=utf-8'});
      res.end(message);
    }
    if (req.method === 'GET' && req.url === '/') return reply(200, form, 'text/html');
    if (req.method !== 'POST' || req.url !== '/submit') return reply(404, '页面不存在');
    if (req.headers.authorization !== 'Bearer ' + key) return reply(403, '投稿链接无效或已过期，请重新扫码。');
    if (busy) return reply(429, '正在处理上一条，请稍后再次发送。');
    if (Number(req.headers['content-length']) > maxBytes) return reply(413, '内容过长，请分开发送。');
    const chunks: Buffer[] = [];
    let size = 0;
    try {
      for await (const chunk of req) {
        size += chunk.length;
        if (size > maxBytes) return reply(413, '内容过长，请分开发送。');
        chunks.push(chunk);
      }
    } catch { return reply(400, '消息未接收完整，请重试。'); }
    const input = Buffer.concat(chunks).toString('utf8').trim();
    if (!input || input.length > 8000) return reply(400, '请输入 1 至 8000 个字符。');
    if ((input.match(/https?:\/\//gi) ?? []).length > 3 || input.split(/^[ \t]*---+[ \t]*$/m).length > 5) {
      return reply(400, '每次最多发送 5 条消息、3 个链接。');
    }
    if (busy) return reply(429, '正在处理上一条，请稍后再次发送。');
    const hash = createHash('sha256').update(input).digest('hex');
    for (const [id, time] of recent) {
      if (Date.now() - time >= 300_000) recent.delete(id);
    }
    if (recent.has(hash)) return reply(200, '最近五分钟已经收到这条消息，沿用上次的草稿。');
    busy = true;
    try {
      const result = await organizeShares(input, true);
      const dir = saveShares(result, root);
      recent.set(hash, Date.now());
      console.log(`已保存 ${result.drafts.length} 条待核验线索至 ${dir}/`);
      reply(201, result.summary);
    } catch (error) {
      if (error instanceof NoJobInput) reply(422, error.message);
      else reply(500, '保存失败，请检查电脑端的文件夹权限和可用空间。');
    } finally { busy = false; }
  });
}
