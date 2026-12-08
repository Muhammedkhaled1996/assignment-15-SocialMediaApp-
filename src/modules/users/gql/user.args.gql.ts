import { GraphQLBoolean, GraphQLID, GraphQLNonNull, GraphQLString } from "graphql";
import { GenderGQLEnum } from "./user.types.gql";

export const sayHiArgs = {
    name: { type: GraphQLString }
};

export const searchUsersArgs = {
    search: { type: new GraphQLNonNull(GraphQLString) }
};

export const getUserByIdArgs = {
    id: { type: new GraphQLNonNull(GraphQLID) }
};

export const updateUserArgs = {
    userName: { type: GraphQLString },
    phone: { type: GraphQLString },
    gender: { type: GenderGQLEnum },
    isPrivate: { type: GraphQLBoolean }
};

export const followUserArgs = {
    id: { type: new GraphQLNonNull(GraphQLID) },
    FCM: { type: GraphQLString }
};

export const acceptFriendRequestArgs = {
    id: { type: new GraphQLNonNull(GraphQLID) }
};