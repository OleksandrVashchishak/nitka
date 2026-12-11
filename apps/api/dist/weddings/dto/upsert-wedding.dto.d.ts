export declare class UpsertWeddingDto {
    date: string;
    city: string;
    guests: number;
    budget: number;
    partnerOneName?: string;
    partnerTwoName?: string;
    couplePhotoUrl?: string | null;
    planningStage?: string;
    cityUndecided?: boolean;
    guestsUndecided?: boolean;
    dateUndecided?: boolean;
    referralSource?: string;
}
