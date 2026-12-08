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
exports.commentResolver = exports.CommentResolver = void 0;
const utils_1 = require("../../../common/utils");
const middleware_1 = require("../../../middleware");
const comment_services_1 = require("../comment.services");
const validators = __importStar(require("../comment.validation"));
class CommentResolver {
    commentService;
    constructor() {
        this.commentService = comment_services_1.commentService;
    }
    listComments = async (parent, args, ctx) => {
        const { user } = await (0, utils_1.GQLAuthentication)({ ctx: ctx.req });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLListComments, args, ctx);
        return await this.commentService.list(user, validationResult);
    };
    createComment = async (parent, args, ctx) => {
        const { user } = await (0, utils_1.GQLAuthentication)({ ctx: ctx.req });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLCreateComment, args, ctx);
        return await this.commentService.create(validationResult, user, []);
    };
    replyComment = async (parent, args, ctx) => {
        const { user } = await (0, utils_1.GQLAuthentication)({ ctx: ctx.req });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLReplyComment, args, ctx);
        return await this.commentService.reply(validationResult, user, []);
    };
    updateComment = async (parent, args, ctx) => {
        const { user } = await (0, utils_1.GQLAuthentication)({ ctx: ctx.req });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLUpdateComment, args, ctx);
        const { commentId, parentCommentId, ...body } = validationResult;
        return await this.commentService.update(parentCommentId ? { commentId, parentCommentId } : { commentId }, body, user, []);
    };
    reactOnComment = async (parent, args, ctx) => {
        const { user } = await (0, utils_1.GQLAuthentication)({ ctx: ctx.req });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLReactComment, args, ctx);
        return await this.commentService.react(user, validationResult.parentCommentId !== undefined
            ? { commentId: validationResult.commentId, parentCommentId: validationResult.parentCommentId }
            : { commentId: validationResult.commentId }, { reaction: validationResult.reaction });
    };
    deleteComment = async (parent, args, ctx) => {
        const { user } = await (0, utils_1.GQLAuthentication)({ ctx: ctx.req });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLDeleteComment, args, ctx);
        const result = await this.commentService.delete(user, validationResult.commentId, validationResult.force);
        if ("message" in result) {
            return { message: result.message, comment: null };
        }
        return { message: "Comment soft deleted successfully", comment: result };
    };
}
exports.CommentResolver = CommentResolver;
exports.commentResolver = new CommentResolver();
