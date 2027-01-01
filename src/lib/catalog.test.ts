import { describe, it, expect } from 'vitest';
import { normalize, mergeFilm, regions } from './catalog';
import { applySearchFilters, DEFAULT_SEARCH_FILTERS } from './search-filters';
describe('Plus catalog', () => {
  it('cleans malformed dates and region labels', () => {
    expect(regions('大陆 / 美国\\德国 / 普通话 / 韩国')).toEqual(['中国大陆', '美国', '德国', '韩国']);
    expect(normalize({ vod_name: 'A', vod_year: '2026–' })?.year).toBe('2026');
    expect(normalize({ vod_name: 'B', vod_year: '202226', vod_douban_score: 11 })).toMatchObject({
      year: '',
      score: 0,
    });
  });
  it('keeps remakes separate and picks the latest update', () => {
    const films = new Map();
    for (const [year, time, area] of [
      ['2020', '2024', '中国香港'],
      ['2020', '2025', '美国'],
      ['2026', '2026', '韩国'],
    ]) {
      const film = normalize({ vod_name: 'A', vod_year: year, vod_time: time, vod_area: area });
      if (film) mergeFilm(films, film);
    }
    expect(films.size).toBe(2);
    expect([...films.values()][0]).toMatchObject({ time: '2025', area: '中国香港 / 美国' });
  });
  it('combines regions with source selection', () => {
    const groups = [
      {
        key: 'k',
        name: 'A',
        items: [
          { sourceKey: 'a', area: '日本' },
          { sourceKey: 'b', area: '法国' },
        ],
      },
    ];
    const filters = { ...DEFAULT_SEARCH_FILTERS, regions: ['日本', '英国'] };
    expect(applySearchFilters(groups, filters)).toHaveLength(1);
    expect(applySearchFilters(groups, { ...filters, source: 'b' })).toHaveLength(0);
  });
  it('skips empty and adult entries', () => {
    expect(normalize({})).toBeNull();
    expect(normalize({ vod_name: 'A', type_name: '成人' })).toBeNull();
  });
});
