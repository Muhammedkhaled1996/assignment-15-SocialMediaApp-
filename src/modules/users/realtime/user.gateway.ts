import { Server } from "socket.io";
import { ISocketAuth } from "../../../common/interface/auth.interface";
import { userEvents, UserEvents } from "./user.events";

export class UserGateway {
    private userEvents: UserEvents
    constructor() {
        this.userEvents = userEvents
    }

    registerEvents = (socket: ISocketAuth, io: Server) => {
        socket.on("profile", (data) => { this.userEvents.profile(data, socket, io) })
    }
    
}

export const userGateway = new UserGateway()