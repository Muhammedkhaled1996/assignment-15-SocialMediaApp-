"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = exports.NotificationService = void 0;
const exception_1 = require("../../common/exception");
const repository_1 = require("../../common/repository");
class NotificationService {
    userRepository;
    notificationRepository;
    notificationService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.notificationRepository = new repository_1.NotificationRepository();
        this.notificationService = exports.notificationService;
    }
    async listNotifications(user, page = 1, limit = 20) {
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
    async markAsRead(user, notificationId) {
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
            throw new exception_1.NotFoundException("Notification not found");
        }
        return;
    }
    async markAllAsRead(user) {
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
exports.NotificationService = NotificationService;
exports.notificationService = new NotificationService();
