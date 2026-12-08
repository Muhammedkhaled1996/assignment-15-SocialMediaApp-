import { GenderEnum, UserRole } from "../../../common/enum";
import { HUser } from "../../../DB/module";
import { GQLAuthentication, GQLauthorization, toObjectId } from "../../../common/utils";
import { GQLvalidation } from "../../../middleware";
import { UserService, userService } from "../users.services";
import * as validators from '../user.validation';

export class UserResolver {
    private userService: UserService;
    constructor() {
        this.userService = userService;
    }

    profile = async (parent: unknown, args: unknown, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        // ملاحظة: تأكد أن GQLAuthentication يقوم بعمل populate لـ followers.id و followings.id
        // أو استدعِ دالة من userService تجلب البروفايل مع الـ populate
        return user;
    }

    // في ملف user.resolver.ts
    searchUsers = async (parent: unknown, args: { search: string }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        const validationResult = await GQLvalidation<{ search: string }>(validators.GQLSearchUsers, args, ctx);

        const result: any = await this.userService.searchUser({ search: validationResult.search }, user._id.toString());

        // إذا كانت الخدمة ترجع مصفوفة مباشرة ستعمل، وإذا كانت ترجع كائن Pagination استخرج المصفوفة منه:
        return Array.isArray(result) ? result : (result?.docs || result?.users || []);
    }

    updateProfile = async (parent: unknown, args: { userName?: string, phone?: string, gender?: GenderEnum }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        const validationResult = await GQLvalidation<typeof args>(validators.GQLUpdateUser, args, ctx);

        return await this.userService.update(user as HUser, validationResult);
    }

    followUser = async (parent: unknown, args: { id: string, FCM?: string }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        const validationResult = await GQLvalidation<{ id: string, FCM?: string }>(validators.GQLFollowUser, args, ctx);

        return await this.userService.followUser(user as HUser, validationResult.id, validationResult.FCM);
    }

    acceptFriendRequest = async (parent: unknown, args: { id: string }, ctx: any) => {
        const { user } = await GQLAuthentication({ ctx: ctx.req });
        const validationResult = await GQLvalidation<{ id: string }>(validators.GQLUserId, args, ctx);
        const userId = user._id.toString()

        return await this.userService.acceptFollowRequest(userId, { id: validationResult.id });
    }
}

export const userResolver = new UserResolver();