import { ZodNumber, ZodBoolean } from "zod";
import { $ZodNumberParams, $ZodBooleanParams } from "zod/v4/core";
import { NotFoundException } from "../../common/exception";
import { INotification, IPagination } from "../../common/interface";
import { NotificationRepository, UserRepository } from "../../common/repository";
import { HUser } from "../../DB/module";
import { Types } from "mongoose";

export class NotificationService {
  private userRepository: UserRepository;
  private notificationRepository: NotificationRepository;
  constructor() {
    this.userRepository = new UserRepository();
    this.notificationRepository = new NotificationRepository();
  }

  async listNotifications(
    user: HUser,
    { page = 1, limit = 20, is_read }: { page?: number; limit?: number; is_read?: boolean } = {},
  ): Promise<IPagination<INotification>> {
    const filter: Record<string, any> = { recipient_id: user._id };

    if (typeof is_read === "boolean") {
      // لو is_read = true هات اللي ليها تاريخ قراءة، ولو false هات اللي ملهاش تاريخ قراءة
      filter.is_read = is_read ? { $exists: true, $ne: null } : { $exists: false };
    }

    const notifications = await this.notificationRepository.paginate({
      filter,
      options: {
        sort: { createdAt: -1 },
        populate: {
          path: "sender_id",
          select: "_id firstName lastName userName image",
        },
      },
      page,
      limit,
    });

    return notifications;
  }

  async markAsRead(user: HUser, notificationId: string): Promise<void> {
    const result = await this.notificationRepository.updateOne({
      filter: {
        _id: notificationId,
        recipient_id: user._id,
      },
      data: {
        is_read: Date.now(),
      },
    });

    if (result.matchedCount === 0) {
      throw new NotFoundException("Notification not found");
    }

    return;
  }

  async markAllAsRead(user: HUser): Promise<void> {
    await this.notificationRepository.updateMany({
      filter: {
        recipient_id: user._id,
        is_read: { $exists: false },
      },
      data: {
        is_read: Date.now(),
      },
    });

    return;
  }

  // حذف إشعار واحد يدوياً
  async deleteNotification(user: HUser, notificationId: string): Promise<{ message: string }> {
    const deleted = await this.notificationRepository.findOneAndDelete({
      filter: {
        _id: notificationId,
        recipient_id: user._id,
      },
    });

    if (!deleted) {
      throw new NotFoundException("Notification not found");
    }

    return { message: "Notification deleted successfully" };
  }

  // (اختياري) حذف جميع إشعارات المستخدم دفعة واحدة
  async deleteAllNotifications(user: HUser): Promise<{ message: string }> {
    await this.notificationRepository.deleteMany({
      filter: { recipient_id: user._id },
    });

    return { message: "All notifications deleted successfully" };
  }


  // حذف الإشعارات المرتبطة بأهداف معينة (مثل حذف كومنت أو بوست)
  async deleteByTargetIds(targetIds: Types.ObjectId[]): Promise<void> {
    if (!targetIds.length) return;

    await this.notificationRepository.deleteMany({
      filter: {
        targetId: { $in: targetIds },
      },
    });
  }
}

export const notificationServiceController = new NotificationService();
