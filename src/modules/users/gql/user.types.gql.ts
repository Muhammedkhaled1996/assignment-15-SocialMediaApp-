import { GraphQLBoolean, GraphQLEnumType, GraphQLID, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { FollowStatus } from "../../../common/enum/followStatus.enum";
import { GenderEnum, providerEnum, UserRole } from "../../../common/enum";

export const userMessageResponse = new GraphQLObjectType({
    name: "userMessageResponse",
    fields: {
        message: { type: new GraphQLNonNull(GraphQLString) }
    }
});

const FollowStatusGQLEnum = new GraphQLEnumType({
    name: "FollowStatusEnum",
    values: {
        PENDING: { value: FollowStatus.PENDING },
        ACCEPTED: { value: FollowStatus.ACCEPTED },
        REJECTED: { value: FollowStatus.REJECTED },
    }
});

export const GenderGQLEnum = new GraphQLEnumType({
    name: "GenderEnum",
    values: {
        FEMALE: { value: GenderEnum.FEMALE },
        MALE: { value: GenderEnum.MALE },
    }
});

const UserRoleGQLEnum = new GraphQLEnumType({
    name: "UserRoleEnum",
    values: {
        admin: { value: UserRole.admin },
        superAdmin: { value: UserRole.superAdmin },
        user: { value: UserRole.user },
    }
});

const ProviderGQLEnum = new GraphQLEnumType({
    name: "ProviderEnum",
    values: {
        GOOGLE: { value: providerEnum.GOOGLE },
        SYSTEM: { value: providerEnum.SYSTEM },
    }
});

const IFollowGQLItem: GraphQLObjectType = new GraphQLObjectType({
    name: "IFollowItem",
    fields: () => {
        return {
            id: { type: new GraphQLNonNull(userType) },
            createdAt: { type: new GraphQLNonNull(GraphQLString) },
            status: { type: FollowStatusGQLEnum },
        };
    }
});

export const userType: GraphQLObjectType = new GraphQLObjectType({
    name: "oneUserType",
    fields: {
        _id: { type: new GraphQLNonNull(GraphQLID) },
        id: { type: GraphQLID },
        firstName: { type: new GraphQLNonNull(GraphQLString) },
        lastName: { type: new GraphQLNonNull(GraphQLString) },
        userName: { type: GraphQLString },
        email: { type: new GraphQLNonNull(GraphQLString) },
        phone: { type: GraphQLString },
        DOB: { type: GraphQLString },
        image: { type: GraphQLString },
        coverImage: { type: new GraphQLList(GraphQLString) },
        createdAt: { type: GraphQLString },
        updatedAt: { type: GraphQLString },
        deletedAt: { type: GraphQLString },
        isPrivate: { type: GraphQLBoolean },
        changeCredentialsTime: { type: GraphQLString },
        gender: { type: GenderGQLEnum },
        confirmEmail: { type: GraphQLString },
        role: { type: UserRoleGQLEnum },
        provider: { type: ProviderGQLEnum },

        followers: { type: new GraphQLList(IFollowGQLItem) },
        followings: { type: new GraphQLList(IFollowGQLItem) },
    }
});