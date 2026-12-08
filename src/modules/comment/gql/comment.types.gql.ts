import { GraphQLBoolean, GraphQLID, GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { userType } from "../../users";
import { IReaction } from "../../posts/gql/post.types.gql"; // تأكد من مسار الاستيراد


export const oneComment: GraphQLObjectType = new GraphQLObjectType({
    name: "oneCommentResponse",
    fields: () => ({
        _id: { type: new GraphQLNonNull(GraphQLID) },
        postId: { type: new GraphQLNonNull(GraphQLID) },
        commentId: { type: GraphQLID },
        assetId: { type: GraphQLString },
        content: { type: GraphQLString },
        attachments: { type: new GraphQLList(GraphQLString) },
        mentions: { type: new GraphQLList(userType) },
        reactions: { type: new GraphQLList(IReaction) },
        replies: { type: new GraphQLList(oneComment) },
        createdBy: { type: new GraphQLNonNull(userType) },
        createdAt: { type: GraphQLString },
        updatedAt: { type: GraphQLString },
        deletedAt: { type: GraphQLString },
    }),
});

export const listCommentsResponse = new GraphQLObjectType({
    name: "listCommentsResponse",
    fields: {
        docs: { type: new GraphQLList(oneComment) },
        totalDocs: { type: GraphQLInt },
        limit: { type: GraphQLInt },
        totalPages: { type: GraphQLInt },
        page: { type: GraphQLInt },
        hasNextPage: { type: GraphQLBoolean },
        hasPrevPage: { type: GraphQLBoolean },
    },
});

export const deleteCommentResponse = new GraphQLObjectType({
    name: "deleteCommentResponse",
    fields: {
        message: { type: GraphQLString },
        comment: { type: oneComment },
    },
});