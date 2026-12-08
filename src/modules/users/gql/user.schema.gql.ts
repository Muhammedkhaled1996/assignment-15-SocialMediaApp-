import { GraphQLList } from "graphql";
import * as UserGQLTypes from './user.types.gql';
import * as UserGQLArgs from './user.args.gql';
import { userResolver } from "./user.resolver";

export class UserGQLSchema {
    constructor() { }

    registerQuery() {
        return {
            profile: {
                type: UserGQLTypes.userType,
                resolve: userResolver.profile
            },
            searchUsers: {
                type: new GraphQLList(UserGQLTypes.userType),
                args: UserGQLArgs.searchUsersArgs,
                resolve: userResolver.searchUsers
            }
        };
    }

    registerMutation() {
        return {
            updateProfile: {
                type: UserGQLTypes.userType,
                args: UserGQLArgs.updateUserArgs,
                resolve: userResolver.updateProfile
            },
            followUser: {
                type: UserGQLTypes.userMessageResponse,
                args: UserGQLArgs.followUserArgs,
                resolve: userResolver.followUser
            },
            acceptFriendRequest: {
                type: UserGQLTypes.userMessageResponse,
                args: UserGQLArgs.acceptFriendRequestArgs,
                resolve: userResolver.acceptFriendRequest
            }
        };
    }
}

export const userGQLSchema = new UserGQLSchema();