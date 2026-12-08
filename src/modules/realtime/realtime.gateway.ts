import { Server, Socket } from "socket.io";
import { ISocketAuth } from "../../common/interface/auth.interface";
import { UnauthorizedException } from "../../common/exception";
import { realtimeServer, RealtimeService, TokenSecurityService, tokenSecurityService } from "../../common/service";
import { Server as httpServerType } from 'node:http'
import { userGateway, UserGateway } from "../users";
import { chatGateway, ChatGateway } from "../chat";

export class RealtimeGateway {
    private io!: Server
    private tokenSecurityService: TokenSecurityService
    private realtimeService: RealtimeService
    private userGateWay: UserGateway
    private chatGateway: ChatGateway
    constructor() {
        this.tokenSecurityService = tokenSecurityService
        this.realtimeService = realtimeServer
        this.userGateWay = userGateway
        this.chatGateway = chatGateway
    }

    authentication = async (socket: Socket, next: Function) => {
        try {
            const authorization = socket.handshake?.auth?.authorization ?? socket.handshake?.headers?.authorization
            if (!authorization) {
                throw new UnauthorizedException()
            }
            socket.data = await this.tokenSecurityService.decodeToken({ authorization: `Berar ${authorization}` })
            await this.realtimeService.addSocket({ userId: socket.data.user._id, socketToken: socket.id })
            next()
        } catch (error) {
            next(error)
        }
    }

    disconnect = async (socket: ISocketAuth) => {
        await this.realtimeService.removeSocket({ userId: socket.data.user._id, socketToken: socket.id })
        const connectedSockets = await this.realtimeService.getSockets({ userId: socket.data.user._id }) || []

        if (!connectedSockets?.length) {
            this.io.emit("offline", { userId: socket.data.user._id })
        }
    }

    initializeTo(httpServer: httpServerType) {
        this.io = new Server(httpServer, { cors: { origin: "*" } })

        this.io.use(this.authentication)

        this.io.on("connection", async (socket: ISocketAuth) => {

            this.userGateWay.registerEvents(socket, this.io)
            this.chatGateway.registerEvents(socket, this.io)

            socket.on("disconnect", async () => await this.disconnect(socket))

        })

    }
}

export const realtimeGateway = new RealtimeGateway()