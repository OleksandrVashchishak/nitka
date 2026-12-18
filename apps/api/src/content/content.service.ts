import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import {
  ContentKind,
  ContentStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CONTENT_KEEP_POST_SLUGS,
  CONTENT_POST_SLUG_ALIASES,
  CONTENT_POSTS_SEED,
  CONTENT_TOPICS_SEED,
  type SeedBlock,
} from './content.seed-data';

const postInclude = {
  topic: true,
  author: { select: { id: true, name: true } },
} satisfies Prisma.ContentPostInclude;

/** JSON з відсортованими ключами: jsonb у Postgres міняє порядок ключів. */
function stableJson(value: unknown): string {
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

/** Блоки тіла без `time`: він щоразу новий і не означає зміни тексту. */
function bodyBlocks(body: unknown): unknown {
  return body && typeof body === 'object' && 'blocks' in body
    ? (body as { blocks: unknown }).blocks
    : null;
}

function richBody(blocks: SeedBlock[]) {
  return {
    time: Date.now(),
    blocks: blocks.map((b, i) => {
      if (b.type === 'header') {
        return {
          id: `h${i}`,
          type: 'header',
          data: {
            text: b.text,
            level: b.level ?? 2,
            ...(b.id ? { id: b.id } : {}),
          },
        };
      }
      if (b.type === 'list') {
        return {
          id: `l${i}`,
          type: 'list',
          data: {
            style: b.style ?? 'unordered',
            items: b.items,
          },
        };
      }
      if (b.type === 'quote') {
        return {
          id: `q${i}`,
          type: 'quote',
          data: { text: b.text, caption: b.caption ?? '' },
        };
      }
      return {
        id: `p${i}`,
        type: 'paragraph',
        data: { text: b.text },
      };
    }),
    version: '2.30.0',
  };
}

@Injectable()
export class ContentService implements OnModuleInit {
  private readonly logger = new Logger(ContentService.name);

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    // Не блокуємо listen/healthcheck: seed у фоні
    void this.seedTopicsAndPosts().catch((err) => {
      this.logger.error('Content seed failed', err instanceof Error ? err.stack : err);
    });
  }

  listTopics() {
    return this.prisma.contentTopic.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: {
            posts: { where: { status: ContentStatus.PUBLISHED } },
          },
        },
      },
    });
  }

  async getTopicBySlug(slug: string) {
    const topic = await this.prisma.contentTopic.findUnique({
      where: { slug },
    });
    if (!topic) throw new NotFoundException('Топік не знайдено');
    return topic;
  }

  async listPublished(params: {
    topic?: string;
    kind?: ContentKind;
    featured?: boolean;
    q?: string;
    city?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(50, Math.max(1, params.limit ?? 12));
    const q = params.q?.trim();
    const city = params.city?.trim();
    const where: Prisma.ContentPostWhereInput = {
      status: ContentStatus.PUBLISHED,
      ...(params.kind ? { kind: params.kind } : {}),
      ...(params.featured ? { featured: true } : {}),
      ...(params.topic ? { topic: { slug: params.topic } } : {}),
      ...(city ? { city } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { excerpt: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.contentPost.findMany({
        where,
        include: postInclude,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.contentPost.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async listPublishedCities() {
    const rows = await this.prisma.contentPost.findMany({
      where: { status: ContentStatus.PUBLISHED, city: { not: null } },
      select: { city: true },
      distinct: ["city"],
      orderBy: { city: "asc" },
    });
    return rows
      .map((row) => row.city)
      .filter((city): city is string => Boolean(city));
  }

  async getPublishedBySlug(slug: string) {
    const post = await this.prisma.contentPost.findFirst({
      where: { slug, status: ContentStatus.PUBLISHED },
      include: postInclude,
    });
    if (!post) throw new NotFoundException('������� �� ��������');
    return post;
  }

  private async seedTopicsAndPosts() {
    for (const t of CONTENT_TOPICS_SEED) {
      await this.prisma.contentTopic.upsert({
        where: { slug: t.slug },
        create: {
          name: t.name,
          slug: t.slug,
          description: t.description,
          icon: t.icon,
          coverUrl: t.coverUrl,
          sortOrder: t.sortOrder,
        },
        update: {
          // ϳ������� ����� seed, ����� ������ ���� ���� ��� ������ name
          icon: t.icon,
          coverUrl: t.coverUrl,
          sortOrder: t.sortOrder,
          description: t.description,
        },
      });
    }

    const keepPostSlugs = new Set<string>(CONTENT_KEEP_POST_SLUGS);
    const keepTopicSlugs = new Set(CONTENT_TOPICS_SEED.map((t) => t.slug));

    for (const [from, to] of Object.entries(CONTENT_POST_SLUG_ALIASES)) {
      const oldPost = await this.prisma.contentPost.findUnique({
        where: { slug: from },
      });
      if (!oldPost) continue;
      const taken = await this.prisma.contentPost.findUnique({
        where: { slug: to },
      });
      if (!taken) {
        await this.prisma.contentPost.update({
          where: { id: oldPost.id },
          data: { slug: to },
        });
      } else if (taken.id !== oldPost.id) {
        await this.prisma.contentPost.delete({ where: { id: oldPost.id } });
      }
    }

    const topics = await this.prisma.contentTopic.findMany();
    const bySlug = Object.fromEntries(topics.map((t) => [t.slug, t]));

    const author = await this.prisma.user.findFirst({
      where: { email: 'admin@nitka.local' },
      select: { id: true },
    });

    for (const seed of CONTENT_POSTS_SEED) {
      if (!keepPostSlugs.has(seed.slug)) continue;
      const topic = bySlug[seed.topicSlug];
      if (!topic) continue;

      const existing = await this.prisma.contentPost.findUnique({
        where: { slug: seed.slug },
      });
      const body = richBody(seed.blocks);

      if (!existing) {
        await this.prisma.contentPost.create({
          data: {
            title: seed.title,
            slug: seed.slug,
            excerpt: seed.excerpt,
            coverUrl: seed.coverUrl,
            ogImageUrl: seed.coverUrl,
            kind: seed.kind,
            status: ContentStatus.PUBLISHED,
            featured: seed.featured ?? false,
            city: seed.city ?? null,
            topicId: topic.id,
            authorId: author?.id ?? null,
            publishedAt: new Date(),
            seoTitle: seed.seoTitle || seed.title,
            seoDescription: seed.seoDescription || seed.excerpt,
            body,
          },
        });
        continue;
      }

      const data = {
        title: seed.title,
        excerpt: seed.excerpt,
        coverUrl: seed.coverUrl,
        ogImageUrl: existing.ogImageUrl || seed.coverUrl,
        seoTitle: seed.seoTitle || seed.title,
        seoDescription: seed.seoDescription || seed.excerpt,
        featured: seed.featured ?? existing.featured,
        city: null,
        kind: seed.kind,
        topicId: topic.id,
        status: ContentStatus.PUBLISHED,
        publishedAt: existing.publishedAt ?? new Date(),
      };
      // Оновлюємо лише справжні зміни: інакше updatedAt (dateModified, lastmod
      // у sitemap) ставав би «зараз» після кожного деплою.
      const changed =
        (Object.keys(data) as Array<keyof typeof data>).some(
          (key) => stableJson(data[key]) !== stableJson(existing[key]),
        ) ||
        stableJson(bodyBlocks(existing.body)) !== stableJson(bodyBlocks(body));
      if (!changed) continue;

      await this.prisma.contentPost.update({
        where: { id: existing.id },
        data: { ...data, body },
      });
    }

    await this.prisma.contentPost.deleteMany({
      where: { slug: { notIn: [...keepPostSlugs] } },
    });
    await this.prisma.contentTopic.deleteMany({
      where: { slug: { notIn: [...keepTopicSlugs] } },
    });
  }
}
