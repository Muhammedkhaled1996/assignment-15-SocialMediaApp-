"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.markAsRead = void 0;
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
