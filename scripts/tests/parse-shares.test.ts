import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { parseFields, parsePage, parseShares } from '../lib/parse-shares';

const sample = '【单位】示例研究所 【岗位】编辑 工作地点：杭州，学历要求：硕士，专业：英语、法语，薪资：12,000元\r\n'
  + '发布时间：2026/12/3 10:00 报名开始：2026年12月10日 截止日期：2027.1.5\r\n'
  + '联系人：李老师 电话：13800000000 https://example.org/a?c=1&b=2。';
const [share] = parseShares(sample);
assert.deepEqual(share.message.fields, {
  organization: '示例研究所', title: '编辑', location: '杭州', education: '硕士',
  original_major_requirements: '英语、法语', salary: '12,000元',
  published_at: '2026-12-03', application_opens_at: '2026-12-10', deadline: '2027-01-05',
});
assert.deepEqual(share.urls, ['https://example.org/a?c=1&b=2']);
assert.doesNotMatch(JSON.stringify(share), /李老师|13800000000|verification_level|source_evidence/);
assert.equal(parseShares('示例大学2027年公开招聘公告')[0].message.headline, '示例大学2027年公开招聘公告');
assert.equal(parseFields('报名截止至2027年2月1日，申请截止至2027年3月1日').fields.deadline, undefined);
const short = '【招聘】示例大学公开招聘科研助理2名，学历：硕士，报名截止至2027年3月5日。';
assert.deepEqual(parseFields(short).fields, {
  title: '科研助理', organization: '示例大学', education: '硕士', deadline: '2027-03-05',
});
assert.equal(parseShares([sample, sample, short, '谢谢分享'].join('\r\n---\r\n')).length, 2);
assert.equal(parseShares('https://example.org/a https://example.org/a https://example.org/b')[0].urls.length, 2);
assert.deepEqual(parseShares('招聘 https://user:pass@example.org/')[0].urls, []);
assert.equal(parseFields('报名截止：2026年2月29日').fields.deadline, undefined);
assert.equal(parseFields('截止：2月29日').fields.deadline, undefined);
assert.equal(parseFields('截止：2028年2月29日').fields.deadline, '2028-02-29');
assert.equal(parseFields('截止：2027年3月5日\n截止时间：2027-04-15').fields.deadline, undefined);
assert.deepEqual(parseFields('报名开始：2027/03/01 截止：2027/01/01').fields, {});
assert.deepEqual(parseFields('岗位：编辑 学历：硕士\n岗位：研究员 薪资：面议').fields, {});
assert.deepEqual(parseFields('招聘职位：讲师/教授/副教授 学历：博士研究生').fields, {});
assert.match(parseShares('示例大学拟聘用公示 https://example.org')[0].message.issues.join(), /公示/);
const page = parsePage('<title>招聘网</title><h1>示例单位招聘公告</h1><p>岗位：编辑</p>'
  + '<script>岗位：错误职位</script><div><span>截止日期：</span>2027年2月10日</div>');
assert.equal(page.source_title, '示例单位招聘公告');
assert.deepEqual(page.fields, {title:'编辑', deadline:'2027-02-10'});
assert.deepEqual(page.source_evidence, ['示例单位招聘公告','岗位：编辑','截止日期：2027年2月10日']);

// 模拟剪贴板和打开文件，确保双击入口不会读取测试者的真实剪贴板。
if (process.platform === 'darwin') {
  const launcher = spawnSync('/bin/zsh', ['-fc', `
    pbpaste() { print -r -- '岗位：科研助理'; }
    npm() { [[ "$*" == "run parse:jobs -- --open" ]] && cat; }
    source ./解析招聘信息.command
  `], { encoding: 'utf8' });
  assert.equal(launcher.status, 0, launcher.stderr);
  assert.equal(launcher.stdout.trim(), '岗位：科研助理');
}

// 在临时目录验收命令行，确保默认不访问链接，且启用联网时拒绝未知域名。
const cwd = mkdtempSync(resolve(tmpdir(), 'jiaodian-share-'));
try {
  function run(input: string, ...args: string[]) {
    return spawnSync(resolve('node_modules/.bin/tsx'), [resolve('scripts/parse-jobs.ts'), ...args],
      { cwd, input, encoding: 'utf8' });
  }
  assert.equal(run('闲聊').status, 1);
  const local = run(sample);
  assert.equal(local.status, 0, local.stderr);
  assert.match(local.stdout, /未访问网页/);
  const root = resolve(cwd, 'workspace/shares');
  const json = readFileSync(resolve(root, readdirSync(root)[0], 'drafts.json'), 'utf8');
  assert.equal(JSON.parse(json)[0].message.fields.title, '编辑');
  const limited = run('https://jobs.shu.edu.cn.example.org/a https://jobs.shu.edu.cn:3000/', '--fetch');
  assert.equal(limited.status, 0, limited.stderr);
  assert.equal(limited.stdout.match(/不在允许抓取的范围内/g)?.length, 2);
  assert.equal(readdirSync(root).length, 2);
} finally {
  rmSync(cwd, {recursive:true, force:true});
}
console.log('招聘消息解析、网页证据分离、日期冲突、域名限制和本地输出测试通过。');
