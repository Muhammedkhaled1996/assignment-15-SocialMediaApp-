import { Server } from "socket.io";
import { ISocketAuth } from "../../../common/interface/auth.interface";
import { chatService, ChatService } from "../chat.service";
import { realtimeServer, RealtimeService } from "../../../common/service";

export class ChatEvents {
    private chatService: ChatService
    private readonly realtimeService: RealtimeService
    constructor() {
        this.chatService = chatService
        this.realtimeService = realtimeServer
    }

    sendMessage = async (
        { content, sendTo }: { content: string, sendTo: string },
        socket: ISocketAuth, io: Server
    ) => {
        try {
            const result = await this.chatService.sendMessage({ content, sendTo }, socket.data.user)
            const senderIds = await this.realtimeService.getSockets({ userId: socket.data.user._id })
            const receiverIds = await this.realtimeService.getSockets({ userId: sendTo })

            if (senderIds?.length) {
                io.to(senderIds).emit("successMessage", { content, sendTo })
            }

            if (receiverIds?.length) {
                io.to(receiverIds).emit("newMessage", { content, from: socket.data.user })
            }

        } catch (error) {
            socket.emit("custom_error", error)
        }
    }

    sendGroupMessage = async (
        { content, groupId }: { content: string, groupId: string },
        socket: ISocketAuth, io: Server
    ) => {
        try {
            await this.chatService.sendGroupMessage({ content, groupId }, socket.data.user)
            socket.to(groupId).emit("newMessage", { content, from: socket.data.user, groupId })
        } catch (error) {
            socket.emit("custom_error", error)
        }
    }

    join_room = async (
        { roomId }: { roomId: string },
        socket: ISocketAuth, io: Server
    ) => {
        try {
            await this.chatService.join_room(roomId, socket.data.user)
            socket.join(roomId)
            console.log("👌");

        } catch (error) {
            socket.emit("custom_error", error)
        }
    }


}

export const chatEvents = new ChatEvents()