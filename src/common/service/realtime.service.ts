import { cacheService, CacheService } from "./cache.service";
import { UserIdType } from "./notification.service";

export class RealtimeService {
  private cacheService: CacheService;
  constructor() {
    this.cacheService = cacheService;
  }

  key({ userId }: { userId: UserIdType }) {
    return `user:Socket:${userId}`;
  }

  async addSocket({ userId, socketToken }: { userId: UserIdType; socketToken: string }) {
    return await this.cacheService.sAdd({ key: this.key({ userId }), value: socketToken });
  }

  async removeSocket({ userId, socketToken }: { userId: UserIdType; socketToken: string }) {
    return await this.cacheService.sRem({ key: this.key({ userId }), value: socketToken });
  }

  async getSockets({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sMembers({ key: this.key({ userId }) });
  }

  async hasSockets({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sCard({ key: this.key({ userId }) });
  }

  async removeSocketUser({ userId }: { userId: UserIdType }) {
    return await this.cacheService.del({ key: this.key({ userId }) });
  }

}

export const realtimeServer = new RealtimeService();
