"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userType = exports.GenderGQLEnum = exports.userMessageResponse = void 0;
const graphql_1 = require("graphql");
const followStatus_enum_1 = require("../../../common/enum/followStatus.enum");
const enum_1 = require("../../../common/enum");
exports.userMessageResponse = new graphql_1.GraphQLObjectType({
    name: "userMessageResponse",
    fields: {
        message: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) }
    }
});
const FollowStatusGQLEnum = new graphql_1.GraphQLEnumType({
    name: "FollowStatusEnum",
    values: {
        PENDING: { value: followStatus_enum_1.FollowStatus.PENDING },
        ACCEPTED: { value: followStatus_enum_1.FollowStatus.ACCEPTED },
        REJECTED: { value: followStatus_enum_1.FollowStatus.REJECTED },
    }
});
exports.GenderGQLEnum = new graphql_1.GraphQLEnumType({
    name: "GenderEnum",
    values: {
        FEMALE: { value: enum_1.GenderEnum.FEMALE },
        MALE: { value: enum_1.GenderEnum.MALE },
    }
});
const UserRoleGQLEnum = new graphql_1.GraphQLEnumType({
    name: "UserRoleEnum",
    values: {
        admin: { value: enum_1.UserRole.admin },
        superAdmin: { value: enum_1.UserRole.superAdmin },
        user: { value: enum_1.UserRole.user },
    }
});
const ProviderGQLEnum = new graphql_1.GraphQLEnumType({
    name: "ProviderEnum",
    values: {
        GOOGLE: { value: enum_1.providerEnum.GOOGLE },
        SYSTEM: { value: enum_1.providerEnum.SYSTEM },
    }
});
const IFollowGQLItem = new graphql_1.GraphQLObjectType({
    name: "IFollowItem",
    fields: () => {
        return {
            id: { type: new graphql_1.GraphQLNonNull(exports.userType) },
            createdAt: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
            status: { type: FollowStatusGQLEnum },
        };
    }
});
exports.userType = new graphql_1.GraphQLObjectType({
    name: "oneUserType",
    fields: {
        _id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
        id: { type: graphql_1.GraphQLID },
        firstName: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        lastName: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        userName: { type: graphql_1.GraphQLString },
        email: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        phone: { type: graphql_1.GraphQLString },
        DOB: { type: graphql_1.GraphQLString },
        image: { type: graphql_1.GraphQLString },
        coverImage: { type: new graphql_1.GraphQLList(graphql_1.GraphQLString) },
        createdAt: { type: graphql_1.GraphQLString },
        updatedAt: { type: graphql_1.GraphQLString },
        deletedAt: { type: graphql_1.GraphQLString },
        isPrivate: { type: graphql_1.GraphQLBoolean },
        changeCredentialsTime: { type: graphql_1.GraphQLString },
        gender: { type: exports.GenderGQLEnum },
        confirmEmail: { type: graphql_1.GraphQLString },
        role: { type: UserRoleGQLEnum },
        provider: { type: ProviderGQLEnum },
        followers: { type: new graphql_1.GraphQLList(IFollowGQLItem) },
        followings: { type: new graphql_1.GraphQLList(IFollowGQLItem) },
    }
});
