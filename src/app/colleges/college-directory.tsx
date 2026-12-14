import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { read, utils } from 'xlsx';

import Link from 'next/link';
import SchoolResults from './school-results';

const fileName = '江浙沪高校招聘清单.csv';
const labels = { all: '全部院校', vocational: '大专（高职）', undergraduate: '普通本科' } as const;

export default function CollegeDirectory({ category }: { category: keyof typeof labels }) {
  const csv = readFileSync(join(process.cwd(), 'public', 'data', fileName), 'utf8');
  const book = read(csv.replace(/^\uFEFF/, ''), { type: 'string', raw: true });
  const schools = utils.sheet_to_json<Record<string, string>>(book.Sheets[book.SheetNames[0]]);
  const groups = {
    all: schools,
    vocational: schools.filter(s => s.院校类别 === '高职专科'),
    undergraduate: schools.filter(s => s.院校类别.startsWith('本科')),
  };
  const selected = groups[category];
  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold">江浙沪高校招聘</h1>
        <p>截至 {schools[0].核对日期}，共整理 {schools.length} 所招聘院校。每校列出哲学相关方向、应聘条件和公告期限。人数为公告计划数，分批招聘的剩余名额以学校回复为准。</p>
        <div className="flex flex-wrap gap-5 text-brand underline">
          <a href={'/data/' + fileName} download>下载完整清单（CSV）</a>
        </div>
      </header>
      <nav aria-label="按院校类别查找" className="flex flex-wrap gap-2">
        {(Object.keys(labels) as (keyof typeof labels)[]).map(key => (
          <Link key={key} href={key === 'all' ? '/colleges/' : `/colleges/${key}/`}
            aria-current={key === category ? 'page' : undefined}
            className={`rounded-lg border px-4 py-2 font-medium ${key === category ? 'border-brand bg-brand text-white' : 'border-border bg-surface hover:border-brand'}`}>
            {labels[key]} · {groups[key].length}
          </Link>
        ))}
      </nav>
      <SchoolResults key={category} schools={selected} category={category} />
      <aside className="space-y-2 border-t border-border pt-4 text-sm text-text-secondary">
        <h2 className="font-semibold">院校分类口径</h2>
        <p>本科采用2020年江苏文科投档记录作为一本、二本的历史参考。同校跨批次时并列标注。浙江科技大学按当时校名“浙江科技学院”查询。地点列学校所在城市或学院联系地址，具体授课校区以录用安排为准。</p>
        <p>专科按2025—2029年国家第二期“双高计划”名单核对，并注明入选类别。</p>
        <div className="flex flex-wrap gap-4 text-brand underline">
          <a href="https://gaokao.eol.cn/jiang_su/dongtai/202008/t20200817_1751755.shtml">江苏本科一批投档表</a>
          <a href="https://gaokao.eol.cn/jiang_su/dongtai/202008/t20200821_1762349.shtml">江苏本科二批投档表</a>
          <a href="https://www.cnur.com/detail/3697.html">第二期双高院校名单</a>
        </div>
      </aside>
    </article>
  );
}
