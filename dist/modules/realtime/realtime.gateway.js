"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.realtimeGateway = exports.RealtimeGateway = void 0;
const socket_io_1 = require("socket.io");
const exception_1 = require("../../common/exception");
const service_1 = require("../../common/service");
const users_1 = require("../users");
const chat_1 = require("../chat");
class RealtimeGateway {
    io;
    tokenSecurityService;
    realtimeService;
    userGateWay;
    chatGateway;
    constructor() {
        this.tokenSecurityService = service_1.tokenSecurityService;
        this.realtimeService = service_1.realtimeServer;
        this.userGateWay = users_1.userGateway;
        this.chatGateway = chat_1.chatGateway;
    }
    authentication = async (socket, next) => {
        try {
            const authorization = socket.handshake?.auth?.authorization ?? socket.handshake?.headers?.authorization;
            if (!authorization) {
                throw new exception_1.UnauthorizedException();
            }
            socket.data = await this.tokenSecurityService.decodeToken({ authorization: `Berar ${authorization}` });
            await this.realtimeService.addSocket({ userId: socket.data.user._id, socketToken: socket.id });
            next();
        }
        catch (error) {
            next(error);
        }
    };
    disconnect = async (socket) => {
        await this.realtimeService.removeSocket({ userId: socket.data.user._id, socketToken: socket.id });
        const connectedSockets = await this.realtimeService.getSockets({ userId: socket.data.user._id }) || [];
        if (!connectedSockets?.length) {
            this.io.emit("offline", { userId: socket.data.user._id });
        }
    };
    initializeTo(httpServer) {
        this.io = new socket_io_1.Server(httpServer, { cors: { origin: "*" } });
        this.io.use(this.authentication);
        this.io.on("connection", async (socket) => {
            this.userGateWay.registerEvents(socket, this.io);
            this.chatGateway.registerEvents(socket, this.io);
            socket.on("disconnect", async () => await this.disconnect(socket));
        });
    }
}
exports.RealtimeGateway = RealtimeGateway;
exports.realtimeGateway = new RealtimeGateway();
