import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const terminalLine = z.union([
  z.string(),
  z.object({ comment: z.string() }),
  z.object({ key: z.string(), value: z.string() }),
]);

const terminal = defineCollection({
  loader: glob({ base: './src/content/terminal', pattern: '*.json' }),
  schema: z.object({
    label: z.string(),
    title: z.string(),
    prompt: z.string(),
    idleMessage: z.string(),
    unknownMessage: z.string(),
    chips: z.array(z.string()),
    scenes: z.array(
      z.object({
        id: z.string(),
        commands: z.array(
          z.object({
            command: z.string(),
            lines: z.array(terminalLine),
          }),
        ),
      }),
    ),
    commands: z.record(
      z.string(),
      z.object({
        lines: z.array(terminalLine),
        target: z.string().optional(),
        action: z.string().optional(),
      }),
    ),
    fallback: z.object({
      heading: z.string(),
      paragraphs: z.array(z.string()),
      skillsHeading: z.string(),
      skills: z.array(z.string()),
    }),
  }),
});

const profile = defineCollection({
  loader: glob({ base: './src/content/profile', pattern: '*.json' }),
  schema: z.object({
    name: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    monogram: z.string(),
    eyebrow: z.string(),
    heroValue: z.array(z.string()).length(2),
    heroParagraph: z.string(),
    aboutHeading: z.array(z.string()).length(2),
    aboutParagraphs: z.array(z.string()),
    values: z.array(z.string()),
    email: z.email(),
    github: z.url(),
    linkedin: z.url(),
    city: z.string(),
    resume: z.string(),
    availability: z.string(),
  }),
});

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.json' }),
  schema: z.object({
    order: z.number().int().positive(),
    title: z.string(),
    summary: z.string(),
    tags: z.array(z.string()),
    year: z.string(),
    role: z.string(),
    video: z.string(),
    webm: z.string().optional(),
    poster: z.string(),
    mediaAlt: z.string(),
    repoUrl: z.url(),
    liveUrl: z.url().optional(),
  }),
});

const experience = defineCollection({
  loader: glob({ base: './src/content/experience', pattern: '*.json' }),
  schema: z.object({
    company: z.string(),
    role: z.string(),
    location: z.string(),
    start: z.string(),
    end: z.string(),
    bullets: z.array(z.string()),
    order: z.number().int().positive(),
  }),
});

const leadership = defineCollection({
  loader: glob({ base: './src/content/leadership', pattern: '*.json' }),
  schema: z.object({
    title: z.string(),
    organization: z.string(),
    period: z.string(),
    description: z.string(),
    order: z.number().int().positive(),
  }),
});

const certificates = defineCollection({
  loader: glob({ base: './src/content/certificates', pattern: '*.json' }),
  schema: z.object({
    number: z.string(),
    issuer: z.string(),
    issuerShort: z.string(),
    title: z.string(),
    date: z.string().optional(),
    status: z.string().optional(),
    verifyUrl: z
  .string()
  .refine((v) => v.startsWith('/') || /^https?:\/\//.test(v), {
    message: 'Usa una URL (https://...) o una ruta que empiece con /',
    })
  .optional(),
    file: z.string().optional(),
    order: z.number().int().positive(),
  }),
});

const technologies = defineCollection({
  loader: glob({ base: './src/content/technologies', pattern: '*.json' }),
  schema: z.object({
    name: z.string(),
    category: z.enum([
      'Full-Stack Product',
      'Backend & Security',
      'Data & Persistence',
      'AI & Optimization',
      'Quality & Delivery',
      'Analytics & Automation',
    ]),
    description: z.string(),
    usedIn: z.array(z.string()),
    codeUrl: z.url().optional(),
    order: z.number().int().positive(),
  }),
});

export const collections = {
  profile,
  terminal,
  projects,
  experience,
  leadership,
  certificates,
  technologies,
};
