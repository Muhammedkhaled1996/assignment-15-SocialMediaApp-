"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GQLSharePost = exports.GQLDeletePost = exports.ReactOnPost = exports.GQLUpdatePost = exports.GQLCreatePost = exports.GQLListPosts = exports.GQLGetPost = exports.deletePost = exports.share = exports.postIdParam = exports.update = exports.create = exports.react = exports.list = void 0;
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
const react = (lang) => {
    return zod_1.z
        .object({
        params: zod_1.z.strictObject({
            postId: utils_1.generalValidationFields.id(lang),
        }),
        body: zod_1.z.strictObject({
            reaction: zod_1.z.enum(enum_1.ReactionEnum).default(enum_1.ReactionEnum.LIKE),
        }),
    });
};
exports.react = react;
const create = (lang) => {
    return zod_1.z
        .object({
        body: zod_1.z.strictObject({
            mentions: zod_1.z.array(utils_1.generalValidationFields.id(lang)).min(1).max(5).optional(),
            allowShare: zod_1.z.stringbool({ truthy: ['true'], falsy: ['false'] }).default(true),
            content: zod_1.z.string().min(2).max(50000).optional(),
            privacy: zod_1.z.coerce.number().pipe(zod_1.z.union([zod_1.z.literal(enum_1.PrivacyEnum.FRIENDS), zod_1.z.literal(enum_1.PrivacyEnum.PUBLIC), zod_1.z.literal(enum_1.PrivacyEnum.ONLY_ME)])).default(enum_1.PrivacyEnum.PUBLIC)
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
const update = (lang) => {
    return zod_1.z
        .object({
        params: zod_1.z.strictObject({
            postId: utils_1.generalValidationFields.id(lang)
        }),
        body: zod_1.z.strictObject({
            removeAttachments: zod_1.z.array(zod_1.z.string()).min(1).optional(),
            removeMentions: zod_1.z.array(utils_1.generalValidationFields.id(lang)).min(1).optional(),
            mentions: zod_1.z.array(utils_1.generalValidationFields.id(lang)).min(1).max(5).optional(),
            allowShare: zod_1.z.stringbool({ truthy: ['true'], falsy: ['false'] }).default(true).optional(),
            content: zod_1.z.string().min(2).max(50000).optional(),
            privacy: zod_1.z.coerce.number().pipe(zod_1.z.union([zod_1.z.literal(enum_1.PrivacyEnum.FRIENDS), zod_1.z.literal(enum_1.PrivacyEnum.PUBLIC), zod_1.z.literal(enum_1.PrivacyEnum.ONLY_ME)])).default(enum_1.PrivacyEnum.PUBLIC).optional()
        }),
        files: zod_1.z.array(utils_1.generalValidationFields.file(lang)).max(10).optional(),
    })
        .superRefine((data, ctx) => {
        if (data.body.mentions?.length) {
            data.body.mentions = [...new Set(data.body.mentions)];
        }
        if (data.body.removeAttachments?.length) {
            data.body.removeAttachments = [...new Set(data.body.removeAttachments)];
        }
        if (data.body.removeMentions?.length) {
            data.body.removeMentions = [...new Set(data.body.removeMentions)];
        }
    });
};
exports.update = update;
const postIdParam = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.object({
            postId: utils_1.generalValidationFields.id(lang),
        }),
    });
};
exports.postIdParam = postIdParam;
const share = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.object({
            postId: utils_1.generalValidationFields.id(lang),
        }),
        body: zod_1.z.object({
            content: zod_1.z.string().min(5).max(500000).optional(),
        }).optional(),
    });
};
exports.share = share;
const deletePost = (lang) => {
    return zod_1.z.object({
        params: zod_1.z.strictObject({
            postId: utils_1.generalValidationFields.id(lang),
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
exports.deletePost = deletePost;
const GQLGetPost = (lang) => {
    return zod_1.z.strictObject({
        postId: utils_1.generalValidationFields.id(lang),
    });
};
exports.GQLGetPost = GQLGetPost;
const GQLListPosts = (lang) => {
    return zod_1.z.strictObject({
        page: zod_1.z.number().int().min(1).default(1),
        limit: zod_1.z.number().int().min(1).max(100).default(10),
        search: zod_1.z.string().trim().min(1).optional(),
    });
};
exports.GQLListPosts = GQLListPosts;
const GQLCreatePost = (lang) => {
    return zod_1.z.strictObject({
        content: zod_1.z.string().trim().min(1).max(5000).optional(),
        allowShare: zod_1.z.boolean().default(true),
        privacy: zod_1.z.nativeEnum(enum_1.PrivacyEnum).default(enum_1.PrivacyEnum.PUBLIC),
        mentions: zod_1.z.array(utils_1.generalValidationFields.id(lang)).optional(),
        files: zod_1.z.array(zod_1.z.any()).max(10).optional(),
    }).refine((data) => Boolean(data.content?.trim()) || Boolean(data.files?.length), {
        message: lang === enum_1.LanguageEnum.AR
            ? "يجب أن يحتوي المنشور على نص أو مرفقات على الأقل"
            : "Post must contain either content or attachments",
        path: ["content"],
    });
};
exports.GQLCreatePost = GQLCreatePost;
const GQLUpdatePost = (lang) => {
    return zod_1.z.strictObject({
        postId: utils_1.generalValidationFields.id(lang),
        content: zod_1.z.string().trim().min(1).max(5000).optional(),
        allowShare: zod_1.z.boolean().optional(),
        privacy: zod_1.z.nativeEnum(enum_1.PrivacyEnum).optional(),
        mentions: zod_1.z.array(utils_1.generalValidationFields.id(lang)).optional(),
        removeMentions: zod_1.z.array(utils_1.generalValidationFields.id(lang)).optional(),
        removeAttachments: zod_1.z.array(zod_1.z.string().trim().min(1)).optional(),
        files: zod_1.z.array(zod_1.z.any()).max(10).optional(),
    });
};
exports.GQLUpdatePost = GQLUpdatePost;
const ReactOnPost = (lang) => {
    return zod_1.z.strictObject({
        postId: utils_1.generalValidationFields.id(lang),
        reaction: zod_1.z.nativeEnum(enum_1.ReactionEnum).default(enum_1.ReactionEnum.LIKE),
    });
};
exports.ReactOnPost = ReactOnPost;
const GQLDeletePost = (lang) => {
    return zod_1.z.strictObject({
        postId: utils_1.generalValidationFields.id(lang),
        force: zod_1.z.boolean().default(false).optional(),
    });
};
exports.GQLDeletePost = GQLDeletePost;
const GQLSharePost = (lang) => {
    return zod_1.z.strictObject({
        postId: utils_1.generalValidationFields.id(lang),
        content: zod_1.z.string().trim().min(1).max(5000).optional(),
    });
};
exports.GQLSharePost = GQLSharePost;
