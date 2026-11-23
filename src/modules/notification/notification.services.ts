import { NotFoundException } from "../../common/exception";
import { INotification, IPagination } from "../../common/interface";
import { NotificationRepository, UserRepository } from "../../common/repository";
import { HUser } from "../../DB/module";

export class NotificationService {
  private userRepository: UserRepository;
  private notificationRepository: NotificationRepository;
  private notificationService: NotificationService;
  constructor() {
    this.userRepository = new UserRepository();
    this.notificationRepository = new NotificationRepository();
    this.notificationService = notificationService;
  }

  async listNotifications(user: HUser, page: number = 1, limit: number = 20): Promise<IPagination<INotification>> {
    const notifications = await this.notificationRepository.paginate({
      filter: { recipient_id: user._id },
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
}

export const notificationService = new NotificationService();
