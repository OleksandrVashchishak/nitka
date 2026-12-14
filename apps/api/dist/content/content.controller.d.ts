import { ContentKind } from '@prisma/client';
import { ContentService } from './content.service';
export declare class ContentController {
    private readonly contentService;
    constructor(contentService: ContentService);
    listTopics(): import(".prisma/client").Prisma.PrismaPromise<({
        _count: {
            posts: number;
        };
    } & {
        id: string;
        name: string;
        slug: string;
        sortOrder: number;
        description: string;
        icon: string;
        coverUrl: string | null;
    })[]>;
    getTopic(slug: string): Promise<{
        id: string;
        name: string;
        slug: string;
        sortOrder: number;
        description: string;
        icon: string;
        coverUrl: string | null;
    }>;
    listCities(): Promise<string[]>;
    list(topic?: string, kind?: ContentKind, featured?: string, q?: string, city?: string, page?: string, limit?: string): Promise<{
        items: ({
            topic: {
                id: string;
                name: string;
                slug: string;
                sortOrder: number;
                description: string;
                icon: string;
                coverUrl: string | null;
            };
            author: {
                id: string;
                name: string;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            city: string | null;
            slug: string;
            publishedAt: Date | null;
            updatedAt: Date;
            title: string;
            status: import(".prisma/client").$Enums.ContentStatus;
            body: import("@prisma/client/runtime/library").JsonValue;
            coverUrl: string | null;
            kind: import(".prisma/client").$Enums.ContentKind;
            featured: boolean;
            excerpt: string;
            seoTitle: string;
            seoDescription: string;
            ogImageUrl: string | null;
            topicId: string;
            authorId: string | null;
        })[];
        total: number;
        page: number;
        limit: number;
    }>;
    getBySlug(slug: string): Promise<{
        topic: {
            id: string;
            name: string;
            slug: string;
            sortOrder: number;
            description: string;
            icon: string;
            coverUrl: string | null;
        };
        author: {
            id: string;
            name: string;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        city: string | null;
        slug: string;
        publishedAt: Date | null;
        updatedAt: Date;
        title: string;
        status: import(".prisma/client").$Enums.ContentStatus;
        body: import("@prisma/client/runtime/library").JsonValue;
        coverUrl: string | null;
        kind: import(".prisma/client").$Enums.ContentKind;
        featured: boolean;
        excerpt: string;
        seoTitle: string;
        seoDescription: string;
        ogImageUrl: string | null;
        topicId: string;
        authorId: string | null;
    }>;
}
