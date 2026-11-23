import { App, cert, initializeApp } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cacheService, CacheService } from "./cache.service";
import mongoose from "mongoose";
import { NotificationsTypesEnum } from "../enum/notificationTypes.enum";
import { NotificationRepository } from "../repository";

export type UserIdType = mongoose.Types.ObjectId | string;
export class NotificationService {
  private cacheService: CacheService;
  private notificationRepository: NotificationRepository;

  private client: App;
  constructor() {
    this.client = initializeApp({
      credential: cert(
        JSON.parse(
          readFileSync(
            resolve(`./src/config/soical-media-app-30ca0-firebase-adminsdk-fbsvc-2ee8e74e2f.json`),
          ) as unknown as string,
        ),
      ),
    });
    this.cacheService = cacheService;
    this.notificationRepository = new NotificationRepository();
  }

  key({ userId }: { userId: UserIdType }) {
    return `user:FCM:${userId}`;
  }

  async addFCM({ userId, FCMToken }: { userId: UserIdType; FCMToken: string }) {
    return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCMToken });
  }

  async removeFCM({ userId, FCMToken }: { userId: UserIdType; FCMToken: string }) {
    return await this.cacheService.sRem({ key: this.key({ userId }), value: FCMToken });
  }

  async getFCMs({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sMembers({ key: this.key({ userId }) });
  }

  async hasFCMs({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sCard({ key: this.key({ userId }) });
  }

  async removeFCMUser({ userId }: { userId: UserIdType }) {
    return await this.cacheService.del({ key: this.key({ userId }) });
  }

  async sendNotification({
    token,
    notification,
  }: {
    token: string;
    notification: { title: string; body: string; imageUrl?: string };
  }) {
    return await getMessaging(this.client).send({
      token,
      notification,
    });
  }

  async sendNotifications({
    tokens,
    notification,
  }: {
    tokens: string[];
    notification: { title: string; body: string; imageUrl?: string };
  }) {
    return await Promise.allSettled(tokens.map((token) => this.sendNotification({ token, notification })));
  }

  // داخل NotificationService
  async notifyUser({
    recipientId,
    senderId,
    targetId,
    type,
    title,
    body,
  }: {
    recipientId: mongoose.Types.ObjectId;
    senderId: mongoose.Types.ObjectId;
    targetId: mongoose.Types.ObjectId;
    type: NotificationsTypesEnum;
    title: string;
    body: string;
  }) {
    // 1. الحفظ في الداتابيز
    await this.notificationRepository.createOne({
      data: {
        recipient_id: recipientId,
        sender_id: senderId,
        target_id: targetId,
        type,
      },
    });

    // 2. الإرسال عبر FCM
    const tokens = await this.getFCMs({ userId: recipientId.toString() });
    if (tokens && tokens.length > 0) {
      await this.sendNotifications({
        tokens,
        notification: { title, body },
      });
    }
  }
}

export const notificationService = new NotificationService();
