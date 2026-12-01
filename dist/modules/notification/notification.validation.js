"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listNotifications = exports.deleteNotification = exports.markAsRead = void 0;
const zod_1 = require("zod");
const utils_1 = require("../../common/utils");
const markAsRead = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.strictObject({
            notificationId: utils_1.generalValidationFields.id(lang),
        }),
    });
};
exports.markAsRead = markAsRead;
const deleteNotification = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.strictObject({
            notificationId: utils_1.generalValidationFields.id(lang),
        }),
    });
};
exports.deleteNotification = deleteNotification;
const listNotifications = (lang) => {
    return zod_1.z.object({
        query: zod_1.z
            .strictObject({
            page: zod_1.z.coerce.number().int().min(1).default(1).optional(),
            limit: zod_1.z.coerce.number().int().min(1).max(100).default(20).optional(),
            is_read: zod_1.z
                .enum(["true", "false"])
                .transform((val) => val === "true")
                .optional(),
        })
            .optional(),
    });
};
exports.listNotifications = listNotifications;
