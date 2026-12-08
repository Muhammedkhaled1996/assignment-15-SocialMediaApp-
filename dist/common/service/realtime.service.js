"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.realtimeServer = exports.RealtimeService = void 0;
const cache_service_1 = require("./cache.service");
class RealtimeService {
    cacheService;
    constructor() {
        this.cacheService = cache_service_1.cacheService;
    }
    key({ userId }) {
        return `user:Socket:${userId}`;
    }
    async addSocket({ userId, socketToken }) {
        return await this.cacheService.sAdd({ key: this.key({ userId }), value: socketToken });
    }
    async removeSocket({ userId, socketToken }) {
        return await this.cacheService.sRem({ key: this.key({ userId }), value: socketToken });
    }
    async getSockets({ userId }) {
        return await this.cacheService.sMembers({ key: this.key({ userId }) });
    }
    async hasSockets({ userId }) {
        return await this.cacheService.sCard({ key: this.key({ userId }) });
    }
    async removeSocketUser({ userId }) {
        return await this.cacheService.del({ key: this.key({ userId }) });
    }
}
exports.RealtimeService = RealtimeService;
exports.realtimeServer = new RealtimeService();
