"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userEvents = exports.UserEvents = void 0;
const users_services_1 = require("../users.services");
class UserEvents {
    userService;
    constructor() {
        this.userService = users_services_1.userService;
    }
    profile = async (data, socket, io) => {
        try {
            console.log(socket.data.user);
            const profileData = await this.userService.Profile(socket.data.user);
            socket.emit("profile", profileData);
        }
        catch (error) {
            socket.emit("custom_error", error);
        }
    };
}
exports.UserEvents = UserEvents;
exports.userEvents = new UserEvents();
