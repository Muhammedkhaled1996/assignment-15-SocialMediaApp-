import { PrivacyEnum, ReactionEnum, UserRole } from "../../../common/enum";
import { HUser } from "../../../DB/module";
import { GQLvalidation } from "../../../middleware";
import { postService, PostService } from "../posts.services";
import { GQLAuthentication, GQLauthorization } from './../../../common/utils/gql.Auth';
import * as validators from '../posts.validation';

export class PostResolver {
    private postService: PostService;
    constructor() {
        this.postService = postService;
    }

    getPost = async (parent: unknown, args: { postId: string }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        await GQLauthorization({ ctx: ctx.req, userRole: UserRole.superAdmin });
        const validationResult = await GQLvalidation<{ postId: string }>(validators.GQLGetPost, args, ctx);

        return await this.postService.getById(user as HUser, validationResult.postId);
    }

    listPosts = async (parent: unknown, args: { page?: number, limit?: number, search?: string }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        await GQLauthorization({ ctx: ctx.req, userRole: UserRole.superAdmin });
        const validationResult = await GQLvalidation<typeof args>(validators.GQLListPosts, args, ctx);

        return await this.postService.list(user as HUser, {
            page: validationResult.page ?? 1,
            limit: validationResult.limit ?? 10,
            search: validationResult.search,
        });
    }

    createPost = async (parent: unknown, args: { content?: string, allowShare?: boolean, privacy?: PrivacyEnum, mentions?: string[], files?: any[] }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        await GQLauthorization({ ctx: ctx.req, userRole: UserRole.superAdmin });
        const validationResult = await GQLvalidation<typeof args>(validators.GQLCreatePost, args, ctx);

        // تمرير مصفوفة فارغة للملفات إذا لم يتم رفع ملفات عبر GQL
        const files = args.files || [];
        return await this.postService.create(validationResult as any, user as HUser, files);
    }

    updatePost = async (parent: unknown, args: { postId: string, content?: string, allowShare?: boolean, privacy?: PrivacyEnum, mentions?: string[], removeMentions?: string[], removeAttachments?: string[], files?: any[] }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        await GQLauthorization({ ctx: ctx.req, userRole: UserRole.superAdmin });
        const validationResult = await GQLvalidation<typeof args>(validators.GQLUpdatePost, args, ctx);

        const { postId, ...body } = validationResult;
        const files = args.files || [];
        return await this.postService.update({ postId }, body as any, user as HUser, files);
    }

    reactOnPost = async (parent: unknown, args: { postId: string, reaction: ReactionEnum }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        await GQLauthorization({ ctx: ctx.req, userRole: UserRole.superAdmin });
        const validationResult = await GQLvalidation<{ postId: string, reaction: ReactionEnum }>(validators.ReactOnPost, args, ctx);
        
        return await this.postService.react(user as HUser, { postId: validationResult.postId }, { reaction: validationResult.reaction });
    }

    deletePost = async (parent: unknown, args: { postId: string, force?: boolean }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        // await GQLauthorization({ ctx: ctx.req, userRole: UserRole.superAdmin });
        const validationResult = await GQLvalidation<{ postId: string, force?: boolean }>(validators.GQLDeletePost, args, ctx);

        const result = await this.postService.delete(user as HUser, validationResult.postId, validationResult.force);

        // توحيد شكل الـ Response ليتوافق مع deletePostResponse
        if ("message" in result) {
            return { message: result.message, post: null };
        }
        return { message: "Post soft deleted successfully" };
    }

    sharePost = async (parent: unknown, args: { postId: string, content?: string }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        await GQLauthorization({ ctx: ctx.req, userRole: UserRole.superAdmin });
        const validationResult = await GQLvalidation<{ postId: string, content?: string }>(validators.GQLSharePost, args, ctx);

        return await this.postService.share(user as HUser, validationResult.postId, validationResult.content);
    }
}

export const postResolver = new PostResolver();