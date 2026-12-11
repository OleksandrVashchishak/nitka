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
exports.UpsertWeddingDto = void 0;
const openapi = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const referral_1 = require("../../common/referral");
class UpsertWeddingDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { date: { required: true, type: () => String }, city: { required: true, type: () => String }, guests: { required: true, type: () => Number, minimum: 1 }, budget: { required: true, type: () => Number, minimum: 0 }, partnerOneName: { required: false, type: () => String, maxLength: 80 }, partnerTwoName: { required: false, type: () => String, maxLength: 80 }, couplePhotoUrl: { required: false, type: () => String, nullable: true, maxLength: 2000 }, planningStage: { required: false, type: () => String, enum: [
                    'NOT_ENGAGED',
                    'EXPLORING',
                    'PLANNING_NO_VENUE',
                    'PLANNING_WITH_VENUE',
                    'FINAL_DETAILS',
                ] }, cityUndecided: { required: false, type: () => Boolean }, guestsUndecided: { required: false, type: () => Boolean }, dateUndecided: { required: false, type: () => Boolean, description: "\u0414\u0430\u0442\u0443 \u0449\u0435 \u043D\u0435 \u043E\u0431\u0440\u0430\u043B\u0438 (\u0443 `date` \u2014 \u0442\u0438\u043C\u0447\u0430\u0441\u043E\u0432\u0430)." }, referralSource: { required: false, type: () => String, description: "\u00AB\u042F\u043A \u0432\u0438 \u0434\u0456\u0437\u043D\u0430\u043B\u0438\u0441\u044F \u043F\u0440\u043E \u043D\u0430\u0441?\u00BB \u0437 \u043E\u043D\u0431\u043E\u0440\u0434\u0438\u043D\u0433\u0443; \u0431\u0435\u0437 \u0432\u0456\u0434\u043F\u043E\u0432\u0456\u0434\u0456 \u043F\u043E\u043B\u0435 \u043D\u0435 \u0448\u043B\u044E\u0442\u044C.", enum: [...referral_1.REFERRAL_SOURCES] } };
    }
}
exports.UpsertWeddingDto = UpsertWeddingDto;
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpsertWeddingDto.prototype, "date", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpsertWeddingDto.prototype, "city", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], UpsertWeddingDto.prototype, "guests", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], UpsertWeddingDto.prototype, "budget", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], UpsertWeddingDto.prototype, "partnerOneName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], UpsertWeddingDto.prototype, "partnerTwoName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", Object)
], UpsertWeddingDto.prototype, "couplePhotoUrl", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([
        'NOT_ENGAGED',
        'EXPLORING',
        'PLANNING_NO_VENUE',
        'PLANNING_WITH_VENUE',
        'FINAL_DETAILS',
    ]),
    __metadata("design:type", String)
], UpsertWeddingDto.prototype, "planningStage", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpsertWeddingDto.prototype, "cityUndecided", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpsertWeddingDto.prototype, "guestsUndecided", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpsertWeddingDto.prototype, "dateUndecided", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([...referral_1.REFERRAL_SOURCES]),
    __metadata("design:type", String)
], UpsertWeddingDto.prototype, "referralSource", void 0);
//# sourceMappingURL=upsert-wedding.dto.js.map