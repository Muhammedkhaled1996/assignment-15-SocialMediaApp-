import { Server } from "socket.io";
import { ISocketAuth } from "../../../common/interface/auth.interface";
import { BadRequestException } from "../../../common/exception";
import { userService, UserService } from "../users.services";

export class UserEvents {
    private userService: UserService
    constructor() {
        this.userService = userService
    }

    profile = async (data: any, socket: ISocketAuth, io: Server) => {
        try {
            console.log(socket.data.user);
            const profileData = await this.userService.Profile(socket.data.user)
            socket.emit("profile", profileData)
        } catch (error) {
            socket.emit("custom_error", error)
        }
    }
}

export const userEvents = new UserEvents()