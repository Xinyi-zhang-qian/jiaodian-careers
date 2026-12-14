'use client';

import { useState } from 'react';

const doubleHigh = '国家第二期双高（2025—2029）';

export default function SchoolResults({ schools, category }: { schools: Record<string, string>[]; category: string }) {
  const [region, setRegion] = useState('');
  const [keyword, setKeyword] = useState('');
  const [detail, setDetail] = useState('');
  const search = keyword.trim().toLowerCase();
  const regions = [...new Set(schools.map(s => s.地区))];
  const filtered = schools.filter(s => {
    if (region && s.地区 !== region) return false;
    if (detail === '双高' && !s[doubleHigh].startsWith('入选')) return false;
    if (detail.startsWith('本') && !s.院校类别.includes(detail)) return false;
    return [s.招聘单位, s.地区, s.地点, s.岗位, s.哲学方向, s.主要条件].some(value => value.toLowerCase().includes(search));
  });
  const visibleRegions = regions.filter(area => filtered.some(s => s.地区 === area));
  const fieldClass = 'mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-2 text-base';
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <label className="grow text-sm">搜索院校或岗位
          <input type="search" value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="校名、城市、哲学方向或应聘条件" className={fieldClass} />
        </label>
        <label className="text-sm">地区
          <select value={region} onChange={e => setRegion(e.target.value)} className={fieldClass}>
            <option value="">全部地区</option>
            {regions.map(area => <option key={area}>{area}</option>)}
          </select>
        </label>
        {category !== 'all' && <label className="text-sm">{category === 'vocational' ? '国家双高' : '历史投档批次'}
          <select value={detail} onChange={e => setDetail(e.target.value)} className={fieldClass}>
            <option value="">全部</option>
            {category === 'vocational' ? <option value="双高">入选第二期双高</option> : <>
              <option value="本一">一本</option>
              <option value="本二">二本</option>
            </>}
          </select>
        </label>}
      </div>
      <p role="status" className="text-sm text-text-secondary">
        {filtered.length ? `找到 ${filtered.length} 所院校` : '没有符合条件的院校。'}
        {(keyword || region || detail) && <button type="button" className="ml-3 text-brand underline" onClick={() => { setKeyword(''); setRegion(''); setDetail(''); }}>清除筛选</button>}
      </p>
      {visibleRegions.map(region => (
        <section key={region} id={region} className="space-y-4">
          <h2 className="border-b border-border pb-2 text-2xl font-semibold">{region}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.filter(s => s.地区 === region).map(s => (
              <article key={s.招聘单位} className="space-y-2 rounded-xl border border-border bg-surface p-5">
                <h3 className="text-lg font-semibold">{s.招聘单位}</h3>
                <p className="text-sm text-text-secondary">{s.地区} · {s.地点} · {s.院校类别}</p>
                {s[doubleHigh] !== '不适用' && <p className="text-sm">国家第二期双高 · {s[doubleHigh]}</p>}
                <p className="font-medium">{s.岗位}</p>
                <dl className="grid grid-cols-[4.5rem_1fr] gap-1 text-sm leading-6">
                  <dt>哲学方向</dt><dd>{s.哲学方向}</dd>
                  <dt>应聘条件</dt><dd>{s.主要条件}</dd>
                  <dt>报名期限</dt><dd>{s.报名期限或进展}</dd>
                </dl>
                <div className="flex flex-wrap gap-4 text-sm text-brand underline">
                  <a href={s.招聘公告} title={s.来源标题}>{s.招聘公告.includes('gaoxiaojob.com') ? '招聘平台岗位页' : '招聘公告'}</a>
                  {s.补充来源 && <a href={s.补充来源}>补充来源</a>}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
