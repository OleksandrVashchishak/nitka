import { EmailService } from '../email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { CreateSmartPlanTasksDto } from './dto/create-smart-plan-tasks.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateInspirationDto } from './dto/update-inspiration.dto';
import { UpsertWeddingDto } from './dto/upsert-wedding.dto';
export declare class WeddingsService {
    private readonly prisma;
    private readonly notifications;
    private readonly email;
    constructor(prisma: PrismaService, notifications: NotificationsService, email: EmailService);
    private loadWeddingWithMeta;
    private attachTaskAssignees;
    private readTaskPlanMeta;
    private setTaskAssignee;
    private readDateUndecided;
    private writeDateUndecided;
    private notifyTaskAssigned;
    private readTaskAssigneeRaw;
    private taskWithAssignee;
    getMine(userId: string): Promise<{
        dateUndecided: boolean;
        tasks: ({
            id: string;
            createdAt: Date;
            weddingId: string;
            templateId: string | null;
            sortOrder: number;
            title: string;
            categorySlug: string | null;
            status: import(".prisma/client").$Enums.TaskStatus;
            dueDate: Date | null;
            dueRemindedAt: Date | null;
            isCustom: boolean;
            assignee: string | null;
            source: string | null;
            isUrgent: boolean;
        } & {
            assignee: null;
            assigneeName: null;
        })[] | ({
            id: string;
            createdAt: Date;
            weddingId: string;
            templateId: string | null;
            sortOrder: number;
            title: string;
            categorySlug: string | null;
            status: import(".prisma/client").$Enums.TaskStatus;
            dueDate: Date | null;
            dueRemindedAt: Date | null;
            isCustom: boolean;
            assignee: string | null;
            source: string | null;
            isUrgent: boolean;
        } & {
            assignee: "owner" | "partner" | "both" | "none" | "other" | null;
            assigneeName: string | null;
            templateId: string | null;
            source: string | null;
            isUrgent: boolean;
        })[];
        myRole: import(".prisma/client").$Enums.WeddingMemberRole;
        members: ({
            user: {
                id: string;
                email: string;
                name: string;
            };
        } & {
            id: string;
            role: import(".prisma/client").$Enums.WeddingMemberRole;
            createdAt: Date;
            userId: string;
            weddingId: string;
        })[];
        id: string;
        guests: number;
        userId: string;
        date: Date;
        city: string;
        budget: number;
        partnerOneName: string;
        partnerTwoName: string;
        couplePhotoUrl: string | null;
        planningStage: string;
        cityUndecided: boolean;
        guestsUndecided: boolean;
        referralSource: string | null;
        dayPlan: import("@prisma/client/runtime/library").JsonValue | null;
        vendorPlan: import("@prisma/client/runtime/library").JsonValue | null;
        seatingDraft: import("@prisma/client/runtime/library").JsonValue | null;
        seatingPlan: import("@prisma/client/runtime/library").JsonValue | null;
        inspirationBoards: import("@prisma/client/runtime/library").JsonValue | null;
    } | null>;
    getInspiration(userId: string): Promise<{
        boards: any[] | null;
    }>;
    saveInspiration(userId: string, dto: UpdateInspirationDto): Promise<{
        boards: {
            id: string;
            title: string;
            images: string[];
        }[];
    }>;
    getInsights(userId: string): Promise<{
        city: string;
        plan: {
            done: number;
            total: number;
            progress: number;
            inProgress: number;
        };
        rsvp: {
            total: number;
            yes: number;
            no: number;
            maybe: number;
            pending: number;
        };
        budget: {
            total: number;
            perGuest: number;
            estimated: number;
            actual: number;
            paid: number;
            remaining: number;
        };
        pipeline: {
            total: number;
            counts: Record<string, number>;
        };
    } | null>;
    upsert(userId: string, dto: UpsertWeddingDto): Promise<{
        dateUndecided: boolean;
        tasks: ({
            id: string;
            createdAt: Date;
            weddingId: string;
            templateId: string | null;
            sortOrder: number;
            title: string;
            categorySlug: string | null;
            status: import(".prisma/client").$Enums.TaskStatus;
            dueDate: Date | null;
            dueRemindedAt: Date | null;
            isCustom: boolean;
            assignee: string | null;
            source: string | null;
            isUrgent: boolean;
        } & {
            assignee: null;
            assigneeName: null;
        })[] | ({
            id: string;
            createdAt: Date;
            weddingId: string;
            templateId: string | null;
            sortOrder: number;
            title: string;
            categorySlug: string | null;
            status: import(".prisma/client").$Enums.TaskStatus;
            dueDate: Date | null;
            dueRemindedAt: Date | null;
            isCustom: boolean;
            assignee: string | null;
            source: string | null;
            isUrgent: boolean;
        } & {
            assignee: "owner" | "partner" | "both" | "none" | "other" | null;
            assigneeName: string | null;
            templateId: string | null;
            source: string | null;
            isUrgent: boolean;
        })[];
        myRole: import(".prisma/client").$Enums.WeddingMemberRole;
        members: ({
            user: {
                id: string;
                email: string;
                name: string;
            };
        } & {
            id: string;
            role: import(".prisma/client").$Enums.WeddingMemberRole;
            createdAt: Date;
            userId: string;
            weddingId: string;
        })[];
        id: string;
        guests: number;
        userId: string;
        date: Date;
        city: string;
        budget: number;
        partnerOneName: string;
        partnerTwoName: string;
        couplePhotoUrl: string | null;
        planningStage: string;
        cityUndecided: boolean;
        guestsUndecided: boolean;
        referralSource: string | null;
        dayPlan: import("@prisma/client/runtime/library").JsonValue | null;
        vendorPlan: import("@prisma/client/runtime/library").JsonValue | null;
        seatingDraft: import("@prisma/client/runtime/library").JsonValue | null;
        seatingPlan: import("@prisma/client/runtime/library").JsonValue | null;
        inspirationBoards: import("@prisma/client/runtime/library").JsonValue | null;
    } | null>;
    createPartnerInvite(userId: string, partnerEmail?: string): Promise<{
        token: string;
        expiresAt: Date;
        path: string;
        emailed: boolean;
    }>;
    getPartnerInvitePreview(token: string): Promise<{
        token: string;
        expiresAt: Date;
        city: string;
        date: Date;
        coupleName: string;
        inviterName: string;
        inviteeName: string;
    }>;
    removePartner(userId: string): Promise<{
        dateUndecided: boolean;
        tasks: ({
            id: string;
            createdAt: Date;
            weddingId: string;
            templateId: string | null;
            sortOrder: number;
            title: string;
            categorySlug: string | null;
            status: import(".prisma/client").$Enums.TaskStatus;
            dueDate: Date | null;
            dueRemindedAt: Date | null;
            isCustom: boolean;
            assignee: string | null;
            source: string | null;
            isUrgent: boolean;
        } & {
            assignee: null;
            assigneeName: null;
        })[] | ({
            id: string;
            createdAt: Date;
            weddingId: string;
            templateId: string | null;
            sortOrder: number;
            title: string;
            categorySlug: string | null;
            status: import(".prisma/client").$Enums.TaskStatus;
            dueDate: Date | null;
            dueRemindedAt: Date | null;
            isCustom: boolean;
            assignee: string | null;
            source: string | null;
            isUrgent: boolean;
        } & {
            assignee: "owner" | "partner" | "both" | "none" | "other" | null;
            assigneeName: string | null;
            templateId: string | null;
            source: string | null;
            isUrgent: boolean;
        })[];
        myRole: import(".prisma/client").$Enums.WeddingMemberRole;
        members: ({
            user: {
                id: string;
                email: string;
                name: string;
            };
        } & {
            id: string;
            role: import(".prisma/client").$Enums.WeddingMemberRole;
            createdAt: Date;
            userId: string;
            weddingId: string;
        })[];
        id: string;
        guests: number;
        userId: string;
        date: Date;
        city: string;
        budget: number;
        partnerOneName: string;
        partnerTwoName: string;
        couplePhotoUrl: string | null;
        planningStage: string;
        cityUndecided: boolean;
        guestsUndecided: boolean;
        referralSource: string | null;
        dayPlan: import("@prisma/client/runtime/library").JsonValue | null;
        vendorPlan: import("@prisma/client/runtime/library").JsonValue | null;
        seatingDraft: import("@prisma/client/runtime/library").JsonValue | null;
        seatingPlan: import("@prisma/client/runtime/library").JsonValue | null;
        inspirationBoards: import("@prisma/client/runtime/library").JsonValue | null;
    } | null>;
    acceptPartnerInvite(userId: string, token: string): Promise<{
        dateUndecided: boolean;
        tasks: ({
            id: string;
            createdAt: Date;
            weddingId: string;
            templateId: string | null;
            sortOrder: number;
            title: string;
            categorySlug: string | null;
            status: import(".prisma/client").$Enums.TaskStatus;
            dueDate: Date | null;
            dueRemindedAt: Date | null;
            isCustom: boolean;
            assignee: string | null;
            source: string | null;
            isUrgent: boolean;
        } & {
            assignee: null;
            assigneeName: null;
        })[] | ({
            id: string;
            createdAt: Date;
            weddingId: string;
            templateId: string | null;
            sortOrder: number;
            title: string;
            categorySlug: string | null;
            status: import(".prisma/client").$Enums.TaskStatus;
            dueDate: Date | null;
            dueRemindedAt: Date | null;
            isCustom: boolean;
            assignee: string | null;
            source: string | null;
            isUrgent: boolean;
        } & {
            assignee: "owner" | "partner" | "both" | "none" | "other" | null;
            assigneeName: string | null;
            templateId: string | null;
            source: string | null;
            isUrgent: boolean;
        })[];
        myRole: import(".prisma/client").$Enums.WeddingMemberRole;
        members: ({
            user: {
                id: string;
                email: string;
                name: string;
            };
        } & {
            id: string;
            role: import(".prisma/client").$Enums.WeddingMemberRole;
            createdAt: Date;
            userId: string;
            weddingId: string;
        })[];
        id: string;
        guests: number;
        userId: string;
        date: Date;
        city: string;
        budget: number;
        partnerOneName: string;
        partnerTwoName: string;
        couplePhotoUrl: string | null;
        planningStage: string;
        cityUndecided: boolean;
        guestsUndecided: boolean;
        referralSource: string | null;
        dayPlan: import("@prisma/client/runtime/library").JsonValue | null;
        vendorPlan: import("@prisma/client/runtime/library").JsonValue | null;
        seatingDraft: import("@prisma/client/runtime/library").JsonValue | null;
        seatingPlan: import("@prisma/client/runtime/library").JsonValue | null;
        inspirationBoards: import("@prisma/client/runtime/library").JsonValue | null;
    } | null>;
    createTask(userId: string, dto: CreateTaskDto): Promise<({
        id: string;
        weddingId: string;
    } & {
        assignee: null;
        assigneeName: null;
    }) | ({
        id: string;
        weddingId: string;
    } & {
        assignee: "owner" | "partner" | "both" | "none" | "other" | null;
        assigneeName: string | null;
        templateId: string | null;
        source: string | null;
        isUrgent: boolean;
    })>;
    createSmartPlanTasks(userId: string, dto: CreateSmartPlanTasksDto): Promise<({
        id: string;
        createdAt: Date;
        weddingId: string;
        templateId: string | null;
        sortOrder: number;
        title: string;
        categorySlug: string | null;
        status: import(".prisma/client").$Enums.TaskStatus;
        dueDate: Date | null;
        dueRemindedAt: Date | null;
        isCustom: boolean;
        assignee: string | null;
        source: string | null;
        isUrgent: boolean;
    } & {
        assignee: "owner" | "partner" | "both" | "none" | "other" | null;
        assigneeName: string | null;
        templateId: string | null;
        source: string | null;
        isUrgent: boolean;
    })[]>;
    updateTask(userId: string, taskId: string, dto: UpdateTaskDto): Promise<({
        id: string;
        weddingId: string;
    } & {
        assignee: null;
        assigneeName: null;
    }) | ({
        id: string;
        weddingId: string;
    } & {
        assignee: "owner" | "partner" | "both" | "none" | "other" | null;
        assigneeName: string | null;
        templateId: string | null;
        source: string | null;
        isUrgent: boolean;
    })>;
    deleteTask(userId: string, taskId: string): Promise<{
        ok: boolean;
    }>;
    private onWeddingDateSet;
    private requireMemberTask;
    private syncDefaultTasks;
}
