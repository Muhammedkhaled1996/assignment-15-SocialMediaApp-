"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toGQLError = void 0;
const graphql_1 = require("graphql");
const toGQLError = (error) => {
    throw new graphql_1.GraphQLError(error.message, {
        extensions: {
            status: error.status,
            stack: error.stack,
            cause: error.cause
        }
    });
};
exports.toGQLError = toGQLError;
