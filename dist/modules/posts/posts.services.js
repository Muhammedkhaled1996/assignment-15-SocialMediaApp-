"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.postService = exports.PostService = void 0;
const domain_exception_js_1 = require("../../common/exception/domain.exception.js");
const post_repository_js_1 = require("../../common/repository/post.repository.js");
const user_repository_js_1 = require("../../common/repository/user.repository.js");
const cloud_service_js_1 = require("../../common/service/cloud.service.js");
const mongoose_1 = __importDefault(require("mongoose"));
const notification_repository_js_1 = require("../../common/repository/notification.repository.js");
const notificationTypes_enum_js_1 = require("../../common/enum/notificationTypes.enum.js");
const followStatus_enum_js_1 = require("../../common/enum/followStatus.enum.js");
const notification_service_js_1 = require("../../common/service/notification.service.js");
const toObjectId_js_1 = require("../../common/utils/toObjectId.js");
class PostService {
    userRepository;
    notificcationRepository;
    notificationService;
    postRepository;
    constructor() {
        this.userRepository = new user_repository_js_1.UserRepository();
        this.notificationService = notification_service_js_1.notificationService;
        this.notificcationRepository = new notification_repository_js_1.NotificationRepository();
        this.postRepository = new post_repository_js_1.PostRepository();
    }
    getPosts() {
        const posts = this.postRepository.paginate({
            filter: {},
            options: {
                populate: [
                    {
                        path: "userId",
                        select: "_id firstName lastName userName image",
                    },
                    {
                        path: "comments",
                        select: "_id content images createdAt",
                        populate: { path: "userId", select: "_id firstName lastName userName image" },
                    },
                ],
            },
        });
        if (!posts) {
            throw new domain_exception_js_1.NotFoundException("No posts found");
        }
        return posts;
    }
    getUserPosts(userId) {
        const posts = this.postRepository.paginate({
            filter: { userId },
            options: {
                populate: [
                    {
                        path: "userId",
                        select: "_id firstName lastName userName image",
                    },
                    {
                        path: "comments",
                        select: "_id content images createdAt",
                        populate: { path: "userId", select: "_id firstName lastName userName image" },
                    },
                ],
            },
        });
        if (!posts) {
            throw new domain_exception_js_1.NotFoundException("No posts found for this user");
        }
        return posts;
    }
    async getSinglePost(postId) {
        const post = await this.postRepository.findOne({
            filter: { _id: postId },
            options: {
                populate: [
                    {
                        path: "userId",
                        select: "_id firstName lastName userName image",
                    },
                    {
                        path: "comments",
                        select: "_id content images createdAt",
                        populate: { path: "userId", select: "_id firstName lastName userName image" },
                    },
                ],
            },
        });
        if (!post) {
            throw new domain_exception_js_1.NotFoundException("Post not found");
        }
        return post;
    }
    async createPost({ content }, files = [], user) {
        const postId = new mongoose_1.default.Types.ObjectId();
        const images = files.length
            ? await cloud_service_js_1.cloudService.uploadAssets({
                files,
                folder: `Posts/${user._id}/${postId.toString()}`,
            })
            : [];
        const post = await this.postRepository.createOne({
            data: {
                _id: postId,
                userId: user._id,
                content,
                images,
            },
        });
        const acceptedFollowers = user.followers?.filter((f) => f.status === followStatus_enum_js_1.FollowStatus.ACCEPTED) || [];
        if (acceptedFollowers.length > 0) {
            Promise.all(acceptedFollowers.map((follower) => this.notificationService.notifyUser({
                recipientId: new mongoose_1.default.Types.ObjectId(follower.id.toString()),
                senderId: new mongoose_1.default.Types.ObjectId(user._id.toString()),
                targetId: postId,
                type: notificationTypes_enum_js_1.NotificationsTypesEnum.POST,
                title: "New Post",
                body: `${user.userName || user.firstName} shared a new post${content ? `: "${content.slice(0, 30)}..."` : ""}`,
            })));
        }
        return post;
    }
    async updatePost({ content }, files, user, postId) {
        const existingPost = await this.postRepository.findOne({
            filter: { userId: user._id, _id: postId },
        });
        if (!existingPost) {
            throw new domain_exception_js_1.NotFoundException("Post not found");
        }
        let updatedImages = existingPost.images || [];
        if (files?.length > 0) {
            updatedImages = await cloud_service_js_1.cloudService.uploadAssets({
                files,
                folder: `Posts/${existingPost.userId}`,
            });
            if (existingPost.images?.length) {
                await cloud_service_js_1.cloudService.deleteAssets(existingPost.images).catch((err) => {
                    console.error("Failed to delete old images:", err);
                });
            }
        }
        const post = await this.postRepository.updateOne({
            filter: { userId: user._id, _id: postId },
            data: {
                content: content ?? existingPost.content,
                images: updatedImages,
            },
        });
        if (post.modifiedCount === 0) {
            throw new domain_exception_js_1.NotFoundException("Post not found or no changes made");
        }
        if (existingPost.images?.length) {
            await cloud_service_js_1.cloudService.deleteAssets(existingPost.images).catch((err) => {
                console.error("Failed to delete old images:", err);
            });
        }
        return post;
    }
    async deletePost(user, postId, force) {
        if (force) {
            const post = await this.postRepository.findOne({
                filter: {
                    _id: postId,
                    userId: user._id.toString(),
                },
                options: { paranoid: false },
            });
            if (!post) {
                throw new domain_exception_js_1.NotFoundException("Post not found or cannot be permanently deleted");
            }
            await cloud_service_js_1.cloudService
                .deleteFolderByPrefix({ prefix: `Posts/${user._id}/${postId}` })
                .catch((err) => {
                console.error("Failed to delete post folder:", err);
            });
            const result = await this.postRepository.deleteOne({
                filter: { _id: postId, userId: user._id.toString() },
            });
            return result;
        }
        const post = await this.postRepository.updateOne({
            filter: {
                userId: user._id.toString(),
                _id: postId,
                deletedAt: { $exists: false },
            },
            data: { deletedAt: new Date() },
        });
        if (post.modifiedCount === 0) {
            throw new domain_exception_js_1.NotFoundException("Post not found or already in trash");
        }
        return post;
    }
    async likeUnlikePost(user, postId) {
        const existingPost = (await this.postRepository.findOne({
            filter: { _id: postId },
        }));
        if (!existingPost) {
            throw new domain_exception_js_1.NotFoundException("Post not found");
        }
        const isLiked = Array.isArray(existingPost.likes) && existingPost.likes.some((id) => id.toString() === user._id?.toString());
        const updateData = isLiked ? { $pull: { likes: user._id } } : { $addToSet: { likes: user._id } };
        const post = await this.postRepository.updateOne({
            filter: { _id: postId },
            data: updateData,
        });
        if (post.modifiedCount === 0) {
            throw new domain_exception_js_1.NotFoundException("Post not found or no changes made");
        }
        const postOwnerId = existingPost.userId;
        if (postOwnerId && postOwnerId.toString() !== user._id.toString()) {
            if (!isLiked) {
                await this.notificationService.notifyUser({
                    recipientId: new mongoose_1.default.Types.ObjectId(postOwnerId.toString()),
                    senderId: new mongoose_1.default.Types.ObjectId(user._id.toString()),
                    targetId: new mongoose_1.default.Types.ObjectId(postId),
                    type: notificationTypes_enum_js_1.NotificationsTypesEnum.LIKE,
                    title: "New Like",
                    body: `${user.userName || user.firstName} liked your post`,
                });
            }
            else {
                await this.notificcationRepository.deleteOne({
                    filter: {
                        recipient_id: (0, toObjectId_js_1.toObjectId)(postOwnerId.toString()),
                        sender_id: (0, toObjectId_js_1.toObjectId)(user._id.toString()),
                        target_id: (0, toObjectId_js_1.toObjectId)(postId),
                        type: notificationTypes_enum_js_1.NotificationsTypesEnum.LIKE,
                    },
                });
            }
        }
        return post;
    }
    async sharePost(user, postId) {
        const existingPost = (await this.postRepository.findOne({
            filter: { _id: postId },
        }));
        if (!existingPost) {
            throw new domain_exception_js_1.NotFoundException("Post not found");
        }
        const isShared = Array.isArray(existingPost.shares) && existingPost.shares.some((id) => id.toString() === user._id?.toString());
        if (isShared) {
            throw new domain_exception_js_1.ConflictException("Post already shared by this user");
        }
        const post = await this.postRepository.updateOne({
            filter: { _id: postId },
            data: { $addToSet: { shares: user._id } },
        });
        if (post.modifiedCount === 0) {
            throw new domain_exception_js_1.NotFoundException("Post not found or no changes made");
        }
        const postOwnerId = existingPost.userId;
        if (postOwnerId && postOwnerId.toString() !== user._id.toString()) {
            await this.notificationService.notifyUser({
                recipientId: new mongoose_1.default.Types.ObjectId(postOwnerId.toString()),
                senderId: new mongoose_1.default.Types.ObjectId(user._id.toString()),
                targetId: new mongoose_1.default.Types.ObjectId(postId),
                type: notificationTypes_enum_js_1.NotificationsTypesEnum.SHARE,
                title: "Post Shared",
                body: `${user.userName || user.firstName} shared your post`,
            });
        }
        return post;
    }
}
exports.PostService = PostService;
exports.postService = new PostService();
