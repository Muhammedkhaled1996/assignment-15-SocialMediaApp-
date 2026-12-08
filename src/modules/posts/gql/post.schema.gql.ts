import { postResolver } from "./post.resolver";
import * as postTypes from './post.types.gql';
import * as postArgs from './post.args.gql';

export class PostGQLSchema {
    constructor() { }

    registerQuery() {
        return {
            getPost: {
                type: postTypes.onePost,
                args: postArgs.getPost,
                resolve: postResolver.getPost
            },
            listPosts: {
                type: postTypes.listPostsResponse,
                args: postArgs.listPosts,
                resolve: postResolver.listPosts
            }
        };
    }

    registerMutation() {
        return {
            createPost: {
                type: postTypes.onePost,
                args: postArgs.createPost,
                resolve: postResolver.createPost
            },
            updatePost: {
                type: postTypes.onePost,
                args: postArgs.updatePost,
                resolve: postResolver.updatePost
            },
            reactOnPost: {
                type: postTypes.onePost,
                args: postArgs.reactOnPost,
                resolve: postResolver.reactOnPost
            },
            deletePost: {
                type: postTypes.deletePostResponse,
                args: postArgs.deletePost,
                resolve: postResolver.deletePost
            },
            sharePost: {
                type: postTypes.onePost,
                args: postArgs.sharePost,
                resolve: postResolver.sharePost
            }
        };
    }
}

export const postGQLSchema = new PostGQLSchema();