import { z } from "zod";
import { LanguageEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";

export const markAsRead = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      notificationId: generalValidationFields.id(lang),
    }),
  });
};


export const deleteNotification = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      notificationId: generalValidationFields.id(lang),
    }),
  });
};

export const listNotifications = (lang: LanguageEnum) => {
  return z.object({
    query: z
      .strictObject({
        page: z.coerce.number().int().min(1).default(1).optional(),
        limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
        is_read: z
          .enum(["true", "false"])
          .transform((val) => val === "true")
          .optional(),
      })
      .optional(),
  });
};