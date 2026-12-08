import { commentResolver } from "./comment.resolver";
import * as commentTypes from "./comment.types.gql";
import * as commentArgs from "./comment.args.gql";

export class CommentGQLSchema {
    constructor() { }

    registerQuery() {
        return {
            listComments: {
                type: commentTypes.listCommentsResponse,
                args: commentArgs.listComments,
                resolve: commentResolver.listComments,
            },
        };
    }

    registerMutation() {
        return {
            createComment: {
                type: commentTypes.oneComment,
                args: commentArgs.createComment,
                resolve: commentResolver.createComment,
            },
            replyComment: {
                type: commentTypes.oneComment,
                args: commentArgs.replyComment,
                resolve: commentResolver.replyComment,
            },
            updateComment: {
                type: commentTypes.oneComment,
                args: commentArgs.updateComment,
                resolve: commentResolver.updateComment,
            },
            reactOnComment: {
                type: commentTypes.oneComment,
                args: commentArgs.reactOnComment,
                resolve: commentResolver.reactOnComment,
            },
            deleteComment: {
                type: commentTypes.deleteCommentResponse,
                args: commentArgs.deleteComment,
                resolve: commentResolver.deleteComment,
            },
        };
    }
}

export const commentGQLSchema = new CommentGQLSchema();