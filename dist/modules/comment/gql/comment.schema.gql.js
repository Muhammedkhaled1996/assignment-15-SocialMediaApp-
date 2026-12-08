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
exports.commentGQLSchema = exports.CommentGQLSchema = void 0;
const comment_resolver_1 = require("./comment.resolver");
const commentTypes = __importStar(require("./comment.types.gql"));
const commentArgs = __importStar(require("./comment.args.gql"));
class CommentGQLSchema {
    constructor() { }
    registerQuery() {
        return {
            listComments: {
                type: commentTypes.listCommentsResponse,
                args: commentArgs.listComments,
                resolve: comment_resolver_1.commentResolver.listComments,
            },
        };
    }
    registerMutation() {
        return {
            createComment: {
                type: commentTypes.oneComment,
                args: commentArgs.createComment,
                resolve: comment_resolver_1.commentResolver.createComment,
            },
            replyComment: {
                type: commentTypes.oneComment,
                args: commentArgs.replyComment,
                resolve: comment_resolver_1.commentResolver.replyComment,
            },
            updateComment: {
                type: commentTypes.oneComment,
                args: commentArgs.updateComment,
                resolve: comment_resolver_1.commentResolver.updateComment,
            },
            reactOnComment: {
                type: commentTypes.oneComment,
                args: commentArgs.reactOnComment,
                resolve: comment_resolver_1.commentResolver.reactOnComment,
            },
            deleteComment: {
                type: commentTypes.deleteCommentResponse,
                args: commentArgs.deleteComment,
                resolve: comment_resolver_1.commentResolver.deleteComment,
            },
        };
    }
}
exports.CommentGQLSchema = CommentGQLSchema;
exports.commentGQLSchema = new CommentGQLSchema();
