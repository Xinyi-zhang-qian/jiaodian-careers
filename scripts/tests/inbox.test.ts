import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInbox } from '../inbox/server';

async function main() {
  const root = mkdtempSync(join(tmpdir(), 'jiaodian-inbox-'));
  const server = createInbox('test-only', root);
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const url = 'http://127.0.0.1:' + address.port;
    const post = (body: string, key = 'test-only') => fetch(url + '/submit', {
      method: 'POST', headers: {authorization: 'Bearer ' + key}, body,
    });
    const text = '单位：示例大学 岗位：科研助理\nhttps://example.org/a';
    const page = await fetch(url);
    assert.doesNotMatch(await page.text(), /test-only/);
    assert.equal((await post(text, 'old')).status, 403);
    assert.equal((await post('闲聊')).status, 422);
    assert.equal((await post('a'.repeat(35000))).status, 413);
    assert.equal((await post('岗位：编辑\n --- \n'.repeat(6))).status, 400);
    assert.equal((await post('https://example.org/a '.repeat(4))).status, 400);
    assert.equal(readdirSync(root).length, 0);
    const result = await post(text);
    assert.equal(result.status, 201);
    assert.match(await result.text(), /科研助理[\s\S]*不在允许抓取的范围内/);
    assert.equal((await post(text)).status, 200);
    const folders = readdirSync(root);
    assert.equal(folders.length, 1);
    const data = JSON.parse(readFileSync(join(root, folders[0], 'drafts.json'), 'utf8'));
    assert.equal(data[0].message.fields.organization, '示例大学');
    assert.equal((await fetch(url + '/' + folders[0] + '/drafts.json')).status, 404);
    console.log('收件箱投稿、无效口令、长度限制、重复提交与文件隔离测试通过。');
  } finally {
    server.close();
    rmSync(root, {recursive:true, force:true});
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
