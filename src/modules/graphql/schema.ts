import { GraphQLObjectType, GraphQLSchema, GraphQLString } from "graphql";
import { userGQLSchema } from "../users";
import { postGQLSchema } from "../posts";
import { commentGQLSchema } from "../comment/gql";

const query = new GraphQLObjectType({
    name: "Root_Schema_Query",
    description: "",
    fields: {
        ...userGQLSchema.registerQuery(),
        ...postGQLSchema.registerQuery(),
        ...commentGQLSchema.registerQuery()
    }
})

const mutation = new GraphQLObjectType({
    name: "Root_Schema_Mutation",
    description: "",
    fields: {
        ...userGQLSchema.registerMutation(),
        ...postGQLSchema.registerMutation(),
        ...commentGQLSchema.registerMutation()
    }
})

export const schema = new GraphQLSchema({
    query,
    mutation
});
