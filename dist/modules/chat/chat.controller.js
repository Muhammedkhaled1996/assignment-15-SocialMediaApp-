"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../middleware");
const chat_service_1 = require("./chat.service");
const multer_middleware_1 = require("../../middleware/multer.middleware");
const utils_1 = require("../../common/utils");
const enum_1 = require("../../common/enum");
const router = (0, express_1.Router)();
router.get("/", (0, middleware_1.authentication)(), (0, middleware_1.responceFormatter)(async (req, res, next) => {
    const data = await chat_service_1.chatService.getOvoChat(req.query, req.user);
    return { data };
}));
router.get("/group", (0, middleware_1.authentication)(), (0, middleware_1.responceFormatter)(async (req, res, next) => {
    const data = await chat_service_1.chatService.getOvmChat(req.query, req.user);
    return { data };
}));
router.post("/group", (0, middleware_1.authentication)(), (0, multer_middleware_1.uploadMiddleware)({
    upload: (m) => m.single("attachment"),
    validation: utils_1.fileValidation.image,
    isRequired: false,
    storageApproach: enum_1.AttachmentEnum.cloud,
}), (0, middleware_1.responceFormatter)(async (req, res, next) => {
    const data = await chat_service_1.chatService.createChattingGroup(req.user, req.body, req.file);
    return { data, status: 201 };
}));
exports.default = router;
