"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const notificationTypes_enum_1 = require("../../common/enum/notificationTypes.enum");
const notificationSchema = new mongoose_1.default.Schema({
    recipient_id: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true },
    sender_id: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: Number, enum: notificationTypes_enum_1.NotificationsTypesEnum, required: true },
    target_id: { type: mongoose_1.default.Schema.Types.ObjectId, required: true },
    is_read: Date,
}, {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
notificationSchema.index({ recipient_id: 1, createdAt: -1 });
exports.NotificationModel = mongoose_1.default.models.Notification || mongoose_1.default.model("Notification", notificationSchema);
