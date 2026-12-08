import { GraphQLBoolean, GraphQLEnumType, GraphQLID, GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { PrivacyEnum, ReactionEnum } from "../../../common/enum";
import { userType } from "../../users";

export const PrivacyGQLEnum = new GraphQLEnumType({
    name: "PrivacyEnum",
    values: {
        PUBLIC: { value: PrivacyEnum.PUBLIC },
        FRIENDS: { value: PrivacyEnum.FRIENDS },
        ONLY_ME: { value: PrivacyEnum.ONLY_ME }
    }
});

export const ReactionGQLEnum = new GraphQLEnumType({
    name: "ReactionEnum",
    values: {
        LIKE: { value: ReactionEnum.LIKE },
        LOVE: { value: ReactionEnum.LOVE },
        SAD: { value: ReactionEnum.SAD },
        HAPPY: { value: ReactionEnum.HAPPY },
    }
});

export const IReaction = new GraphQLObjectType({
    name: "IReaction",
    fields: {
        createdBy: { type: userType },
        createdAt: { type: GraphQLString },
        updatedAt: { type: GraphQLString },
        reaction: { type: ReactionGQLEnum }
    }
});

export const onePost = new GraphQLObjectType({
    name: "onePostResponse",
    fields: {
        _id: { type: GraphQLID },
        content: { type: GraphQLString },
        assetId: { type: GraphQLString },
        attachments: { type: new GraphQLList(GraphQLString) },
        mentions: { type: new GraphQLList(userType) },
        reactions: { type: new GraphQLList(IReaction) },
        sharedBy: { type: new GraphQLList(userType) },
        allowShare: { type: GraphQLBoolean },
        createdBy: { type: new GraphQLNonNull(userType) },
        createdAt: { type: GraphQLString },
        updatedAt: { type: GraphQLString },
        deletedAt: { type: GraphQLString },
        privacy: { type: PrivacyGQLEnum }
    }
});

// Type خاص بالـ Pagination لدالة list
export const listPostsResponse = new GraphQLObjectType({
    name: "listPostsResponse",
    fields: {
        docs: { type: new GraphQLList(onePost) },
        totalDocs: { type: GraphQLInt },
        limit: { type: GraphQLInt },
        totalPages: { type: GraphQLInt },
        page: { type: GraphQLInt },
        hasNextPage: { type: GraphQLBoolean },
        hasPrevPage: { type: GraphQLBoolean }
    }
});

// Type لدالة الحذف (يدعم Soft و Hard Delete)
export const deletePostResponse = new GraphQLObjectType({
    name: "deletePostResponse",
    fields: {
        message: { type: GraphQLString },
        post: { type: onePost }
    }
});