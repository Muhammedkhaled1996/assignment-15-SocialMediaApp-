"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GQLauthorization = exports.GQLAuthentication = void 0;
const middleware_1 = require("../../middleware");
const enum_1 = require("../enum");
const exception_1 = require("../exception");
const GQLAuthentication = async ({ ctx, tokenType = enum_1.TokenEnum.Access }) => {
    await (0, middleware_1.bearerAuth)({ req: ctx });
    const { user, payload } = ctx;
    return { user, payload };
};
exports.GQLAuthentication = GQLAuthentication;
const GQLauthorization = async ({ ctx, userRole }) => {
    const { user } = await (0, exports.GQLAuthentication)({ ctx });
    const userPrivileges = user?.role;
    console.log({ userPrivileges });
    const hasPermission = userPrivileges !== undefined && userPrivileges <= userRole;
    if (!hasPermission) {
        throw new exception_1.ForbiddenException("Forbidden: Access Denied");
    }
};
exports.GQLauthorization = GQLauthorization;
