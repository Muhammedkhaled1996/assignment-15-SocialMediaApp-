"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.commentService = exports.CommentService = void 0;
const domain_exception_js_1 = require("../../common/exception/domain.exception.js");
const post_repository_js_1 = require("../../common/repository/post.repository.js");
const user_repository_js_1 = require("../../common/repository/user.repository.js");
const comment_repository_js_1 = require("../../common/repository/comment.repository.js");
const local_service_js_1 = require("../../common/service/local.service.js");
class CommentService {
    userRepository;
    postRepository;
    commentRepository;
    constructor() {
        this.userRepository = new user_repository_js_1.UserRepository();
        this.postRepository = new post_repository_js_1.PostRepository();
        this.commentRepository = new comment_repository_js_1.CommentRepository();
    }
    async getPostComments(postId) {
        const comments = await this.commentRepository.paginate({
            filter: { postId },
            options: {
                populate: [
                    {
                        path: "userId",
                        select: "_id firstName lastName userName image",
                    },
                ],
                lean: true,
            },
        });
        if (!comments) {
            throw new domain_exception_js_1.NotFoundException("No comments found for this post");
        }
        return comments;
    }
    async getSingleComment(commentId) {
        const comment = await this.commentRepository.findOne({
            filter: { _id: commentId },
            options: {
                populate: [
                    {
                        path: "userId",
                        select: "_id firstName lastName userName image",
                    },
                ],
                lean: true,
            },
        });
        if (!comment) {
            throw new domain_exception_js_1.NotFoundException("No comments found for this post");
        }
        return comment;
    }
    async createComment({ content }, postId, files = [], user) {
        const images = files.length
            ? await local_service_js_1.localService.uploadAssets({
                files,
                folder: `Posts/${postId}/comments`,
            })
            : [];
        const comment = await this.commentRepository.createOne({
            data: {
                userId: user._id,
                postId,
                content,
                images,
            },
        });
        await this.postRepository.updateOne({
            filter: { _id: postId },
            data: {
                $push: { comments: comment._id },
            },
        });
        return comment;
    }
    async updateComment({ content }, files = [], user, commentId) {
        const existingComment = await this.commentRepository.findOne({
            filter: { _id: commentId, userId: user._id.toString() },
        });
        if (!existingComment) {
            throw new domain_exception_js_1.NotFoundException("Comment not found");
        }
        let updatedImages = existingComment.images || [];
        if (files?.length > 0) {
            updatedImages = await local_service_js_1.localService.uploadAssets({
                files,
                folder: `Posts/${existingComment.postId}/comments`,
            });
            if (existingComment.images?.length) {
                await local_service_js_1.localService.deleteAssets(existingComment.images).catch((err) => {
                    console.error("Failed to delete old images:", err);
                });
            }
        }
        const comment = await this.commentRepository.updateOne({
            filter: { _id: commentId, userId: user._id.toString() },
            data: {
                content,
                images: updatedImages,
            },
        });
        return comment;
    }
    async deleteComment(user, commentId, force) {
        if (force) {
            const filter = {
                userId: user._id.toString(),
                _id: commentId,
                force: true,
            };
            const result = await this.commentRepository.deleteOne({ filter });
            if (result.deletedCount === 0) {
                throw new domain_exception_js_1.NotFoundException("Comment not found or cannot be permanently deleted");
            }
            return result;
        }
        const comment = await this.commentRepository.updateOne({
            filter: {
                userId: user._id.toString(),
                _id: commentId,
                deletedAt: { $exists: false },
            },
            data: { deletedAt: new Date() },
        });
        if (comment.modifiedCount === 0) {
            throw new domain_exception_js_1.NotFoundException("Comment not found or already in trash");
        }
        return comment;
    }
}
exports.CommentService = CommentService;
exports.commentService = new CommentService();
