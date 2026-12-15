import { test, expect } from 'bun:test';
import { buildProfilePageJsonLd, normalizeSkills, PERSON_AUTHOR, PERSON_ID, PERSON_SAME_AS, toTaipeiIsoDateTime } from './schema.ts';

test('normalizeSkills rejoins parenthetical skill fragments and deduplicates', () => {
  const skills = normalizeSkills({
    frontend: ['TypeScript', 'React'],
    devops: ['Cloudflare (Workers', 'Access)', 'Docker', 'React'],
  });
  expect(skills).toEqual(['TypeScript', 'React', 'Cloudflare (Workers, Access)', 'Docker']);
});

test('buildProfilePageJsonLd produces unified Person entity with sameAs and knowsAbout', () => {
  const doc = buildProfilePageJsonLd({
    inLanguage: 'zh-TW',
    url: 'https://joshwang.dev/zh-tw',
    description: 'Software developer profile',
    skillsData: { frontend: ['TypeScript'], devops: ['Cloudflare (Workers', 'Access)'] },
    dateModified: '2026-12-05T08:30:00+08:00',
  });
  expect(doc['@type']).toBe('ProfilePage');
  expect(doc.url).toBe('https://joshwang.dev/zh-tw');
  expect(doc.inLanguage).toBe('zh-TW');
  expect(doc.dateModified).toBe('2026-12-05T08:30:00+08:00');
  expect(doc.mainEntity['@id']).toBe(PERSON_ID);
  expect(doc.mainEntity.url).toBe('https://joshwang.dev');
  expect(doc.mainEntity.homeLocation).toEqual({ '@type': 'Place', name: 'Taipei, Taiwan' });
  expect(doc.mainEntity.knowsAbout).toEqual(['TypeScript', 'Cloudflare (Workers, Access)']);
  expect(doc.mainEntity.sameAs).toEqual([...PERSON_SAME_AS]);
  expect(PERSON_AUTHOR['@id']).toBe(PERSON_ID);
});

test('buildProfilePageJsonLd omits dateModified when unknown and validates explicit ISO 8601 datetime', () => {
  const omitted = buildProfilePageJsonLd({
    inLanguage: 'zh-TW',
    url: 'https://joshwang.dev/zh-tw',
    description: 'Software developer profile',
    skillsData: { frontend: ['TypeScript'] },
  });
  expect('dateModified' in omitted).toBe(false);

  const withMillisAndSpace = buildProfilePageJsonLd({
    inLanguage: 'en',
    url: 'https://joshwang.dev/en',
    description: 'Software developer profile',
    skillsData: { frontend: ['TypeScript'] },
    dateModified: ' 2026-12-05T08:30:00.123Z ',
  });
  expect(withMillisAndSpace.dateModified).toBe('2026-12-05T08:30:00.123Z');

  for (const invalid of [
    '',
    'bad',
    '2026-12-05',
    '2026-12-05T08:30:00',
    '2026-02-30T00:00:00Z',
    '2026-12-05T25:00:00Z',
    '2026-12-05T08:30:00+24:00',
  ]) {
    expect(() =>
      buildProfilePageJsonLd({
        inLanguage: 'en',
        url: 'https://joshwang.dev/en',
        description: 'Software developer profile',
        skillsData: { frontend: ['TypeScript'] },
        dateModified: invalid,
      }),
    ).toThrow();
  }
});

test('toTaipeiIsoDateTime expands date-only values to +08:00 midnight and validates inputs', () => {
  expect(toTaipeiIsoDateTime('2026-11-03')).toBe('2026-11-03T00:00:00+08:00');
  expect(toTaipeiIsoDateTime(' 2024-02-29 ')).toBe('2024-02-29T00:00:00+08:00');
  expect(toTaipeiIsoDateTime('0099-01-01')).toBe('0099-01-01T00:00:00+08:00');
  expect(toTaipeiIsoDateTime('0099-01-01T00:00:00Z')).toBe('0099-01-01T00:00:00Z');
  expect(toTaipeiIsoDateTime('2026-11-03T10:15:00+08:00')).toBe('2026-11-03T10:15:00+08:00');
  expect(toTaipeiIsoDateTime('2026-11-03T02:15:00Z')).toBe('2026-11-03T02:15:00Z');

  for (const invalid of ['', 'bad', '0099-02-29', '2026-02-30', '2023-02-29', '2026-11-03T00:00:00', '2026-11-03T25:00:00+08:00']) {
    expect(() => toTaipeiIsoDateTime(invalid)).toThrow();
  }
});
