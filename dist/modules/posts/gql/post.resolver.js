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
exports.postResolver = exports.PostResolver = void 0;
const enum_1 = require("../../../common/enum");
const middleware_1 = require("../../../middleware");
const posts_services_1 = require("../posts.services");
const gql_Auth_1 = require("./../../../common/utils/gql.Auth");
const validators = __importStar(require("../posts.validation"));
class PostResolver {
    postService;
    constructor() {
        this.postService = posts_services_1.postService;
    }
    getPost = async (parent, args, ctx) => {
        const { user } = await (0, gql_Auth_1.GQLAuthentication)({ ctx: ctx.req });
        await (0, gql_Auth_1.GQLauthorization)({ ctx: ctx.req, userRole: enum_1.UserRole.superAdmin });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLGetPost, args, ctx);
        return await this.postService.getById(user, validationResult.postId);
    };
    listPosts = async (parent, args, ctx) => {
        const { user } = await (0, gql_Auth_1.GQLAuthentication)({ ctx: ctx.req });
        await (0, gql_Auth_1.GQLauthorization)({ ctx: ctx.req, userRole: enum_1.UserRole.superAdmin });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLListPosts, args, ctx);
        return await this.postService.list(user, {
            page: validationResult.page ?? 1,
            limit: validationResult.limit ?? 10,
            search: validationResult.search,
        });
    };
    createPost = async (parent, args, ctx) => {
        const { user } = await (0, gql_Auth_1.GQLAuthentication)({ ctx: ctx.req });
        await (0, gql_Auth_1.GQLauthorization)({ ctx: ctx.req, userRole: enum_1.UserRole.superAdmin });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLCreatePost, args, ctx);
        const files = args.files || [];
        return await this.postService.create(validationResult, user, files);
    };
    updatePost = async (parent, args, ctx) => {
        const { user } = await (0, gql_Auth_1.GQLAuthentication)({ ctx: ctx.req });
        await (0, gql_Auth_1.GQLauthorization)({ ctx: ctx.req, userRole: enum_1.UserRole.superAdmin });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLUpdatePost, args, ctx);
        const { postId, ...body } = validationResult;
        const files = args.files || [];
        return await this.postService.update({ postId }, body, user, files);
    };
    reactOnPost = async (parent, args, ctx) => {
        const { user } = await (0, gql_Auth_1.GQLAuthentication)({ ctx: ctx.req });
        await (0, gql_Auth_1.GQLauthorization)({ ctx: ctx.req, userRole: enum_1.UserRole.superAdmin });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.ReactOnPost, args, ctx);
        return await this.postService.react(user, { postId: validationResult.postId }, { reaction: validationResult.reaction });
    };
    deletePost = async (parent, args, ctx) => {
        const { user } = await (0, gql_Auth_1.GQLAuthentication)({ ctx: ctx.req });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLDeletePost, args, ctx);
        const result = await this.postService.delete(user, validationResult.postId, validationResult.force);
        if ("message" in result) {
            return { message: result.message, post: null };
        }
        return { message: "Post soft deleted successfully" };
    };
    sharePost = async (parent, args, ctx) => {
        const { user } = await (0, gql_Auth_1.GQLAuthentication)({ ctx: ctx.req });
        await (0, gql_Auth_1.GQLauthorization)({ ctx: ctx.req, userRole: enum_1.UserRole.superAdmin });
        const validationResult = await (0, middleware_1.GQLvalidation)(validators.GQLSharePost, args, ctx);
        return await this.postService.share(user, validationResult.postId, validationResult.content);
    };
}
exports.PostResolver = PostResolver;
exports.postResolver = new PostResolver();
