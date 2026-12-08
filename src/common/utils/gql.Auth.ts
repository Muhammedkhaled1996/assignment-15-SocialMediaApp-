import { HUser } from "../../DB/module";
import { bearerAuth } from "../../middleware"
import { TokenEnum } from "../enum"
import { ForbiddenException } from "../exception"
import { Request } from 'express';

export const GQLAuthentication = async ({ ctx, tokenType = TokenEnum.Access }
    : { ctx: Request, tokenType?: TokenEnum }) => {

    await bearerAuth({ req: ctx })
    const { user, payload } = ctx
    return { user, payload } as { user: HUser, payload: any }
}

export const GQLauthorization = async ({ ctx, userRole }: { ctx: Request, userRole: number }) => {
    const { user } = await GQLAuthentication({ ctx });
    const userPrivileges = user?.role;
    console.log({ userPrivileges });
    const hasPermission = userPrivileges !== undefined && userPrivileges <= userRole;
    if (!hasPermission) {
        throw new ForbiddenException("Forbidden: Access Denied");
    }
};