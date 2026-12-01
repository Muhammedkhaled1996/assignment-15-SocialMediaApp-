"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationServiceController = exports.NotificationService = void 0;
const exception_1 = require("../../common/exception");
const repository_1 = require("../../common/repository");
class NotificationService {
    userRepository;
    notificationRepository;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.notificationRepository = new repository_1.NotificationRepository();
    }
    async listNotifications(user, { page = 1, limit = 20, is_read } = {}) {
        const filter = { recipient_id: user._id };
        if (typeof is_read === "boolean") {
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
    async deleteNotification(user, notificationId) {
        const deleted = await this.notificationRepository.findOneAndDelete({
            filter: {
                _id: notificationId,
                recipient_id: user._id,
            },
        });
        if (!deleted) {
            throw new exception_1.NotFoundException("Notification not found");
        }
        return { message: "Notification deleted successfully" };
    }
    async deleteAllNotifications(user) {
        await this.notificationRepository.deleteMany({
            filter: { recipient_id: user._id },
        });
        return { message: "All notifications deleted successfully" };
    }
    async deleteByTargetIds(targetIds) {
        if (!targetIds.length)
            return;
        await this.notificationRepository.deleteMany({
            filter: {
                targetId: { $in: targetIds },
            },
        });
    }
}
exports.NotificationService = NotificationService;
exports.notificationServiceController = new NotificationService();
