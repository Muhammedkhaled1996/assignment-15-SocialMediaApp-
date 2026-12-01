"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteComment = exports.reactReply = exports.react = exports.updateReply = exports.update = exports.replyIdParam = exports.commentIdParam = exports.reply = exports.create = exports.list = void 0;
const zod_1 = require("zod");
const enum_1 = require("../../common/enum");
const utils_1 = require("../../common/utils");
const list = (lang) => {
    return zod_1.z
        .object({
        query: zod_1.z.strictObject({
            page: zod_1.z.coerce.number().min(1),
            limit: zod_1.z.coerce.number().min(1),
            search: zod_1.z.string().optional()
        }),
    });
};
exports.list = list;
const create = (lang) => {
    return zod_1.z
        .object({
        body: zod_1.z.strictObject({
            mentions: zod_1.z.array(utils_1.generalValidationFields.id(lang)).min(1).max(5).optional(),
            content: zod_1.z.string().min(2).max(50000).optional(),
            postId: utils_1.generalValidationFields.id(lang),
        }),
        files: zod_1.z.array(utils_1.generalValidationFields.file(lang)).max(10).optional(),
    })
        .superRefine((data, ctx) => {
        const hasContent = Boolean(data.body?.content?.trim());
        const hasFiles = Boolean(data.files && data.files.length > 0);
        if (!hasContent && !hasFiles) {
            ctx.addIssue({
                code: "custom",
                message: lang === enum_1.LanguageEnum.EN ? "Missing post content or attachments" : "يجب إدخال محتوى للمنشور أو إرفاق ملفات",
                path: ["body", "content"],
            });
        }
        if (data.body.mentions?.length) {
            data.body.mentions = [...new Set(data.body.mentions)];
        }
    });
};
exports.create = create;
const reply = (lang) => {
    return zod_1.z
        .object({
        body: zod_1.z.strictObject({
            mentions: zod_1.z.array(utils_1.generalValidationFields.id(lang)).min(1).max(5).optional(),
            content: zod_1.z.string().min(2).max(50000).optional(),
            postId: utils_1.generalValidationFields.id(lang),
            commentId: utils_1.generalValidationFields.id(lang).optional()
        }),
        files: zod_1.z.array(utils_1.generalValidationFields.file(lang)).max(10).optional(),
    })
        .superRefine((data, ctx) => {
        const hasContent = Boolean(data.body?.content?.trim());
        const hasFiles = Boolean(data.files && data.files.length > 0);
        if (!hasContent && !hasFiles) {
            ctx.addIssue({
                code: "custom",
                message: lang === enum_1.LanguageEnum.EN ? "Missing post content or attachments" : "يجب إدخال محتوى للمنشور أو إرفاق ملفات",
                path: ["body", "content"],
            });
        }
        if (data.body.mentions?.length) {
            data.body.mentions = [...new Set(data.body.mentions)];
        }
    });
};
exports.reply = reply;
const commentIdParam = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.strictObject({
            commentId: utils_1.generalValidationFields.id(lang),
        }),
    });
};
exports.commentIdParam = commentIdParam;
const replyIdParam = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.strictObject({
            parentCommentId: utils_1.generalValidationFields.id(lang),
            commentId: utils_1.generalValidationFields.id(lang),
        }),
    });
};
exports.replyIdParam = replyIdParam;
const update = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.strictObject({
            commentId: utils_1.generalValidationFields.id(lang),
        }),
        body: zod_1.z
            .strictObject({
            content: zod_1.z.string().min(5).max(50000).optional(),
            mentions: zod_1.z.array(utils_1.generalValidationFields.id(lang)).optional(),
            removeMentions: zod_1.z.array(utils_1.generalValidationFields.id(lang)).optional(),
            removeAttachments: zod_1.z.array(zod_1.z.string()).optional(),
        })
            .superRefine((data, ctx) => {
            if (data.mentions?.length && data.removeMentions?.length) {
                const overlap = data.mentions.filter((id) => data.removeMentions.includes(id));
                if (overlap.length) {
                    ctx.addIssue({
                        code: "custom",
                        path: ["mentions"],
                        message: "Cannot add and remove the same mention in one request",
                    });
                }
            }
        }),
        files: zod_1.z.array(utils_1.generalValidationFields.file(lang)).max(10).optional(),
    });
};
exports.update = update;
const updateReply = (lang) => {
    const baseUpdate = (0, exports.update)(lang);
    return zod_1.z.object({
        params: zod_1.z.strictObject({
            parentCommentId: utils_1.generalValidationFields.id(lang),
            commentId: utils_1.generalValidationFields.id(lang),
        }),
        body: baseUpdate.shape.body,
        files: baseUpdate.shape.files,
    });
};
exports.updateReply = updateReply;
const react = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.strictObject({
            commentId: utils_1.generalValidationFields.id(lang),
        }),
        body: zod_1.z.strictObject({
            reaction: zod_1.z.nativeEnum(enum_1.ReactionEnum).default(enum_1.ReactionEnum.LIKE),
        }),
    });
};
exports.react = react;
const reactReply = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.strictObject({
            parentCommentId: utils_1.generalValidationFields.id(lang),
            commentId: utils_1.generalValidationFields.id(lang),
        }),
        body: (0, exports.react)(lang).shape.body,
    });
};
exports.reactReply = reactReply;
const deleteComment = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.strictObject({
            commentId: utils_1.generalValidationFields.id(lang),
        }),
        query: zod_1.z
            .strictObject({
            force: zod_1.z
                .enum(["true", "false"])
                .transform((val) => val === "true")
                .optional(),
        })
            .optional(),
    });
};
exports.deleteComment = deleteComment;
