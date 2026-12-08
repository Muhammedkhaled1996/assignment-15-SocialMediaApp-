import { z } from "zod";
import { LanguageEnum, PrivacyEnum, ReactionEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";
import { search } from "../users/user.validation";

export const list = (lang: LanguageEnum) => {
  return z
    .object({
      query: z.strictObject({
        page: z.coerce.number().min(1),
        limit: z.coerce.number().min(1),
        search: z.string().optional()

      }),
    })
};

export const react = (lang: LanguageEnum) => {
  return z
    .object({
      params: z.strictObject({
        postId: generalValidationFields.id(lang),
      }),
      body: z.strictObject({
        reaction: z.enum(ReactionEnum).default(ReactionEnum.LIKE),
      }),
    })
};

export const create = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({

        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        allowShare: z.stringbool({ truthy: ['true'], falsy: ['false'] }).default(true),
        content: z.string().min(2).max(50000).optional(),
        privacy: z.coerce.number().pipe(z.union([z.literal(PrivacyEnum.FRIENDS), z.literal(PrivacyEnum.PUBLIC), z.literal(PrivacyEnum.ONLY_ME)])).default(PrivacyEnum.PUBLIC)

      }),
      files: z.array(generalValidationFields.file(lang)).max(10).optional(),
    })
    .superRefine((data, ctx) => {
      const hasContent = Boolean(data.body?.content?.trim());
      const hasFiles = Boolean(data.files && data.files.length > 0);

      if (!hasContent && !hasFiles) {
        ctx.addIssue({
          code: "custom",
          message:
            lang === LanguageEnum.EN ? "Missing post content or attachments" : "يجب إدخال محتوى للمنشور أو إرفاق ملفات",
          path: ["body", "content"],
        });
      }

      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)]
      }

    });
};

export const update = (lang: LanguageEnum) => {
  return z
    .object({
      params: z.strictObject({
        postId: generalValidationFields.id(lang)
      }),
      body: z.strictObject({

        removeAttachments: z.array(z.string()).min(1).optional(),
        removeMentions: z.array(generalValidationFields.id(lang)).min(1).optional(),
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        allowShare: z.stringbool({ truthy: ['true'], falsy: ['false'] }).default(true).optional(),
        content: z.string().min(2).max(50000).optional(),
        privacy: z.coerce.number().pipe(z.union([z.literal(PrivacyEnum.FRIENDS), z.literal(PrivacyEnum.PUBLIC), z.literal(PrivacyEnum.ONLY_ME)])).default(PrivacyEnum.PUBLIC).optional()

      }),
      files: z.array(generalValidationFields.file(lang)).max(10).optional(),
    })
    .superRefine((data, ctx) => {

      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)]
      }
      if (data.body.removeAttachments?.length) {
        data.body.removeAttachments = [...new Set(data.body.removeAttachments)]
      }
      if (data.body.removeMentions?.length) {
        data.body.removeMentions = [...new Set(data.body.removeMentions)]
      }

    });
};

export const postIdParam = (lang: LanguageEnum) => {
  return z.object({
    params: z.object({
      postId: generalValidationFields.id(lang),
    }),
  })
};

export const share = (lang: LanguageEnum) => {
  return z.object({
    params: z.object({
      postId: generalValidationFields.id(lang),
    }),
    body: z.object({
      content: z.string().min(5).max(500000).optional(),
    }).optional(),
  })
};

export const deletePost = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.id(lang),
    }),
    query: z
      .strictObject({
        force: z
          .enum(["true", "false"])
          .transform((val) => val === "true")
          .optional(),
      })
      .optional(),
  });
};

// GQL validation
// 1. Get Single Post
export const GQLGetPost = (lang: LanguageEnum) => {
  return z.strictObject({
    postId: generalValidationFields.id(lang),
  });
};

// 2. List Posts (Pagination & Search)
export const GQLListPosts = (lang: LanguageEnum) => {
  return z.strictObject({
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(100).default(10),
    search: z.string().trim().min(1).optional(),
  });
};

// 3. Create Post
export const GQLCreatePost = (lang: LanguageEnum) => {
  return z.strictObject({
    content: z.string().trim().min(1).max(5000).optional(),
    allowShare: z.boolean().default(true),
    privacy: z.nativeEnum(PrivacyEnum).default(PrivacyEnum.PUBLIC),
    mentions: z.array(generalValidationFields.id(lang)).optional(),
    // في حال تمرير ملفات أو روابط مرفقات:
    files: z.array(z.any()).max(10).optional(),
  }).refine(
    (data) => Boolean(data.content?.trim()) || Boolean(data.files?.length),
    {
      message: lang === LanguageEnum.AR
        ? "يجب أن يحتوي المنشور على نص أو مرفقات على الأقل"
        : "Post must contain either content or attachments",
      path: ["content"],
    }
  );
};

// 4. Update Post
export const GQLUpdatePost = (lang: LanguageEnum) => {
  return z.strictObject({
    postId: generalValidationFields.id(lang),
    content: z.string().trim().min(1).max(5000).optional(),
    allowShare: z.boolean().optional(),
    privacy: z.nativeEnum(PrivacyEnum).optional(),
    mentions: z.array(generalValidationFields.id(lang)).optional(),
    removeMentions: z.array(generalValidationFields.id(lang)).optional(),
    removeAttachments: z.array(z.string().trim().min(1)).optional(),
    files: z.array(z.any()).max(10).optional(),
  });
};

// 5. React On Post
export const ReactOnPost = (lang: LanguageEnum) => {
  return z.strictObject({
    postId: generalValidationFields.id(lang),
    reaction: z.nativeEnum(ReactionEnum).default(ReactionEnum.LIKE),
  });
};

// 6. Delete Post (Soft & Hard)
export const GQLDeletePost = (lang: LanguageEnum) => {
  return z.strictObject({
    postId: generalValidationFields.id(lang),
    force: z.boolean().default(false).optional(),
  });
};

// 7. Share Post
export const GQLSharePost = (lang: LanguageEnum) => {
  return z.strictObject({
    postId: generalValidationFields.id(lang),
    content: z.string().trim().min(1).max(5000).optional(),
  });
};