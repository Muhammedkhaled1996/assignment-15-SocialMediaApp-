import { z } from "zod";
import { LanguageEnum, PrivacyEnum, ReactionEnum } from "../../common/enum";
import { fileValidation, generalValidationFields } from "../../common/utils";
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

export const create = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        content: z.string().min(2).max(50000).optional(),
        postId: generalValidationFields.id(lang),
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

export const reply = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        content: z.string().min(2).max(50000).optional(),
        postId: generalValidationFields.id(lang),
        commentId: generalValidationFields.id(lang).optional()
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
// 1. Validation للـ Params الخاصة بالكومنت العادي (Soft Delete / Hard Delete)
export const commentIdParam = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.id(lang),
    }),
  });
};

// 2. Validation للـ Params الخاصة بالـ Reply
export const replyIdParam = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      parentCommentId: generalValidationFields.id(lang),
      commentId: generalValidationFields.id(lang),
    }),
  });
};

// 3. Validation لـ Update Comment
export const update = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.id(lang),
    }),
    body: z
      .strictObject({
        content: z.string().min(5).max(50000).optional(),
        mentions: z.array(generalValidationFields.id(lang)).optional(),
        removeMentions: z.array(generalValidationFields.id(lang)).optional(),
        removeAttachments: z.array(z.string()).optional(),
      })
      .superRefine((data, ctx) => {
        if (data.mentions?.length && data.removeMentions?.length) {
          const overlap = data.mentions.filter((id) => data.removeMentions!.includes(id));
          if (overlap.length) {
            ctx.addIssue({
              code: "custom",
              path: ["mentions"],
              message: "Cannot add and remove the same mention in one request",
            });
          }
        }
      }),
    files: z.array(generalValidationFields.file(lang)).max(10).optional(),
  });
};

// 4. Validation لـ Update Reply Comment (إعادة استخدام body و files من update)
export const updateReply = (lang: LanguageEnum) => {
  const baseUpdate = update(lang);
  return z.object({
    params: z.strictObject({
      parentCommentId: generalValidationFields.id(lang),
      commentId: generalValidationFields.id(lang),
    }),
    body: baseUpdate.shape.body,
    files: baseUpdate.shape.files,
  });
};

// 5. Validation لـ React Comment
export const react = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.id(lang),
    }),
    body: z.strictObject({
      reaction: z.nativeEnum(ReactionEnum).default(ReactionEnum.LIKE),
    }),
  });
};

// 6. Validation لـ React Reply Comment (إعادة استخدام body من react)
export const reactReply = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      parentCommentId: generalValidationFields.id(lang),
      commentId: generalValidationFields.id(lang),
    }),
    body: react(lang).shape.body,
  });
};

export const deleteComment = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.id(lang),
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



// ================= GQL Validations =================

export const GQLListComments = (lang: LanguageEnum) => {
  return z.strictObject({
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(100).default(10),
    search: z.string().trim().optional(),
  });
};

export const GQLCreateComment = (lang: LanguageEnum) => {
  return z
    .strictObject({
      postId: generalValidationFields.id(lang),
      content: z.string().trim().min(2).max(50000).optional(),
      mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.content?.trim()) {
        ctx.addIssue({
          code: "custom",
          message:
            lang === LanguageEnum.EN
              ? "Missing comment content"
              : "يجب إدخال محتوى للتعليق",
          path: ["content"],
        });
      }
      if (data.mentions?.length) {
        data.mentions = [...new Set(data.mentions)];
      }
    });
};

export const GQLReplyComment = (lang: LanguageEnum) => {
  return z
    .strictObject({
      postId: generalValidationFields.id(lang),
      commentId: generalValidationFields.id(lang),
      content: z.string().trim().min(2).max(50000).optional(),
      mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.content?.trim()) {
        ctx.addIssue({
          code: "custom",
          message:
            lang === LanguageEnum.EN
              ? "Missing reply content"
              : "يجب إدخال محتوى للرد",
          path: ["content"],
        });
      }
      if (data.mentions?.length) {
        data.mentions = [...new Set(data.mentions)];
      }
    });
};

export const GQLUpdateComment = (lang: LanguageEnum) => {
  return z
    .strictObject({
      commentId: generalValidationFields.id(lang),
      parentCommentId: generalValidationFields.id(lang).optional(),
      content: z.string().trim().min(5).max(50000).optional(),
      mentions: z.array(generalValidationFields.id(lang)).optional(),
      removeMentions: z.array(generalValidationFields.id(lang)).optional(),
      removeAttachments: z.array(z.string()).optional(),
    })
    .superRefine((data, ctx) => {
      if (data.mentions?.length && data.removeMentions?.length) {
        const overlap = data.mentions.filter((id) => data.removeMentions!.includes(id));
        if (overlap.length) {
          ctx.addIssue({
            code: "custom",
            path: ["mentions"],
            message: "Cannot add and remove the same mention in one request",
          });
        }
      }
    });
};

export const GQLReactComment = (lang: LanguageEnum) => {
  return z.strictObject({
    commentId: generalValidationFields.id(lang),
    parentCommentId: generalValidationFields.id(lang).optional(),
    reaction: z.nativeEnum(ReactionEnum).default(ReactionEnum.LIKE),
  });
};

export const GQLDeleteComment = (lang: LanguageEnum) => {
  return z.strictObject({
    commentId: generalValidationFields.id(lang),
    force: z.boolean().default(false),
  });
};