"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatGateway = exports.ChatGateway = void 0;
const chat_events_1 = require("./chat.events");
class ChatGateway {
    chatEvents;
    constructor() {
        this.chatEvents = chat_events_1.chatEvents;
    }
    registerEvents = (socket, io) => {
        socket.on("sendMessage", (data) => { this.chatEvents.sendMessage(data, socket, io); });
        socket.on("sendGroupMessage", (data) => { this.chatEvents.sendGroupMessage(data, socket, io); });
        socket.on("join_room", (data) => { this.chatEvents.join_room(data, socket, io); });
    };
}
exports.ChatGateway = ChatGateway;
exports.chatGateway = new ChatGateway();
