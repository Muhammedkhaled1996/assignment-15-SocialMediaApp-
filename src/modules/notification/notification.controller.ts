import { Router, Request, Response, NextFunction } from "express";
import { authentication, responceFormatter, validation } from "../../middleware";
import { INotification, IPagination, IResponse } from "../../common/interface";
import { HUser } from "../../DB/module";
import * as validators from './notification.validation'

import * as validator from "./notification.validation";
import { boolean, number } from "zod";
import { notificationServiceController } from "./notification.services";

const router = Router({ caseSensitive: true, strict: true });

// get list of notifications
router.get(
  "/",
  authentication(),
  validation(validators.listNotifications), // (اختياري لو تستخدم validation middleware)
  responceFormatter(
    async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPagination<INotification>>> => {
      const query = req.validate?.query ?? req.query;

      const page = query.page ? Number(query.page) : 1;
      const limit = query.limit ? Number(query.limit) : 20;
      const is_read =
        query.is_read === "false" || query.is_read === false
          ? false
          : query.is_read === "true" || query.is_read === true
            ? true
            : undefined;

      const data = await notificationServiceController.listNotifications(req.user as HUser, {
        page,
        limit,
        ...(is_read !== undefined ? { is_read } : {}),
      });

      return { data };
    },
  ),
);

// mark single notification as read
router.patch(
  "/:notificationId/read",
  authentication(),
  validation(validator.markAsRead), // بيتأكد إن notificationId هو ObjectId سليم
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    await notificationServiceController.markAsRead(req.user as HUser, req.validate.params.notificationId);
  }),
);

// mark all notifications as read
router.patch(
  "/read-all",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    await notificationServiceController.markAllAsRead(req.user as HUser);
  }),
);

// Delete single notification
router.delete(
  "/:notificationId",
  authentication(),
  validation(validators.deleteNotification),
  responceFormatter(
    async (req: Request, res: Response, next: NextFunction): Promise<IResponse<{ message: string }>> => {
      const data = await notificationServiceController.deleteNotification(
        req.user as HUser,
        req.validate.params.notificationId,
      );
      return { data };
    },
  ),
);

export default router;
