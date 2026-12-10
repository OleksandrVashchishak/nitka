"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebsiteService = void 0;
const common_1 = require("@nestjs/common");
const slug_1 = require("../common/slug");
const wedding_date_1 = require("../common/wedding-date");
const notifications_service_1 = require("../notifications/notifications.service");
const prisma_service_1 = require("../prisma/prisma.service");
const wedding_access_1 = require("../weddings/wedding-access");
const LEGACY_TEMPLATE_TEXTS = new Set([
    'Запрошуємо розділити наш день',
    'Коротко розкажіть, як усе почалось — кілька теплих речень буде достатньо.',
    'Елегантний / cocktail. Відтінки зелені та крему вітаються.',
    'Буде няня та ігрова зона.',
    'Додаткові деталі для гостей.',
    'Телефон координатора: +380…',
    'Якщо хочете зробити подарунок — ось кілька ідей.',
    'Будь ласка, підтвердіть участь до 1 червня.',
    'Місце церемонії',
    'Локація святкування',
]);
const OTHER_TITLE = 'Інше';
function userText(value, fallback) {
    const text = String(value ?? fallback);
    return LEGACY_TEMPLATE_TEXTS.has(text.trim()) ? '' : text;
}
function asCustomDesign(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return { chosen: false, requestedAt: '' };
    }
    const raw = value;
    return {
        chosen: raw.chosen === true,
        requestedAt: typeof raw.requestedAt === 'string' ? raw.requestedAt : '',
    };
}
const TEMPLATE_IDS = new Set([
    'classic',
    'classic-white',
    'navy-gold',
    'dark-botanical',
    'botanical',
    'gentle',
    'fashion',
]);
const TEMPLATES_LIST = [
    {
        id: 'classic-white',
        name: 'Classic White',
        description: 'Типографіка + білий мінімалізм',
    },
    {
        id: 'navy-gold',
        name: 'Navy & Gold',
        description: 'Photo hero, navy і золото',
    },
    {
        id: 'dark-botanical',
        name: 'Dark Botanical',
        description: 'Чорний frame з флоральним декором',
    },
    {
        id: 'botanical',
        name: 'Ботанічний',
        description: 'Органічні лінії листя, арки та мінімалізм',
    },
    {
        id: 'gentle',
        name: 'Ніжний',
        description: "М'які тони та рукописні акценти",
    },
    {
        id: 'fashion',
        name: 'Фешенабельний',
        description: 'Редакційний дизайн у червоному кольорі',
    },
];
const DEFAULT_SECTIONS = {
    story: true,
    schedule: true,
    dressCode: true,
    gallery: false,
    qa: false,
    travel: false,
    registry: false,
    rsvp: true,
};
function formatDate(date, format) {
    if (format === 'en') {
        return new Intl.DateTimeFormat('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        })
            .format(date)
            .toUpperCase();
    }
    return new Intl.DateTimeFormat('uk-UA', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    }).format(date);
}
function defaultContent(wedding) {
    const one = wedding.partnerOneName.trim() || 'Наречена';
    const two = wedding.partnerTwoName.trim() || 'Наречений';
    return {
        headline: `${one} і ${two}`,
        subheadline: '',
        dateFormat: 'uk',
        dateLabel: wedding.dateUndecided
            ? wedding_date_1.DATE_TBD_LABEL
            : formatDate(wedding.date, 'uk'),
        cityLabel: wedding.city.trim() || 'Місто уточнюється',
        accentColor: '',
        heroImageUrl: '',
        coupleImageUrl: '',
        storyTitle: 'Наша історія',
        storyBody: '',
        storyImageUrl: '',
        brideImageUrl: '',
        scheduleTitle: 'Деталі нашого свята',
        scheduleItems: [
            { time: '15:00', title: 'Церемонія', detail: '' },
            { time: '17:00', title: 'Банкет', detail: '' },
        ],
        dressCodeTitle: 'Дрес-код',
        dressCodeBody: '',
        galleryTitle: '',
        galleryImages: [],
        qaTitle: 'Q + A',
        qaItems: [
            { question: OTHER_TITLE, answer: '' },
        ],
        travelTitle: 'Контакти організаторів',
        travelBody: '',
        travelItems: [
            { title: 'Готель', detail: 'Назва готелю / адреса' },
            { title: 'Парковка', detail: 'Де зручно залишити авто' },
        ],
        registryTitle: 'Побажання щодо подарунків',
        registryBody: '',
        registryItems: [{ title: 'Наша банка мрій', url: '', detail: '' }],
        rsvpTitle: 'Підтвердіть свою присутність',
        rsvpBody: '',
        rsvpUrl: '',
        rsvpDeadline: '',
        footerNote: 'З любовʼю, ми',
        sections: { ...DEFAULT_SECTIONS },
        introEnabled: false,
        introTitle: 'Відкрити запрошення',
        musicUrl: '',
        timerEnabled: true,
        shareDescription: '',
        groomBio: '',
        proposalBody: '',
        customDesign: { chosen: false, requestedAt: '' },
    };
}
function asStringArray(value, fallback) {
    if (!Array.isArray(value))
        return fallback;
    return value.map((item) => String(item ?? '')).filter(Boolean);
}
const TITLE_ALIASES = {
    Registry: 'Побажання щодо подарунків',
    'Що дарувати': 'Побажання щодо подарунків',
    'Як дістатися': 'Контакти організаторів',
    'Будеш з нами?': 'Підтвердіть свою присутність',
    'Коли треба дати відповідь': 'Підтвердіть свою присутність',
    'Програма дня': 'Деталі нашого свята',
    'День нашого весілля': 'Деталі нашого свята',
    'Чи можна з дітьми?': OTHER_TITLE,
    Квіти: OTHER_TITLE,
    Інша: OTHER_TITLE,
};
function canonicalTitle(value, fallback) {
    const raw = String(value ?? '').trim();
    if (!raw)
        return fallback;
    return TITLE_ALIASES[raw] ?? raw;
}
function asSections(value, fallback) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return { ...fallback };
    }
    const raw = value;
    return {
        story: Boolean(raw.story ?? fallback.story),
        schedule: Boolean(raw.schedule ?? fallback.schedule),
        dressCode: Boolean(raw.dressCode ?? fallback.dressCode),
        gallery: Boolean(raw.gallery ?? fallback.gallery),
        qa: Boolean(raw.qa ?? fallback.qa),
        travel: Boolean(raw.travel ?? fallback.travel),
        registry: Boolean(raw.registry ?? fallback.registry),
        rsvp: Boolean(raw.rsvp ?? fallback.rsvp),
    };
}
function asContent(value, fallback) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return fallback;
    }
    const raw = value;
    const scheduleItems = Array.isArray(raw.scheduleItems)
        ? raw.scheduleItems
            .filter((item) => Boolean(item && typeof item === 'object'))
            .map((item) => ({
            time: String(item.time ?? ''),
            title: String(item.title ?? ''),
            detail: userText(item.detail, ''),
        }))
        : fallback.scheduleItems;
    const qaItems = Array.isArray(raw.qaItems)
        ? raw.qaItems
            .filter((item) => Boolean(item && typeof item === 'object'))
            .map((item) => ({
            question: canonicalTitle(item.question, OTHER_TITLE),
            answer: userText(item.answer, ''),
        }))
        : fallback.qaItems;
    const travelItems = Array.isArray(raw.travelItems)
        ? raw.travelItems
            .filter((item) => Boolean(item && typeof item === 'object'))
            .map((item) => ({
            title: String(item.title ?? ''),
            detail: String(item.detail ?? ''),
        }))
        : fallback.travelItems;
    const registryItems = Array.isArray(raw.registryItems)
        ? raw.registryItems
            .filter((item) => Boolean(item && typeof item === 'object'))
            .map((item) => ({
            title: String(item.title ?? ''),
            url: String(item.url ?? ''),
            detail: String(item.detail ?? ''),
        }))
        : fallback.registryItems;
    const dateFormat = raw.dateFormat === 'en' ? 'en' : 'uk';
    const galleryTitleRaw = userText(raw.galleryTitle, fallback.galleryTitle);
    const galleryTitle = galleryTitleRaw === 'Фото' ? '' : galleryTitleRaw;
    return {
        headline: String(raw.headline ?? fallback.headline),
        subheadline: userText(raw.subheadline, fallback.subheadline),
        dateFormat,
        dateLabel: String(raw.dateLabel === wedding_date_1.DATE_TBD_LABEL
            ? fallback.dateLabel
            : (raw.dateLabel ?? fallback.dateLabel)),
        cityLabel: String(raw.cityLabel ?? fallback.cityLabel),
        accentColor: String(raw.accentColor ?? fallback.accentColor ?? ''),
        heroImageUrl: String(raw.heroImageUrl ?? fallback.heroImageUrl ?? ''),
        coupleImageUrl: String(raw.coupleImageUrl ?? fallback.coupleImageUrl ?? ''),
        storyTitle: String(raw.storyTitle ?? fallback.storyTitle),
        storyBody: userText(raw.storyBody, fallback.storyBody),
        storyImageUrl: String(raw.storyImageUrl ?? fallback.storyImageUrl ?? ''),
        brideImageUrl: String(raw.brideImageUrl ?? fallback.brideImageUrl ?? ''),
        scheduleTitle: canonicalTitle(raw.scheduleTitle ?? fallback.scheduleTitle, 'Деталі нашого свята'),
        scheduleItems,
        dressCodeTitle: canonicalTitle(raw.dressCodeTitle ?? fallback.dressCodeTitle, 'Дрес-код'),
        dressCodeBody: userText(raw.dressCodeBody, fallback.dressCodeBody),
        galleryTitle,
        galleryImages: asStringArray(raw.galleryImages, fallback.galleryImages),
        qaTitle: String(raw.qaTitle ?? fallback.qaTitle),
        qaItems: qaItems.length ? qaItems : fallback.qaItems,
        travelTitle: canonicalTitle(raw.travelTitle ?? fallback.travelTitle, 'Контакти організаторів'),
        travelBody: userText(raw.travelBody, fallback.travelBody),
        travelItems: travelItems.length ? travelItems : fallback.travelItems,
        registryTitle: canonicalTitle(raw.registryTitle ?? fallback.registryTitle, 'Побажання щодо подарунків'),
        registryBody: userText(raw.registryBody, fallback.registryBody),
        registryItems: registryItems.length
            ? registryItems
            : fallback.registryItems,
        rsvpTitle: canonicalTitle(raw.rsvpTitle ?? fallback.rsvpTitle, 'Підтвердіть свою присутність'),
        rsvpBody: userText(raw.rsvpBody, fallback.rsvpBody),
        rsvpUrl: String(raw.rsvpUrl ?? fallback.rsvpUrl ?? ''),
        rsvpDeadline: String(raw.rsvpDeadline ?? fallback.rsvpDeadline ?? ''),
        footerNote: String(raw.footerNote ?? fallback.footerNote),
        sections: asSections(raw.sections, fallback.sections),
        introEnabled: Boolean(raw.introEnabled ?? fallback.introEnabled),
        introTitle: String(raw.introTitle ?? fallback.introTitle),
        musicUrl: String(raw.musicUrl ?? fallback.musicUrl ?? ''),
        timerEnabled: Boolean(raw.timerEnabled ?? fallback.timerEnabled),
        shareDescription: String(raw.shareDescription ?? fallback.shareDescription ?? ''),
        groomBio: String(raw.groomBio ?? fallback.groomBio ?? ''),
        proposalBody: String(raw.proposalBody ?? fallback.proposalBody ?? ''),
        customDesign: asCustomDesign(raw.customDesign),
    };
}
function serialize(site, wedding) {
    const fallback = defaultContent(wedding);
    return {
        id: site.id,
        slug: site.slug,
        templateId: site.templateId,
        published: site.published,
        publishedAt: site.publishedAt ?? null,
        content: asContent(site.content, fallback),
        updatedAt: site.updatedAt,
        publicPath: `/w/${site.slug}`,
        wedding: {
            partnerOneName: wedding.partnerOneName,
            partnerTwoName: wedding.partnerTwoName,
            date: wedding.date,
            dateUndecided: wedding.dateUndecided,
            city: wedding.city,
        },
    };
}
let WebsiteService = class WebsiteService {
    constructor(prisma, notifications) {
        this.prisma = prisma;
        this.notifications = notifications;
    }
    async withDateFlag(wedding) {
        return {
            ...wedding,
            dateUndecided: await (0, wedding_date_1.readDateUndecided)(this.prisma, wedding.id),
        };
    }
    async getPublishedAt(siteId) {
        try {
            const rows = await this.prisma.$queryRaw `SELECT published_at FROM wedding_websites WHERE id = ${siteId}`;
            return rows[0]?.published_at ?? null;
        }
        catch {
            return null;
        }
    }
    async touchPublishedAt(siteId, force = false) {
        try {
            if (force) {
                await this.prisma.$executeRaw `
          UPDATE wedding_websites
          SET published_at = COALESCE(published_at, NOW())
          WHERE id = ${siteId}
        `;
            }
            else {
                await this.prisma.$executeRaw `
          UPDATE wedding_websites
          SET published_at = NOW()
          WHERE id = ${siteId} AND published_at IS NULL
        `;
            }
        }
        catch {
        }
    }
    async getMine(userId) {
        const access = await (0, wedding_access_1.requireWeddingForUser)(this.prisma, userId);
        const wedding = await this.withDateFlag(access.wedding);
        const site = await this.prisma.weddingWebsite.findUnique({
            where: { weddingId: wedding.id },
        });
        if (!site) {
            return {
                site: null,
                suggestedSlug: this.suggestSlug(wedding),
                defaults: defaultContent(wedding),
                templates: TEMPLATES_LIST,
            };
        }
        const publishedAt = await this.getPublishedAt(site.id);
        if (site.published && !publishedAt) {
            await this.touchPublishedAt(site.id);
        }
        return {
            site: serialize({
                ...site,
                publishedAt: publishedAt ?? (site.published ? new Date() : null),
            }, wedding),
            suggestedSlug: site.slug,
            defaults: defaultContent(wedding),
            templates: TEMPLATES_LIST,
        };
    }
    async upsertMine(userId, dto) {
        const access = await (0, wedding_access_1.requireWeddingForUser)(this.prisma, userId);
        const wedding = await this.withDateFlag(access.wedding);
        const existing = await this.prisma.weddingWebsite.findUnique({
            where: { weddingId: wedding.id },
        });
        const templateId = dto.templateId ?? existing?.templateId ?? 'classic-white';
        if (!TEMPLATE_IDS.has(templateId)) {
            throw new common_1.BadRequestException('Невідомий темплейт');
        }
        const fallback = defaultContent(wedding);
        const content = asContent(dto.content ?? existing?.content ?? fallback, fallback);
        let slug = (dto.slug ?? existing?.slug ?? this.suggestSlug(wedding))
            .trim()
            .toLowerCase();
        slug = (0, slug_1.slugify)(slug);
        if (slug.length < 2) {
            throw new common_1.BadRequestException('Slug занадто короткий');
        }
        const clash = await this.prisma.weddingWebsite.findFirst({
            where: {
                slug,
                ...(existing ? { NOT: { id: existing.id } } : {}),
            },
        });
        if (clash) {
            throw new common_1.ConflictException('Цей адрес уже зайнятий');
        }
        const wasPublished = existing?.published ?? false;
        const published = dto.published ?? wasPublished;
        const existingPublishedAt = existing
            ? await this.getPublishedAt(existing.id)
            : null;
        const becomingUnpublished = !published && wasPublished;
        const site = existing
            ? await this.prisma.weddingWebsite.update({
                where: { id: existing.id },
                data: {
                    slug,
                    templateId,
                    published,
                    content: content,
                },
            })
            : await this.prisma.weddingWebsite.create({
                data: {
                    weddingId: wedding.id,
                    slug,
                    templateId,
                    published,
                    content: content,
                },
            });
        if (published || becomingUnpublished) {
            await this.touchPublishedAt(site.id, becomingUnpublished && !existingPublishedAt);
        }
        const publishedAt = (await this.getPublishedAt(site.id)) ??
            (published || becomingUnpublished ? new Date() : existingPublishedAt);
        if (published && !wasPublished) {
            void this.notifications.partnerEvent(wedding.id, userId, 'partner_site_published', {
                siteUrl: `/w/${site.slug}`,
            });
            void this.notifications.resolveTypes(wedding.id, ['invitation_unpublished']);
        }
        return serialize({ ...site, publishedAt }, wedding);
    }
    async getPublicBySlug(slugRaw) {
        const slug = slugRaw.trim().toLowerCase();
        const site = await this.prisma.weddingWebsite.findUnique({
            where: { slug },
            include: { wedding: true },
        });
        if (!site || !site.published || site.adminHidden) {
            throw new common_1.NotFoundException('Сайт не знайдено');
        }
        const publishedAt = await this.getPublishedAt(site.id);
        return serialize({ ...site, publishedAt }, await this.withDateFlag(site.wedding));
    }
    suggestSlug(wedding) {
        const base = (0, slug_1.slugify)(`${wedding.partnerOneName}-${wedding.partnerTwoName}`);
        return base.length >= 2 ? base : `wedding-${Date.now().toString(36)}`;
    }
};
exports.WebsiteService = WebsiteService;
exports.WebsiteService = WebsiteService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        notifications_service_1.NotificationsService])
], WebsiteService);
//# sourceMappingURL=website.service.js.map