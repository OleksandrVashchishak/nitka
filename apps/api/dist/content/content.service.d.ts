import { OnModuleInit } from '@nestjs/common';
import { ContentKind, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
export declare class ContentService implements OnModuleInit {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    onModuleInit(): void;
    listTopics(): Prisma.PrismaPromise<({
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
    getTopicBySlug(slug: string): Promise<{
        id: string;
        name: string;
        slug: string;
        sortOrder: number;
        description: string;
        icon: string;
        coverUrl: string | null;
    }>;
    listPublished(params: {
        topic?: string;
        kind?: ContentKind;
        featured?: boolean;
        q?: string;
        city?: string;
        page?: number;
        limit?: number;
    }): Promise<{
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
            body: Prisma.JsonValue;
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
    listPublishedCities(): Promise<string[]>;
    getPublishedBySlug(slug: string): Promise<{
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
        body: Prisma.JsonValue;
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
    private seedTopicsAndPosts;
}
