"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = exports.NotificationService = void 0;
const firebase_admin_1 = require("firebase-admin");
const messaging_1 = require("firebase-admin/messaging");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const cache_service_1 = require("./cache.service");
const repository_1 = require("../repository");
class NotificationService {
    cacheService;
    notificationRepository;
    client;
    constructor() {
        this.client = (0, firebase_admin_1.initializeApp)({
            credential: (0, firebase_admin_1.cert)(JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.resolve)(`./src/config/soical-media-app-30ca0-firebase-adminsdk-fbsvc-2ee8e74e2f.json`)))),
        });
        this.cacheService = cache_service_1.cacheService;
        this.notificationRepository = new repository_1.NotificationRepository();
    }
    key({ userId }) {
        return `user:FCM:${userId}`;
    }
    async addFCM({ userId, FCMToken }) {
        return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCMToken });
    }
    async removeFCM({ userId, FCMToken }) {
        return await this.cacheService.sRem({ key: this.key({ userId }), value: FCMToken });
    }
    async getFCMs({ userId }) {
        return await this.cacheService.sMembers({ key: this.key({ userId }) });
    }
    async hasFCMs({ userId }) {
        return await this.cacheService.sCard({ key: this.key({ userId }) });
    }
    async removeFCMUser({ userId }) {
        return await this.cacheService.del({ key: this.key({ userId }) });
    }
    async sendNotification({ token, notification, }) {
        return await (0, messaging_1.getMessaging)(this.client).send({
            token,
            notification,
        });
    }
    async sendNotifications({ tokens, notification, }) {
        return await Promise.allSettled(tokens.map((token) => this.sendNotification({ token, notification })));
    }
    async notifyUser({ recipientId, senderId, targetId, type, title, body, }) {
        await this.notificationRepository.createOne({
            data: {
                recipient_id: recipientId,
                sender_id: senderId,
                target_id: targetId,
                type,
            },
        });
        const tokens = await this.getFCMs({ userId: recipientId.toString() });
        if (tokens && tokens.length > 0) {
            await this.sendNotifications({
                tokens,
                notification: { title, body },
            });
        }
    }
}
exports.NotificationService = NotificationService;
exports.notificationService = new NotificationService();
