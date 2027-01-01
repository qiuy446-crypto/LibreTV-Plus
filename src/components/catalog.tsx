'use client';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { regions, type Film } from '@/lib/catalog';
import { DoubanCard } from './video-card';
import { RecommendSection } from './douban-section';
import type { Dropdown } from './dropdown';
import { useAppStore } from '@/lib/store';
import './catalog.css';

type PickFilm = { onPick: (title: string) => void };
type Albums = Record<string, { title: string; rating?: string; cover?: string; year?: string }[]>;
async function read<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error('加载失败');
  return response.json();
}
export function FlatRow({
  placeholder,
  options,
  value,
  onChange,
  ariaLabel,
  selected,
}: ComponentProps<typeof Dropdown> & { selected?: string[] }) {
  return (
    <div className="plus-row" role="group" aria-label={ariaLabel}>
      <span className="text-muted">{placeholder}</span>
      <div>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            title={o.hint}
            aria-pressed={selected?.includes(o.value) ?? value === o.value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
export function AreaRow({
  areas,
  value,
  onChange,
}: {
  areas: string[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const opts = Array.from(new Set([...areas, ...value])).sort((a, b) => a.localeCompare(b, 'zh'));
  return (
    <FlatRow
      ariaLabel="国家地区，可多选"
      placeholder="国家/地区"
      value=""
      selected={value.length ? value : ['']}
      options={['', ...opts].map((v) => ({ label: v || '全部', value: v }))}
      onChange={(v) => onChange(!v ? [] : value.includes(v) ? value.filter((x) => x !== v) : [...value, v])}
    />
  );
}
const category = (x: Film) =>
  /动漫|动画/.test(x.kind)
    ? '动漫'
    : /综艺/.test(x.kind)
      ? '综艺'
      : /纪录/.test(x.kind)
        ? '纪录片'
        : /短剧/.test(x.kind)
          ? '短剧'
          : /剧$|连续剧/.test(x.kind)
            ? '电视剧'
            : /片$|电影/.test(x.kind)
              ? '电影'
              : '其他';
const split = (s: string) => s.split(/[、,，/\s|]+/).filter(Boolean);
const fields: [string, string, (item: Film) => string[]][] = [
  ['cat', '分类', (x) => [category(x)]],
  ['kind', '类型', (x) => split(x.genre || x.kind)],
  ['year', '年份', (x) => [x.year]],
  ['lang', '语言', (x) => split(x.lang)],
];
const types =
  '音乐 韩剧 运动 科幻片 科幻 真人秀 犯罪 爱情片 爱情 灾难 港台综艺 泰国剧 泰剧 歌舞 欧美综艺 欧美剧 晚会 日韩综艺 日本动漫 惊悚 悬疑 家庭 奇幻片 奇幻 大陆综艺 大陆剧 国产动漫 国产剧 喜剧片 喜剧 同性 台湾剧 古装 动画 动作片 动作 剧情片 剧情 冒险 内地剧'.split(
    ' ',
  );
function More({ show }: { show: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!ref.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) show();
      },
      { rootMargin: '360px' },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [show]);
  return (
    <button ref={ref} className="btn-ghost" onClick={show}>
      加载更多
    </button>
  );
}
function Library({ rows, onPick }: { rows: Film[] } & PickFilm) {
  const [f, set] = useState<Record<string, string>>({});
  const [area, setArea] = useState<string[]>([]);
  const [limit, show] = useState(72);
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem('ltv.flat.v1') || '{}');
      if (Array.isArray(data.selected)) setArea(data.selected.filter((v: unknown) => typeof v === 'string'));
      set(
        Object.fromEntries(
          Object.entries(data).filter((x): x is [string, string] => typeof x[1] === 'string'),
        ),
      );
    } catch {}
  }, []);
  function save(next: typeof f, selected = area) {
    set(next);
    setArea(selected);
    show(72);
    try {
      localStorage.setItem('ltv.flat.v1', JSON.stringify({ ...next, selected }));
    } catch {}
  }
  const result = rows
    .filter(
      (x) =>
        (!area.length || regions(x.area).some((v) => area.includes(v))) &&
        fields.every(([key, , get]) => !f[key] || get(x).includes(f[key])),
    )
    .sort(
      (x, y) =>
        (f.sort === '评分' ? y.score - x.score : 0) ||
        y.time.localeCompare(x.time) ||
        x.id.localeCompare(y.id),
    );
  return (
    <section>
      <div className="flex justify-between">
        <strong>分类找片</strong>
        <button className="text-accent text-sm" onClick={() => save({}, [])}>
          重置筛选
        </button>
      </div>
      {fields.map(([key, label, get]) => (
        <div key={key}>
          <FlatRow
            placeholder={label}
            ariaLabel={label}
            value={f[key] || ''}
            onChange={(v) => save({ ...f, [key]: v })}
            options={[
              '',
              ...new Set(
                [...(key === 'kind' ? types : rows.flatMap(get).sort().reverse()), f[key]].filter(Boolean),
              ),
            ].map((v) => ({ value: v, label: v || '全部' }))}
          />
          {key === 'cat' && (
            <AreaRow areas={rows.flatMap((x) => regions(x.area))} value={area} onChange={(v) => save(f, v)} />
          )}
        </div>
      ))}
      <FlatRow
        placeholder="排序"
        ariaLabel="排序"
        value={f.sort || ''}
        options={[
          { value: '', label: '最新' },
          { value: '评分', label: '评分' },
        ]}
        onChange={(sort) => save({ ...f, sort })}
      />
      <p className="text-xs text-muted my-4">
        匹配 {result.length} / {rows.length} 部 · 豆瓣评分由点播源提供，仅供参考
      </p>
      <div className="plus-grid">
        {result.slice(0, limit).map((x) => (
          <div key={x.id}>
            <DoubanCard
              item={{ ...x, rating: x.score ? x.score.toFixed(1) : undefined }}
              onClick={() => onPick(x.title)}
            />
            <small>{[x.year, ...regions(x.area)].filter(Boolean).join(' · ')}</small>
          </div>
        ))}
      </div>
      {result.length > limit && <More show={() => show(limit + 72)} />}
    </section>
  );
}
export function PlusHome({ onPick }: PickFilm) {
  const enabled = useAppStore((s) => s.envSources.some((x) => !x.isAdult));
  const [album, choose] = useState('');
  const [limit, show] = useState(40);
  const lists = useQuery({
    queryKey: ['plus-albums'],
    queryFn: ({ signal }) => read<Albums>('/api/catalog/albums', signal),
    staleTime: Infinity,
    retry: false,
  });
  const query = useQuery({
    queryKey: ['plus-catalog'],
    enabled: enabled && !album,
    queryFn: ({ signal }) => read<{ items: Film[]; loading: boolean }>('/api/catalog', signal),
    refetchInterval: (q) => (q.state.data?.loading ? 3500 : false),
    staleTime: 600000,
  });
  const albums = lists.data || {};
  const items = albums[album] || [];
  return (
    <>
      {Object.keys(albums).length > 0 && (
        <div className="mb-4">
          <FlatRow
            placeholder="豆瓣专辑"
            ariaLabel="豆瓣专辑"
            options={['', ...Object.keys(albums)].map((v) => ({ value: v, label: v || '全部影片' }))}
            value={album}
            onChange={(v) => {
              choose(v);
              show(40);
            }}
          />
        </div>
      )}
      {album ? (
        <>
          <div className="plus-grid">
            {items.slice(0, limit).map((x, i) => (
              <div key={i}>
                <strong>#{i + 1}</strong>
                {x.cover ? (
                  <DoubanCard item={{ ...x, cover: x.cover }} onClick={() => onPick(x.title)} />
                ) : (
                  <button className="btn-ghost" disabled={x.title === '空缺'} onClick={() => onPick(x.title)}>
                    {x.title} {x.rating && '豆瓣 ' + x.rating + ' 分'}
                  </button>
                )}
              </div>
            ))}
          </div>
          {limit < items.length && <More show={() => show(limit + 40)} />}
        </>
      ) : enabled && query.data?.items.length ? (
        <Library rows={query.data.items} onPick={onPick} />
      ) : enabled && (query.isLoading || query.data?.loading) ? (
        <p>正在加载片单…</p>
      ) : (
        <RecommendSection onPick={onPick} />
      )}
    </>
  );
}
