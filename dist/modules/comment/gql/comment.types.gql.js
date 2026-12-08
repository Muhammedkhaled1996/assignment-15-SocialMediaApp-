"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCommentResponse = exports.listCommentsResponse = exports.oneComment = void 0;
const graphql_1 = require("graphql");
const users_1 = require("../../users");
const post_types_gql_1 = require("../../posts/gql/post.types.gql");
exports.oneComment = new graphql_1.GraphQLObjectType({
    name: "oneCommentResponse",
    fields: () => ({
        _id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
        postId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
        commentId: { type: graphql_1.GraphQLID },
        assetId: { type: graphql_1.GraphQLString },
        content: { type: graphql_1.GraphQLString },
        attachments: { type: new graphql_1.GraphQLList(graphql_1.GraphQLString) },
        mentions: { type: new graphql_1.GraphQLList(users_1.userType) },
        reactions: { type: new graphql_1.GraphQLList(post_types_gql_1.IReaction) },
        replies: { type: new graphql_1.GraphQLList(exports.oneComment) },
        createdBy: { type: new graphql_1.GraphQLNonNull(users_1.userType) },
        createdAt: { type: graphql_1.GraphQLString },
        updatedAt: { type: graphql_1.GraphQLString },
        deletedAt: { type: graphql_1.GraphQLString },
    }),
});
exports.listCommentsResponse = new graphql_1.GraphQLObjectType({
    name: "listCommentsResponse",
    fields: {
        docs: { type: new graphql_1.GraphQLList(exports.oneComment) },
        totalDocs: { type: graphql_1.GraphQLInt },
        limit: { type: graphql_1.GraphQLInt },
        totalPages: { type: graphql_1.GraphQLInt },
        page: { type: graphql_1.GraphQLInt },
        hasNextPage: { type: graphql_1.GraphQLBoolean },
        hasPrevPage: { type: graphql_1.GraphQLBoolean },
    },
});
exports.deleteCommentResponse = new graphql_1.GraphQLObjectType({
    name: "deleteCommentResponse",
    fields: {
        message: { type: graphql_1.GraphQLString },
        comment: { type: exports.oneComment },
    },
});
