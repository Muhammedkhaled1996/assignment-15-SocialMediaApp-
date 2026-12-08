import { Server } from "socket.io";
import { ISocketAuth } from "../../../common/interface/auth.interface";
import { chatEvents, ChatEvents } from "./chat.events";

export class ChatGateway {
    private chatEvents: ChatEvents
    constructor() {
        this.chatEvents = chatEvents
    }

    registerEvents = (socket: ISocketAuth, io: Server) => {
        socket.on("sendMessage", (data) => { this.chatEvents.sendMessage(data, socket, io) })
        socket.on("sendGroupMessage", (data) => { this.chatEvents.sendGroupMessage(data, socket, io) })
        socket.on("join_room", (data) => { this.chatEvents.join_room(data, socket, io) })
    }

}

export const chatGateway = new ChatGateway()