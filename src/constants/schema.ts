export const PERSON_ID = 'https://joshwang.dev/#person';

export const PERSON_SAME_AS = [
  'https://github.com/iskWang',
  'https://www.linkedin.com/in/iskwang',
  'https://www.threads.com/@joshwang.tw',
] as const;

export const PERSON_AUTHOR = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Josh Wang',
  url: 'https://joshwang.dev',
} as const;

export function normalizeSkills(skillsData: Record<string, string[]>): string[] {
  const result: string[] = [];
  let buffer = '';
  let openParens = 0;

  for (const items of Object.values(skillsData)) {
    for (const raw of items) {
      const token = raw.trim();
      if (!token) continue;
      buffer = buffer ? `${buffer}, ${token}` : token;
      openParens += (token.match(/\(/g)?.length ?? 0) - (token.match(/\)/g)?.length ?? 0);
      if (openParens <= 0) {
        result.push(buffer);
        buffer = '';
        openParens = 0;
      }
    }
    if (buffer) {
      result.push(buffer);
      buffer = '';
      openParens = 0;
    }
  }

  return [...new Set(result)];
}

export function buildProfilePageJsonLd({
  inLanguage,
  url,
  description,
  skillsData,
  dateModified = new Date().toISOString().slice(0, 10),
}: {
  inLanguage: 'zh-TW' | 'en';
  url: string;
  description: string;
  skillsData: Record<string, string[]>;
  dateModified?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url,
    inLanguage,
    dateModified,
    mainEntity: {
      '@type': 'Person',
      '@id': PERSON_ID,
      name: 'Josh Wang',
      url: 'https://joshwang.dev',
      jobTitle: 'Senior Software Engineer',
      description,
      homeLocation: {
        '@type': 'Place',
        name: 'Taipei, Taiwan',
      },
      knowsAbout: normalizeSkills(skillsData),
      sameAs: [...PERSON_SAME_AS],
    },
  };
}
