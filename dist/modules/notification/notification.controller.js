"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../middleware");
const notification_services_1 = require("./notification.services");
const validator = __importStar(require("./notification.validation"));
const router = (0, express_1.Router)({ caseSensitive: true, strict: true });
router.get("/", (0, middleware_1.authentication)(), (0, middleware_1.responceFormatter)(async (req, res, next) => {
    const data = await notification_services_1.notificationService.listNotifications(req.user);
    return { data };
}));
router.patch("/:notificationId/read", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validator.markAsRead), (0, middleware_1.responceFormatter)(async (req, res, next) => {
    await notification_services_1.notificationService.markAsRead(req.user, req.validate.params.notificationId);
}));
router.patch("/read-all", (0, middleware_1.authentication)(), (0, middleware_1.responceFormatter)(async (req, res, next) => {
    await notification_services_1.notificationService.markAllAsRead(req.user);
}));
exports.default = router;
