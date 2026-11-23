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
