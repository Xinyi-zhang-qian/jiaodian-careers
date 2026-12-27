import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { organizeShares, saveShares } from './lib/organize-shares';

async function main() {
  const { values, positionals } = parseArgs({ options: {
    fetch: { type: 'boolean' }, open: { type: 'boolean' }, help: { type: 'boolean' },
  }, allowPositionals: true });
  const usage = '用法：npm run parse:jobs -- [文件路径] [--fetch] [--open]。省略文件时从标准输入读取，消息之间用单独一行 --- 分隔。';
  if (values.help) return console.log(usage);
  if (positionals.length > 1 || (!positionals.length && process.stdin.isTTY)) throw new Error(usage);
  const input = readFileSync(positionals[0] ?? 0, 'utf8');
  const { drafts, summary } = await organizeShares(input, values.fetch);
  const dir = saveShares({ drafts, summary });
  console.log(summary);
  console.log(`\n共整理 ${drafts.length} 条线索，已保存至 ${dir}/`);
  if (values.open && process.platform === 'darwin') execFileSync('/usr/bin/open', ['-t', dir + '/线索.txt']);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
