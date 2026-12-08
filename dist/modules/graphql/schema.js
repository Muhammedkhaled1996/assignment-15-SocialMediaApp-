"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.schema = void 0;
const graphql_1 = require("graphql");
const users_1 = require("../users");
const posts_1 = require("../posts");
const gql_1 = require("../comment/gql");
const query = new graphql_1.GraphQLObjectType({
    name: "Root_Schema_Query",
    description: "",
    fields: {
        ...users_1.userGQLSchema.registerQuery(),
        ...posts_1.postGQLSchema.registerQuery(),
        ...gql_1.commentGQLSchema.registerQuery()
    }
});
const mutation = new graphql_1.GraphQLObjectType({
    name: "Root_Schema_Mutation",
    description: "",
    fields: {
        ...users_1.userGQLSchema.registerMutation(),
        ...posts_1.postGQLSchema.registerMutation(),
        ...gql_1.commentGQLSchema.registerMutation()
    }
});
exports.schema = new graphql_1.GraphQLSchema({
    query,
    mutation
});
