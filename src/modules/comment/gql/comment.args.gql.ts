import { GraphQLBoolean, GraphQLID, GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLString } from "graphql";
import { ReactionGQLEnum } from "../../posts/gql/post.types.gql";

export const listComments = {
    page: { type: GraphQLInt, defaultValue: 1 },
    limit: { type: GraphQLInt, defaultValue: 10 },
    search: { type: GraphQLString },
};

export const createComment = {
    postId: { type: new GraphQLNonNull(GraphQLID) },
    content: { type: GraphQLString },
    mentions: { type: new GraphQLList(GraphQLID) },
};

export const replyComment = {
    postId: { type: new GraphQLNonNull(GraphQLID) },
    commentId: { type: new GraphQLNonNull(GraphQLID) }, 
    content: { type: GraphQLString },
    mentions: { type: new GraphQLList(GraphQLID) },
};

export const updateComment = {
    commentId: { type: new GraphQLNonNull(GraphQLID) },
    parentCommentId: { type: GraphQLID },
    content: { type: GraphQLString },
    mentions: { type: new GraphQLList(GraphQLID) },
    removeMentions: { type: new GraphQLList(GraphQLID) },
    removeAttachments: { type: new GraphQLList(GraphQLString) },
};

export const reactOnComment = {
    commentId: { type: new GraphQLNonNull(GraphQLID) },
    parentCommentId: { type: GraphQLID }, 
    reaction: { type: new GraphQLNonNull(ReactionGQLEnum) },
};

export const deleteComment = {
    commentId: { type: new GraphQLNonNull(GraphQLID) },
    force: { type: GraphQLBoolean, defaultValue: false },
};