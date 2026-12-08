"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptFriendRequestArgs = exports.followUserArgs = exports.updateUserArgs = exports.getUserByIdArgs = exports.searchUsersArgs = exports.sayHiArgs = void 0;
const graphql_1 = require("graphql");
const user_types_gql_1 = require("./user.types.gql");
exports.sayHiArgs = {
    name: { type: graphql_1.GraphQLString }
};
exports.searchUsersArgs = {
    search: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) }
};
exports.getUserByIdArgs = {
    id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) }
};
exports.updateUserArgs = {
    userName: { type: graphql_1.GraphQLString },
    phone: { type: graphql_1.GraphQLString },
    gender: { type: user_types_gql_1.GenderGQLEnum },
    isPrivate: { type: graphql_1.GraphQLBoolean }
};
exports.followUserArgs = {
    id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    FCM: { type: graphql_1.GraphQLString }
};
exports.acceptFriendRequestArgs = {
    id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) }
};
