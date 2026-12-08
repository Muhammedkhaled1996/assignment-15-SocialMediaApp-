"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteComment = exports.reactOnComment = exports.updateComment = exports.replyComment = exports.createComment = exports.listComments = void 0;
const graphql_1 = require("graphql");
const post_types_gql_1 = require("../../posts/gql/post.types.gql");
exports.listComments = {
    page: { type: graphql_1.GraphQLInt, defaultValue: 1 },
    limit: { type: graphql_1.GraphQLInt, defaultValue: 10 },
    search: { type: graphql_1.GraphQLString },
};
exports.createComment = {
    postId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    content: { type: graphql_1.GraphQLString },
    mentions: { type: new graphql_1.GraphQLList(graphql_1.GraphQLID) },
};
exports.replyComment = {
    postId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    commentId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    content: { type: graphql_1.GraphQLString },
    mentions: { type: new graphql_1.GraphQLList(graphql_1.GraphQLID) },
};
exports.updateComment = {
    commentId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    parentCommentId: { type: graphql_1.GraphQLID },
    content: { type: graphql_1.GraphQLString },
    mentions: { type: new graphql_1.GraphQLList(graphql_1.GraphQLID) },
    removeMentions: { type: new graphql_1.GraphQLList(graphql_1.GraphQLID) },
    removeAttachments: { type: new graphql_1.GraphQLList(graphql_1.GraphQLString) },
};
exports.reactOnComment = {
    commentId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    parentCommentId: { type: graphql_1.GraphQLID },
    reaction: { type: new graphql_1.GraphQLNonNull(post_types_gql_1.ReactionGQLEnum) },
};
exports.deleteComment = {
    commentId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    force: { type: graphql_1.GraphQLBoolean, defaultValue: false },
};
