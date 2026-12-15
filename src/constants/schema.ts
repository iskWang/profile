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

const ISO_DATETIME_WITH_TZ_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.\d+)?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

function validateIsoDateTime(value: string): string {
  const trimmed = value.trim();
  const match = ISO_DATETIME_WITH_TZ_PATTERN.exec(trimmed);
  if (!match) {
    throw new Error(`Invalid ISO 8601 datetime with timezone: ${JSON.stringify(value)}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date in ISO 8601 datetime: ${JSON.stringify(value)}`);
  }
  return trimmed;
}

export function buildProfilePageJsonLd({
  inLanguage,
  url,
  description,
  skillsData,
  dateModified,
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
    ...(dateModified !== undefined ? { dateModified: validateIsoDateTime(dateModified) } : {}),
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
