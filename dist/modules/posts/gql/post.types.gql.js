"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deletePostResponse = exports.listPostsResponse = exports.onePost = exports.IReaction = exports.ReactionGQLEnum = exports.PrivacyGQLEnum = void 0;
const graphql_1 = require("graphql");
const enum_1 = require("../../../common/enum");
const users_1 = require("../../users");
exports.PrivacyGQLEnum = new graphql_1.GraphQLEnumType({
    name: "PrivacyEnum",
    values: {
        PUBLIC: { value: enum_1.PrivacyEnum.PUBLIC },
        FRIENDS: { value: enum_1.PrivacyEnum.FRIENDS },
        ONLY_ME: { value: enum_1.PrivacyEnum.ONLY_ME }
    }
});
exports.ReactionGQLEnum = new graphql_1.GraphQLEnumType({
    name: "ReactionEnum",
    values: {
        LIKE: { value: enum_1.ReactionEnum.LIKE },
        LOVE: { value: enum_1.ReactionEnum.LOVE },
        SAD: { value: enum_1.ReactionEnum.SAD },
        HAPPY: { value: enum_1.ReactionEnum.HAPPY },
    }
});
exports.IReaction = new graphql_1.GraphQLObjectType({
    name: "IReaction",
    fields: {
        createdBy: { type: users_1.userType },
        createdAt: { type: graphql_1.GraphQLString },
        updatedAt: { type: graphql_1.GraphQLString },
        reaction: { type: exports.ReactionGQLEnum }
    }
});
exports.onePost = new graphql_1.GraphQLObjectType({
    name: "onePostResponse",
    fields: {
        _id: { type: graphql_1.GraphQLID },
        content: { type: graphql_1.GraphQLString },
        assetId: { type: graphql_1.GraphQLString },
        attachments: { type: new graphql_1.GraphQLList(graphql_1.GraphQLString) },
        mentions: { type: new graphql_1.GraphQLList(users_1.userType) },
        reactions: { type: new graphql_1.GraphQLList(exports.IReaction) },
        sharedBy: { type: new graphql_1.GraphQLList(users_1.userType) },
        allowShare: { type: graphql_1.GraphQLBoolean },
        createdBy: { type: new graphql_1.GraphQLNonNull(users_1.userType) },
        createdAt: { type: graphql_1.GraphQLString },
        updatedAt: { type: graphql_1.GraphQLString },
        deletedAt: { type: graphql_1.GraphQLString },
        privacy: { type: exports.PrivacyGQLEnum }
    }
});
exports.listPostsResponse = new graphql_1.GraphQLObjectType({
    name: "listPostsResponse",
    fields: {
        docs: { type: new graphql_1.GraphQLList(exports.onePost) },
        totalDocs: { type: graphql_1.GraphQLInt },
        limit: { type: graphql_1.GraphQLInt },
        totalPages: { type: graphql_1.GraphQLInt },
        page: { type: graphql_1.GraphQLInt },
        hasNextPage: { type: graphql_1.GraphQLBoolean },
        hasPrevPage: { type: graphql_1.GraphQLBoolean }
    }
});
exports.deletePostResponse = new graphql_1.GraphQLObjectType({
    name: "deletePostResponse",
    fields: {
        message: { type: graphql_1.GraphQLString },
        post: { type: exports.onePost }
    }
});
