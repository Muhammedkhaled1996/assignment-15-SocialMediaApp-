"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.commentService = exports.CommentService = void 0;
const domain_exception_js_1 = require("../../common/exception/domain.exception.js");
const post_repository_js_1 = require("../../common/repository/post.repository.js");
const user_repository_js_1 = require("../../common/repository/user.repository.js");
const comment_repository_js_1 = require("../../common/repository/comment.repository.js");
const local_service_js_1 = require("../../common/service/local.service.js");
const notification_service_js_1 = require("../../common/service/notification.service.js");
const mongoose_1 = __importDefault(require("mongoose"));
const notificationTypes_enum_js_1 = require("../../common/enum/notificationTypes.enum.js");
const notification_repository_js_1 = require("../../common/repository/notification.repository.js");
const toObjectId_js_1 = require("../../common/utils/toObjectId.js");
class CommentService {
    userRepository;
    notificationRepository;
    postRepository;
    commentRepository;
    notificationService;
    constructor() {
        this.userRepository = new user_repository_js_1.UserRepository();
        this.notificationRepository = new notification_repository_js_1.NotificationRepository();
        this.postRepository = new post_repository_js_1.PostRepository();
        this.commentRepository = new comment_repository_js_1.CommentRepository();
        this.notificationService = notification_service_js_1.notificationService;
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
        const post = await this.postRepository.findById({ id: postId });
        if (!post) {
            throw new domain_exception_js_1.NotFoundException("Post not found");
        }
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
        const postOwnerId = post.userId;
        if (postOwnerId && postOwnerId.toString() !== user._id.toString()) {
            await this.notificationService.notifyUser({
                recipientId: new mongoose_1.default.Types.ObjectId(postOwnerId.toString()),
                senderId: new mongoose_1.default.Types.ObjectId(user._id.toString()),
                targetId: new mongoose_1.default.Types.ObjectId(postId),
                type: notificationTypes_enum_js_1.NotificationsTypesEnum.COMMENT,
                title: "New Comment",
                body: `${user.userName || user.firstName} commented on your post${content ? `: "${content.slice(0, 30)}..."` : ""}`,
            });
        }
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
        const post = await this.postRepository.findById({ id: existingComment.postId.toString() });
        const postOwnerId = post?.userId;
        if (postOwnerId && postOwnerId.toString() !== user._id.toString()) {
            await this.notificationService.notifyUser({
                recipientId: new mongoose_1.default.Types.ObjectId(postOwnerId.toString()),
                senderId: new mongoose_1.default.Types.ObjectId(user._id.toString()),
                targetId: new mongoose_1.default.Types.ObjectId(existingComment.postId.toString()),
                type: notificationTypes_enum_js_1.NotificationsTypesEnum.COMMENT,
                title: "Comment Updated",
                body: `${user.userName || user.firstName} updated their comment on your post`,
            });
        }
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
            await this.notificationRepository.deleteOne({
                filter: {
                    sender_id: user._id,
                    target_id: (0, toObjectId_js_1.toObjectId)(commentId),
                    type: notificationTypes_enum_js_1.NotificationsTypesEnum.COMMENT,
                },
            });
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
        await this.notificationRepository.deleteOne({
            filter: {
                sender_id: user._id,
                target_id: new mongoose_1.default.Types.ObjectId(commentId),
                type: notificationTypes_enum_js_1.NotificationsTypesEnum.COMMENT,
            },
        });
        return comment;
    }
}
exports.CommentService = CommentService;
exports.commentService = new CommentService();
