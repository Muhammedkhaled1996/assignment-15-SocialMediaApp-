"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatEvents = exports.ChatEvents = void 0;
const chat_service_1 = require("../chat.service");
const service_1 = require("../../../common/service");
class ChatEvents {
    chatService;
    realtimeService;
    constructor() {
        this.chatService = chat_service_1.chatService;
        this.realtimeService = service_1.realtimeServer;
    }
    sendMessage = async ({ content, sendTo }, socket, io) => {
        try {
            const result = await this.chatService.sendMessage({ content, sendTo }, socket.data.user);
            const senderIds = await this.realtimeService.getSockets({ userId: socket.data.user._id });
            const receiverIds = await this.realtimeService.getSockets({ userId: sendTo });
            if (senderIds?.length) {
                io.to(senderIds).emit("successMessage", { content, sendTo });
            }
            if (receiverIds?.length) {
                io.to(receiverIds).emit("newMessage", { content, from: socket.data.user });
            }
        }
        catch (error) {
            socket.emit("custom_error", error);
        }
    };
    sendGroupMessage = async ({ content, groupId }, socket, io) => {
        try {
            await this.chatService.sendGroupMessage({ content, groupId }, socket.data.user);
            socket.to(groupId).emit("newMessage", { content, from: socket.data.user, groupId });
        }
        catch (error) {
            socket.emit("custom_error", error);
        }
    };
    join_room = async ({ roomId }, socket, io) => {
        try {
            await this.chatService.join_room(roomId, socket.data.user);
            socket.join(roomId);
            console.log("👌");
        }
        catch (error) {
            socket.emit("custom_error", error);
        }
    };
}
exports.ChatEvents = ChatEvents;
exports.chatEvents = new ChatEvents();
