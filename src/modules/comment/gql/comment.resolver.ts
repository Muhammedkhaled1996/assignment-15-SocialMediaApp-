import { ReactionEnum } from "../../../common/enum";
import { HUser } from "../../../DB/module";
import { GQLAuthentication } from "../../../common/utils";
import { GQLvalidation } from "../../../middleware";
import { CommentService, commentService } from "../comment.services";
import * as validators from "../comment.validation";

export class CommentResolver {
    private commentService: CommentService;
    constructor() {
        this.commentService = commentService;
    }

    listComments = async (parent: unknown, args: { page?: number; limit?: number; search?: string }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        const validationResult = await GQLvalidation<typeof args>(validators.GQLListComments, args, ctx);

        return await this.commentService.list(user as HUser, validationResult as any);
    };

    createComment = async (parent: unknown, args: { postId: string; content?: string; mentions?: string[] }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        const validationResult = await GQLvalidation<typeof args>(validators.GQLCreateComment, args, ctx);

        return await this.commentService.create(validationResult as any, user as HUser, []);
    };

    replyComment = async (parent: unknown, args: { postId: string; commentId: string; content?: string; mentions?: string[] }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        const validationResult = await GQLvalidation<typeof args>(validators.GQLReplyComment, args, ctx);

        return await this.commentService.reply(validationResult as any, user as HUser, []);
    };

    updateComment = async (
        parent: unknown,
        args: {
            commentId: string;
            parentCommentId?: string;
            content?: string;
            mentions?: string[];
            removeMentions?: string[];
            removeAttachments?: string[];
        },
        ctx: any,
    ) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        const validationResult = await GQLvalidation<typeof args>(validators.GQLUpdateComment, args, ctx);

        const { commentId, parentCommentId, ...body } = validationResult;
        return await this.commentService.update(
            parentCommentId ? { commentId, parentCommentId } : { commentId },
            body,
            user as HUser,
            [],
        );
    };

    reactOnComment = async (
        parent: unknown,
        args: { commentId: string; parentCommentId?: string; reaction: ReactionEnum },
        ctx: any,
    ) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        const validationResult = await GQLvalidation<typeof args>(validators.GQLReactComment, args, ctx);

        return await this.commentService.react(
            user as HUser,
            validationResult.parentCommentId !== undefined
                ? { commentId: validationResult.commentId, parentCommentId: validationResult.parentCommentId }
                : { commentId: validationResult.commentId },
            { reaction: validationResult.reaction },
        );
    };

    deleteComment = async (parent: unknown, args: { commentId: string; force?: boolean }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        const validationResult = await GQLvalidation<typeof args>(validators.GQLDeleteComment, args, ctx);

        const result = await this.commentService.delete(user as HUser, validationResult.commentId, validationResult.force);

        if ("message" in result) {
            return { message: result.message, comment: null };
        }
        return { message: "Comment soft deleted successfully", comment: result };
    };
}

export const commentResolver = new CommentResolver();