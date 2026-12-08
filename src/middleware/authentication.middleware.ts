import { TokenEnum } from "../common/enum/TokenEnum.js";
import type { NextFunction, Request, Response } from "express";
import { ForbiddenException, UnauthorizedException } from "../common/exception/domain.exception.js";
import { tokenSecurityService } from "../common/service/token.service.js";
import { HUser } from "../DB/module/user.model.js";

export const bearerAuth = async ({ req, tokenType = TokenEnum.Access }: { req: Request; tokenType?: TokenEnum }) => {
  try {
    const { authorization } = req.headers;
    const { user, payload } = await tokenSecurityService.decodeToken({ authorization, tokenType });
    req.user = user as HUser;
    req.payload = payload;
  } catch (error) {
    throw new UnauthorizedException();
  }
};

export const authentication = (tokenType = TokenEnum.Access) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    await bearerAuth({ req, tokenType });
    next();
  };
};

export const authorization = (userRole: number) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;
    const userPrivileges = user?.role;

    const hasPermission = userPrivileges !== undefined && userPrivileges <= userRole;

    if (!hasPermission) {
      throw new ForbiddenException("Forbidden: Access Denied");
    }
    next();
  };
};
