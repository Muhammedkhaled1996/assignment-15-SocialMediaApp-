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
exports.postGQLSchema = exports.PostGQLSchema = void 0;
const post_resolver_1 = require("./post.resolver");
const postTypes = __importStar(require("./post.types.gql"));
const postArgs = __importStar(require("./post.args.gql"));
class PostGQLSchema {
    constructor() { }
    registerQuery() {
        return {
            getPost: {
                type: postTypes.onePost,
                args: postArgs.getPost,
                resolve: post_resolver_1.postResolver.getPost
            },
            listPosts: {
                type: postTypes.listPostsResponse,
                args: postArgs.listPosts,
                resolve: post_resolver_1.postResolver.listPosts
            }
        };
    }
    registerMutation() {
        return {
            createPost: {
                type: postTypes.onePost,
                args: postArgs.createPost,
                resolve: post_resolver_1.postResolver.createPost
            },
            updatePost: {
                type: postTypes.onePost,
                args: postArgs.updatePost,
                resolve: post_resolver_1.postResolver.updatePost
            },
            reactOnPost: {
                type: postTypes.onePost,
                args: postArgs.reactOnPost,
                resolve: post_resolver_1.postResolver.reactOnPost
            },
            deletePost: {
                type: postTypes.deletePostResponse,
                args: postArgs.deletePost,
                resolve: post_resolver_1.postResolver.deletePost
            },
            sharePost: {
                type: postTypes.onePost,
                args: postArgs.sharePost,
                resolve: post_resolver_1.postResolver.sharePost
            }
        };
    }
}
exports.PostGQLSchema = PostGQLSchema;
exports.postGQLSchema = new PostGQLSchema();
