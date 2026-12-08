import { GraphQLBoolean, GraphQLID, GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLString } from "graphql";
import { PrivacyGQLEnum, ReactionGQLEnum } from "./post.types.gql";
import { GraphQLUpload } from "graphql-upload-ts";

export const getPost = {
    postId: { type: new GraphQLNonNull(GraphQLID) }
};

export const listPosts = {
    page: { type: GraphQLInt, defaultValue: 1 },
    limit: { type: GraphQLInt, defaultValue: 10 },
    search: { type: GraphQLString }
};

export const createPost = {
    content: { type: GraphQLString },
    allowShare: { type: GraphQLBoolean, defaultValue: true },
    privacy: { type: PrivacyGQLEnum, defaultValue: "PUBLIC" },
    mentions: { type: new GraphQLList(GraphQLID) },
};

export const updatePost = {
    postId: { type: new GraphQLNonNull(GraphQLID) },
    content: { type: GraphQLString },
    allowShare: { type: GraphQLBoolean },
    privacy: { type: PrivacyGQLEnum },
    mentions: { type: new GraphQLList(GraphQLID) },
    removeMentions: { type: new GraphQLList(GraphQLID) },
    removeAttachments: { type: new GraphQLList(GraphQLString) },
    files: { type: new GraphQLList(GraphQLUpload) }
};

export const reactOnPost = {
    postId: { type: new GraphQLNonNull(GraphQLID) },
    reaction: { type: new GraphQLNonNull(ReactionGQLEnum) }
};

export const deletePost = {
    postId: { type: new GraphQLNonNull(GraphQLID) },
    force: { type: GraphQLBoolean, defaultValue: false }
};

export const sharePost = {
    postId: { type: new GraphQLNonNull(GraphQLID) },
    content: { type: GraphQLString }
};