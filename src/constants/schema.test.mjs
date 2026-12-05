import { test, expect } from 'bun:test';
import { buildProfilePageJsonLd, normalizeSkills, PERSON_AUTHOR, PERSON_ID, PERSON_SAME_AS } from './schema.ts';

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
    dateModified: '2026-12-05',
  });
  expect(doc['@type']).toBe('ProfilePage');
  expect(doc.url).toBe('https://joshwang.dev/zh-tw');
  expect(doc.inLanguage).toBe('zh-TW');
  expect(doc.dateModified).toBe('2026-12-05');
  expect(doc.mainEntity['@id']).toBe(PERSON_ID);
  expect(doc.mainEntity.url).toBe('https://joshwang.dev');
  expect(doc.mainEntity.homeLocation).toEqual({ '@type': 'Place', name: 'Taipei, Taiwan' });
  expect(doc.mainEntity.knowsAbout).toEqual(['TypeScript', 'Cloudflare (Workers, Access)']);
  expect(doc.mainEntity.sameAs).toEqual([...PERSON_SAME_AS]);
  expect(PERSON_AUTHOR['@id']).toBe(PERSON_ID);
});
