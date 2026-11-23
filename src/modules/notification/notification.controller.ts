import { Router, Request, Response, NextFunction } from "express";
import { authentication, responceFormatter, validation } from "../../middleware";
import { notificationService } from "./notification.services";
import { INotification, IPagination, IResponse } from "../../common/interface";
import { HUser } from "../../DB/module";

import * as validator from "./notification.validation";

const router = Router({ caseSensitive: true, strict: true });

// get list of notifications
router.get(
  "/",
  authentication(),
  responceFormatter(
    async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPagination<INotification>>> => {
      const data = await notificationService.listNotifications(req.user as HUser);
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
    await notificationService.markAsRead(req.user as HUser, req.validate.params.notificationId);
  }),
);

// mark all notifications as read
router.patch(
  "/read-all",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    await notificationService.markAllAsRead(req.user as HUser);
  }),
);

export default router;
