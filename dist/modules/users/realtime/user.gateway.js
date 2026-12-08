"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userGateway = exports.UserGateway = void 0;
const user_events_1 = require("./user.events");
class UserGateway {
    userEvents;
    constructor() {
        this.userEvents = user_events_1.userEvents;
    }
    registerEvents = (socket, io) => {
        socket.on("profile", (data) => { this.userEvents.profile(data, socket, io); });
    };
}
exports.UserGateway = UserGateway;
exports.userGateway = new UserGateway();
