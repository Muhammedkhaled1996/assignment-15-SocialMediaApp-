"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorization = exports.authentication = exports.bearerAuth = void 0;
const TokenEnum_js_1 = require("../common/enum/TokenEnum.js");
const domain_exception_js_1 = require("../common/exception/domain.exception.js");
const token_service_js_1 = require("../common/service/token.service.js");
const bearerAuth = async ({ req, tokenType = TokenEnum_js_1.TokenEnum.Access }) => {
    try {
        const { authorization } = req.headers;
        const { user, payload } = await token_service_js_1.tokenSecurityService.decodeToken({ authorization, tokenType });
        req.user = user;
        req.payload = payload;
    }
    catch (error) {
        throw new domain_exception_js_1.UnauthorizedException();
    }
};
exports.bearerAuth = bearerAuth;
const authentication = (tokenType = TokenEnum_js_1.TokenEnum.Access) => {
    return async (req, res, next) => {
        await (0, exports.bearerAuth)({ req, tokenType });
        next();
    };
};
exports.authentication = authentication;
const authorization = (userRole) => {
    return async (req, res, next) => {
        const user = req.user;
        const userPrivileges = user?.role;
        const hasPermission = userPrivileges !== undefined && userPrivileges <= userRole;
        if (!hasPermission) {
            throw new domain_exception_js_1.ForbiddenException("Forbidden: Access Denied");
        }
        next();
    };
};
exports.authorization = authorization;
