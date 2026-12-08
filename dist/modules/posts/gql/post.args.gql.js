"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sharePost = exports.deletePost = exports.reactOnPost = exports.updatePost = exports.createPost = exports.listPosts = exports.getPost = void 0;
const graphql_1 = require("graphql");
const post_types_gql_1 = require("./post.types.gql");
const graphql_upload_ts_1 = require("graphql-upload-ts");
exports.getPost = {
    postId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) }
};
exports.listPosts = {
    page: { type: graphql_1.GraphQLInt, defaultValue: 1 },
    limit: { type: graphql_1.GraphQLInt, defaultValue: 10 },
    search: { type: graphql_1.GraphQLString }
};
exports.createPost = {
    content: { type: graphql_1.GraphQLString },
    allowShare: { type: graphql_1.GraphQLBoolean, defaultValue: true },
    privacy: { type: post_types_gql_1.PrivacyGQLEnum, defaultValue: "PUBLIC" },
    mentions: { type: new graphql_1.GraphQLList(graphql_1.GraphQLID) },
};
exports.updatePost = {
    postId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    content: { type: graphql_1.GraphQLString },
    allowShare: { type: graphql_1.GraphQLBoolean },
    privacy: { type: post_types_gql_1.PrivacyGQLEnum },
    mentions: { type: new graphql_1.GraphQLList(graphql_1.GraphQLID) },
    removeMentions: { type: new graphql_1.GraphQLList(graphql_1.GraphQLID) },
    removeAttachments: { type: new graphql_1.GraphQLList(graphql_1.GraphQLString) },
    files: { type: new graphql_1.GraphQLList(graphql_upload_ts_1.GraphQLUpload) }
};
exports.reactOnPost = {
    postId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    reaction: { type: new graphql_1.GraphQLNonNull(post_types_gql_1.ReactionGQLEnum) }
};
exports.deletePost = {
    postId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    force: { type: graphql_1.GraphQLBoolean, defaultValue: false }
};
exports.sharePost = {
    postId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    content: { type: graphql_1.GraphQLString }
};
