import { PrismaService } from '../prisma/prisma.service';
export declare class AdminAnalyticsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getStats(): Promise<{
        generatedAt: string;
        users: {
            total: number;
            last7d: number;
            last30d: number;
            emptyAccounts: number;
            active14d: number;
            inactive14d: number;
            neverLoggedIn: number;
        };
        weddings: {
            total: number;
            withPartner: number;
        };
        features: {
            guests: number;
            budget: number;
            tasks: number;
            vendors: number;
            dayPlan: number;
            seating: number;
            publishedWebsite: number;
            invitation: number;
            website: number;
        };
        engagement: {
            rsvpResponded: number;
            pushDevices: number;
        };
        funnel: {
            registered: number;
            withWedding: number;
            withGuests: number;
            withBudget: number;
            withWebsite: number;
            withPublished: number;
            ofRegistered: {
                withWedding: number;
                withGuests: number;
                withBudget: number;
                withWebsite: number;
                withPublished: number;
            };
            ofWeddings: {
                withGuests: number;
                withBudget: number;
                withWebsite: number;
                withPublished: number;
            };
            stepConversion: {
                weddingToGuests: number;
                guestsToBudget: number;
                budgetToWebsite: number;
                websiteToPublished: number;
            };
        };
        dropoff: {
            guestsNoBudget: number;
            budgetNoWebsite: number;
            websiteNotPublished: number;
            dayPlanNoSeating: number;
            guestsNoSeating: number;
            tasksNoBudget: number;
            guestsNoDayPlan: number;
        };
        referralSources: {
            source: string | null;
            count: number;
        }[];
    }>;
    private getDropoffCounts;
    private countWeddingsWithDayPlan;
    private countWeddingsWithSeating;
    listUsers(query: {
        q?: string;
        page?: number;
        limit?: number;
        city?: string;
        planningStage?: string;
        dateFrom?: string;
        dateTo?: string;
        activity?: string;
        referralSource?: string;
    }): Promise<{
        page: number;
        limit: number;
        total: number;
        items: {
            id: string;
            email: string;
            name: string;
            role: import(".prisma/client").$Enums.Role;
            blocked: boolean;
            createdAt: Date;
            lastLoginAt: Date | null;
            hasActiveSession: boolean;
            isPartnerOnly: boolean;
            notesCount: number;
            wedding: {
                id: string;
                city: string;
                date: Date;
                guestsPlan: number;
                budgetPlan: number;
                planningStage: string;
                referralSource: string | null;
                guestsCount: number;
                budgetItemsCount: number;
                tasksCount: number;
                partnersCount: number;
                hasDayPlan: boolean;
                hasSeating: boolean;
                websitePublished: boolean;
                websiteSlug: string | null;
                hasInvitation: boolean;
            } | null;
            vendorsCount: number;
            pushDevicesCount: number;
        }[];
    }>;
    getUser(id: string): Promise<{
        id: string;
        email: string;
        name: string;
        role: import(".prisma/client").$Enums.Role;
        blocked: boolean;
        createdAt: Date;
        lastLoginAt: Date | null;
        hasActiveSession: boolean;
        notes: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            body: string;
        }[];
        notifications: {
            guestRsvp: boolean;
            upcomingPayments: boolean;
            taskDeadlines: boolean;
            partnerChanges: boolean;
            push: boolean;
            email: boolean;
        };
        pushDevices: {
            updatedAt: Date;
            platform: string;
        }[];
        vendors: {
            total: number;
            byStage: Record<string, number>;
        };
        partnerMembership: {
            role: import(".prisma/client").$Enums.WeddingMemberRole;
            weddingId: string;
            owner: {
                id: string;
                email: string;
                name: string;
            };
            city: string;
            date: Date;
        } | null;
        wedding: {
            id: string;
            city: string;
            date: Date;
            guestsPlan: number;
            budgetPlan: number;
            partnerOneName: string;
            partnerTwoName: string;
            planningStage: string;
            referralSource: string | null;
            cityUndecided: boolean;
            guestsUndecided: boolean;
            hasDayPlan: boolean;
            hasVendorPlan: boolean;
            hasSeating: boolean;
            guests: {
                total: number;
                rsvp: {
                    PENDING: number;
                    YES: number;
                    NO: number;
                    MAYBE: number;
                };
            };
            budget: {
                items: number;
                estimated: number;
                actual: number;
                paidItems: number;
            };
            tasks: {
                total: number;
                byStatus: {
                    TODO: number;
                    IN_PROGRESS: number;
                    DONE: number;
                };
            };
            members: {
                user: {
                    id: string;
                    email: string;
                    name: string;
                };
                role: import(".prisma/client").$Enums.WeddingMemberRole;
            }[];
            recentInvites: {
                createdAt: Date;
                expiresAt: Date;
                acceptedAt: Date | null;
            }[];
            website: {
                published: boolean;
                slug: string;
                templateId: string;
                publishedAt: Date | null;
                updatedAt: Date;
            } | null;
            invitation: {
                templateId: string;
                updatedAt: Date;
            } | null;
        } | null;
    }>;
    addNote(userId: string, body: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        body: string;
    }>;
    deleteNote(userId: string, noteId: string): Promise<{
        ok: boolean;
    }>;
}
