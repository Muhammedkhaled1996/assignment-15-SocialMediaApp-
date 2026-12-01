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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authentication_middleware_js_1 = require("../../middleware/authentication.middleware.js");
const users_services_1 = __importDefault(require("./users.services"));
const responce_middleware_js_1 = require("../../middleware/responce.middleware.js");
const multer_middleware_js_1 = require("../../middleware/multer.middleware.js");
const local_multer_js_1 = require("../../common/utils/multer/local.multer.js");
const validation_middleware_js_1 = require("../../middleware/validation.middleware.js");
const validator = __importStar(require("./user.validation.js"));
const attachment_enum_js_1 = require("../../common/enum/attachment.enum.js");
const router = (0, express_1.Router)({ caseSensitive: true, strict: true });
router.get("/", (0, authentication_middleware_js_1.authentication)(), (0, responce_middleware_js_1.responceFormatter)(async (req, res, next) => {
    const data = await users_services_1.default.Profile(req.user);
    return { data };
}));
router.patch("/", (0, authentication_middleware_js_1.authentication)(), (0, validation_middleware_js_1.validation)(validator.update), (0, responce_middleware_js_1.responceFormatter)(async (req, res, next) => {
    const data = await users_services_1.default.update(req.user, req.validate.body);
    return { data };
}));
router.patch("/presigned-url-profile-image", (0, authentication_middleware_js_1.authentication)(), (0, responce_middleware_js_1.responceFormatter)(async (req, res) => {
    const url = await users_services_1.default.preSignedUrl(req.body, req.user);
    return {
        data: url,
    };
}));
router.patch("/cover-images", (0, authentication_middleware_js_1.authentication)(), (0, multer_middleware_js_1.uploadMiddleware)({
    upload: (m) => m.array("images"),
    validation: local_multer_js_1.fileValidation.image,
    storageApproach: attachment_enum_js_1.AttachmentEnum.cloud,
}), (0, responce_middleware_js_1.responceFormatter)(async (req, res) => {
    const account = await users_services_1.default.coverImages(req.files, req.user);
    return {
        data: account,
    };
}));
router.patch("/profile-image", (0, authentication_middleware_js_1.authentication)(), (0, multer_middleware_js_1.uploadMiddleware)({
    upload: (m) => m.single("image"),
    validation: local_multer_js_1.fileValidation.image,
    storageApproach: attachment_enum_js_1.AttachmentEnum.cloud,
}), (0, responce_middleware_js_1.responceFormatter)(async (req, res) => {
    const account = await users_services_1.default.profileImage(req.file, req.user);
    return {
        data: account,
    };
}));
router.post("/toggle-private", (0, authentication_middleware_js_1.authentication)(), (0, responce_middleware_js_1.responceFormatter)(async (req, res, next) => {
    await users_services_1.default.togglePrivate(req.user._id.toString());
}));
router.post("/follow/:id", (0, authentication_middleware_js_1.authentication)(), (0, validation_middleware_js_1.validation)(validator.followUser), (0, responce_middleware_js_1.responceFormatter)(async (req, res, next) => {
    await users_services_1.default.followUser(req.user, req.validate.params.id, req.validate.body?.FCM);
}));
router.post("/unfollow/:id", (0, authentication_middleware_js_1.authentication)(), (0, validation_middleware_js_1.validation)(validator.followUser), (0, responce_middleware_js_1.responceFormatter)(async (req, res, next) => {
    await users_services_1.default.unFollowUser(req.user._id.toString(), req.validate.params);
}));
router.get("/get-pending-follow-requests", (0, authentication_middleware_js_1.authentication)(), (0, responce_middleware_js_1.responceFormatter)(async (req, res, next) => {
    const data = await users_services_1.default.getPendingFollowRequests(req.user._id.toString());
    return { data };
}));
router.post("/accept-follow-request/:id", (0, authentication_middleware_js_1.authentication)(), (0, validation_middleware_js_1.validation)(validator.acceptFriendRequest), (0, responce_middleware_js_1.responceFormatter)(async (req, res, next) => {
    await users_services_1.default.acceptFollowRequest(req.user._id.toString(), req.validate.params);
}));
router.post("/reject-follow-request/:id", (0, authentication_middleware_js_1.authentication)(), (0, validation_middleware_js_1.validation)(validator.acceptFriendRequest), (0, responce_middleware_js_1.responceFormatter)(async (req, res, next) => {
    await users_services_1.default.rejectFollowRequest(req.user._id.toString(), req.validate.params);
}));
router.get("/search", (0, authentication_middleware_js_1.authentication)(), (0, validation_middleware_js_1.validation)(validator.search), (0, responce_middleware_js_1.responceFormatter)(async (req, res, next) => {
    const data = await users_services_1.default.searchUser(req.validate.query, req.user._id.toString());
    return { data };
}));
router.get("/suggestions", (0, authentication_middleware_js_1.authentication)(), (0, responce_middleware_js_1.responceFormatter)(async (req, res, next) => {
    const data = await users_services_1.default.suggestions(req.user._id.toString());
    return { data };
}));
exports.default = router;
