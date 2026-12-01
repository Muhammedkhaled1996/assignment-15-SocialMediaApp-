"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.commentService = exports.CommentService = void 0;
const domain_exception_js_1 = require("../../common/exception/domain.exception.js");
const post_repository_js_1 = require("../../common/repository/post.repository.js");
const user_repository_js_1 = require("../../common/repository/user.repository.js");
const cloud_service_js_1 = require("../../common/service/cloud.service.js");
const mongoose_1 = __importStar(require("mongoose"));
const notificationTypes_enum_js_1 = require("../../common/enum/notificationTypes.enum.js");
const followStatus_enum_js_1 = require("../../common/enum/followStatus.enum.js");
const notification_service_js_1 = require("../../common/service/notification.service.js");
const node_crypto_1 = require("node:crypto");
const reaction_enum_js_1 = require("../../common/enum/reaction.enum.js");
const comment_repository_js_1 = require("../../common/repository/comment.repository.js");
const toObjectId_js_1 = require("../../common/utils/toObjectId.js");
const notification_services_js_1 = require("../notification/notification.services.js");
class CommentService {
    userRepository;
    notificationService;
    postRepository;
    commentRepository;
    constructor() {
        this.userRepository = new user_repository_js_1.UserRepository();
        this.notificationService = notification_service_js_1.notificationService;
        this.postRepository = new post_repository_js_1.PostRepository();
        this.commentRepository = new comment_repository_js_1.CommentRepository();
    }
    getPrivacy(user) {
        const acceptedFollowingIds = user.followings
            ?.filter((following) => following.status === followStatus_enum_js_1.FollowStatus.ACCEPTED)
            .map((following) => following.id) || [];
        return {
            $or: [
                { privacy: reaction_enum_js_1.PrivacyEnum.PUBLIC },
                { privacy: reaction_enum_js_1.PrivacyEnum.FRIENDS, createdBy: { $in: [user._id, ...acceptedFollowingIds] } },
                { privacy: reaction_enum_js_1.PrivacyEnum.ONLY_ME, createdBy: user._id }
            ]
        };
    }
    async list(user, { page, limit, search }) {
        const comments = await this.commentRepository.paginate({
            filter: {
                ...this.getPrivacy(user)
            },
            page,
            limit
        });
        if (!comments) {
            throw new domain_exception_js_1.NotFoundException("no posts found");
        }
        return comments;
    }
    async create({ postId, content, mentions }, user, files) {
        const post = await this.postRepository.findOne({
            filter: { _id: postId, ...this.getPrivacy(user) },
        });
        if (!post) {
            throw new domain_exception_js_1.NotFoundException("fail to find post");
        }
        const assetId = (0, node_crypto_1.randomUUID)();
        let attachments = [];
        const uniqueMentions = mentions?.length ? [...new Set(mentions.map((id) => id.toString()))] : [];
        if (uniqueMentions.length &&
            (await this.userRepository.find({ filter: { _id: { $in: uniqueMentions } } })).length !== uniqueMentions.length) {
            throw new domain_exception_js_1.NotFoundException("Some of mentions accounts not exists");
        }
        if (files?.length) {
            attachments = await cloud_service_js_1.cloudService.uploadAssets({
                files,
                folder: `Post/${post.assetId}/Comments/${assetId}`,
            });
        }
        const comment = await this.commentRepository.createOne({
            data: {
                postId,
                assetId,
                content,
                attachments,
                mentions: uniqueMentions,
                createdBy: user._id,
            },
        });
        const senderName = user.userName || user.firstName;
        const commentPreview = content ? `: "${content.slice(0, 30)}..."` : "";
        const senderId = new mongoose_1.default.Types.ObjectId(user._id.toString());
        const targetId = new mongoose_1.default.Types.ObjectId(comment._id.toString());
        const postOwnerId = post.createdBy.toString();
        if (postOwnerId !== user._id.toString()) {
            await this.notificationService.notifyUser({
                recipientId: new mongoose_1.default.Types.ObjectId(postOwnerId),
                senderId,
                targetId,
                type: notificationTypes_enum_js_1.NotificationsTypesEnum.COMMENT,
                title: "New Comment",
                body: `${senderName} commented on your post${commentPreview}`,
            });
        }
        const mentionRecipients = uniqueMentions.filter((id) => id !== user._id.toString() && id !== postOwnerId);
        if (mentionRecipients.length > 0) {
            await Promise.all(mentionRecipients.map((recipientId) => this.notificationService.notifyUser({
                recipientId: new mongoose_1.default.Types.ObjectId(recipientId),
                senderId,
                targetId,
                type: notificationTypes_enum_js_1.NotificationsTypesEnum.MENTION,
                title: "New Mention",
                body: `${senderName} mentioned you in a comment${commentPreview}`,
            })));
        }
        return comment;
    }
    async reply({ postId, content, mentions, commentId }, user, files) {
        const parentComment = await this.commentRepository.findOne({
            filter: { _id: commentId },
            options: { populate: { path: "postId", match: { ...this.getPrivacy(user) } } }
        });
        if (!parentComment?.postId) {
            throw new domain_exception_js_1.NotFoundException("fail to find comment");
        }
        const assetId = (0, node_crypto_1.randomUUID)();
        let attachments = [];
        if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions.length) {
            throw new domain_exception_js_1.NotFoundException("Some of mentions accounts not exists");
        }
        if (files?.length) {
            attachments = await cloud_service_js_1.cloudService.uploadAssets({
                files,
                folder: `Post/${postId.toString()}/Comments/${parentComment.assetId}`,
            });
        }
        const comment = await this.commentRepository.createOne({
            data: {
                postId,
                assetId,
                content,
                attachments,
                mentions,
                commentId,
                createdBy: user._id,
            }
        });
        const acceptedFollowersIds = (user.followers || [])
            .filter((follower) => follower.status === followStatus_enum_js_1.FollowStatus.ACCEPTED &&
            follower.id.toString() !== user._id.toString())
            .map((follower) => follower.id);
        if (acceptedFollowersIds.length > 0) {
            const senderName = user.userName || user.firstName;
            const postPreview = content ? `: "${content.slice(0, 30)}..."` : "";
            await Promise.all(acceptedFollowersIds.map((followerId) => this.notificationService.notifyUser({
                recipientId: new mongoose_1.default.Types.ObjectId(followerId.toString()),
                senderId: new mongoose_1.default.Types.ObjectId(user._id.toString()),
                targetId: new mongoose_1.default.Types.ObjectId(postId.toString()),
                type: notificationTypes_enum_js_1.NotificationsTypesEnum.NEW_POST,
                title: "New Post",
                body: `${senderName} published a new post${postPreview}`,
            })));
        }
        return comment;
    }
    async update({ commentId, parentCommentId }, { content, mentions = [], removeAttachments = [], removeMentions = [], }, user, files = []) {
        const uniqueMentions = [...new Set(mentions)];
        if (uniqueMentions.length) {
            const foundUsers = await this.userRepository.find({
                filter: { _id: { $in: uniqueMentions } },
            });
            if (foundUsers.length !== uniqueMentions.length) {
                throw new domain_exception_js_1.NotFoundException("Some mentioned accounts do not exist");
            }
        }
        const filter = { _id: commentId, createdBy: user._id };
        if (parentCommentId) {
            filter.commentId = parentCommentId;
        }
        const comment = await this.commentRepository.findOne({ filter });
        if (!comment) {
            throw new domain_exception_js_1.NotFoundException(parentCommentId ? "Invalid reply ID" : "Invalid comment ID");
        }
        const post = await this.postRepository.findOne({
            filter: { _id: comment.postId, ...this.getPrivacy(user) },
        });
        if (!post) {
            throw new domain_exception_js_1.NotFoundException("Fail to find post");
        }
        const existingAttachments = comment.attachments ?? [];
        const validRemoveAttachments = removeAttachments.filter((ele) => existingAttachments.includes(ele));
        const attachmentsLength = existingAttachments.length + files.length - validRemoveAttachments.length;
        if (attachmentsLength > 10) {
            throw new domain_exception_js_1.BadRequestException("Comment cannot hold more than 10 files");
        }
        const updatedContent = content ?? comment.content ?? "";
        if (!updatedContent.trim().length && attachmentsLength < 1) {
            throw new domain_exception_js_1.BadRequestException("Comment cannot be empty");
        }
        let newAttachments = [];
        if (files.length) {
            newAttachments = await cloud_service_js_1.cloudService.uploadAssets({
                files,
                folder: `Post/${post.assetId}/Comments/${comment.assetId}`,
            });
        }
        const uComment = await this.commentRepository.findOneAndUpdate({
            filter: {
                ...filter,
                $expr: {
                    $lte: [
                        {
                            $size: {
                                $setUnion: [
                                    { $setDifference: [{ $ifNull: ["$attachments", []] }, removeAttachments] },
                                    newAttachments,
                                ],
                            },
                        },
                        10,
                    ],
                },
            },
            data: [
                {
                    $set: {
                        content: updatedContent,
                        mentions: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        { $ifNull: ["$mentions", []] },
                                        removeMentions.map((ele) => (0, toObjectId_js_1.toObjectId)(ele)),
                                    ],
                                },
                                uniqueMentions.map((ele) => (0, toObjectId_js_1.toObjectId)(ele)),
                            ],
                        },
                        attachments: {
                            $setUnion: [
                                {
                                    $setDifference: [{ $ifNull: ["$attachments", []] }, removeAttachments],
                                },
                                newAttachments,
                            ],
                        },
                    },
                },
            ],
            options: { updatePipeline: true, new: true },
        });
        if (!uComment) {
            if (newAttachments.length) {
                await cloud_service_js_1.cloudService.deleteAssets(newAttachments);
            }
            throw new domain_exception_js_1.NotFoundException("Failed to update comment");
        }
        if (validRemoveAttachments.length) {
            await cloud_service_js_1.cloudService.deleteAssets(validRemoveAttachments);
        }
        return uComment.toJSON();
    }
    async react(user, { commentId, parentCommentId }, { reaction }) {
        const filter = { _id: commentId };
        if (parentCommentId) {
            filter.commentId = parentCommentId;
        }
        const existingComment = await this.commentRepository.findOne({
            filter,
            options: { populate: { path: "postId", match: { ...this.getPrivacy(user) } } },
        });
        if (!existingComment?.postId) {
            throw new domain_exception_js_1.NotFoundException(parentCommentId ? "Reply not found" : "Comment not found");
        }
        const userId = new mongoose_1.Types.ObjectId(user._id);
        const comment = await this.commentRepository.findOneAndUpdate({
            filter,
            data: [
                {
                    $set: {
                        reactions: {
                            $let: {
                                vars: {
                                    currentReactions: { $ifNull: ["$reactions", []] },
                                    userReactions: {
                                        $filter: {
                                            input: { $ifNull: ["$reactions", []] },
                                            as: "item",
                                            cond: { $eq: ["$$item.createdBy", userId] },
                                        },
                                    },
                                },
                                in: {
                                    $cond: [
                                        { $gt: [{ $size: "$$userReactions" }, 0] },
                                        {
                                            $cond: [
                                                { $eq: [{ $first: "$$userReactions.reaction" }, reaction] },
                                                {
                                                    $filter: {
                                                        input: "$$currentReactions",
                                                        as: "item",
                                                        cond: { $ne: ["$$item.createdBy", userId] },
                                                    },
                                                },
                                                {
                                                    $map: {
                                                        input: "$$currentReactions",
                                                        as: "item",
                                                        in: {
                                                            $cond: [
                                                                { $eq: ["$$item.createdBy", userId] },
                                                                {
                                                                    $mergeObjects: [
                                                                        "$$item",
                                                                        { reaction, updatedAt: "$$NOW" },
                                                                    ],
                                                                },
                                                                "$$item",
                                                            ],
                                                        },
                                                    },
                                                },
                                            ],
                                        },
                                        {
                                            $concatArrays: [
                                                "$$currentReactions",
                                                [
                                                    {
                                                        createdBy: userId,
                                                        reaction,
                                                        createdAt: "$$NOW",
                                                        updatedAt: "$$NOW",
                                                    },
                                                ],
                                            ],
                                        },
                                    ],
                                },
                            },
                        },
                    },
                },
            ],
            options: { updatePipeline: true, new: true },
        });
        if (!comment) {
            throw new domain_exception_js_1.NotFoundException("Failed to react to comment");
        }
        return comment.toJSON();
    }
    async delete(user, commentId, force = false) {
        const comment = await this.commentRepository.findOne({
            filter: {
                _id: commentId,
                ...(force ? { paranoid: false } : {}),
            },
        });
        if (!comment) {
            throw new domain_exception_js_1.NotFoundException(force ? "Comment not found" : "Comment not found or already deleted");
        }
        const post = await this.postRepository.findOne({
            filter: {
                _id: comment.postId,
                ...(force ? { paranoid: false } : {}),
            },
        });
        const isCommentOwner = comment.createdBy.toString() === user._id.toString();
        const isPostOwner = post?.createdBy.toString() === user._id.toString();
        if (!isCommentOwner && !isPostOwner) {
            throw new domain_exception_js_1.BadRequestException("You are not authorized to delete this comment");
        }
        const childReplies = await this.commentRepository.find({
            filter: { commentId: comment._id, paranoid: false },
        });
        const targetIdsToDelete = [
            comment._id,
            ...childReplies.map((reply) => reply._id),
        ];
        await notification_services_js_1.notificationServiceController.deleteByTargetIds(targetIdsToDelete);
        if (force) {
            if (post) {
                if (comment.attachments?.length) {
                    await cloud_service_js_1.cloudService.deleteFolderByPrefix({
                        prefix: `Post/${post.assetId}/Comments/${comment.assetId}`,
                    });
                }
                for (const reply of childReplies) {
                    if (reply.attachments?.length) {
                        await cloud_service_js_1.cloudService.deleteFolderByPrefix({
                            prefix: `Post/${post.assetId}/Comments/${reply.assetId}`,
                        });
                    }
                }
            }
            if (childReplies.length) {
                await this.commentRepository.deleteMany({
                    filter: { commentId: comment._id, force: true },
                });
            }
            await this.commentRepository.findOneAndDelete({
                filter: { _id: commentId, force: true },
            });
            return { message: "Comment permanently deleted" };
        }
        const deletedComment = await this.commentRepository.findOneAndUpdate({
            filter: { _id: commentId },
            data: { deletedAt: new Date() },
            options: { new: true },
        });
        return deletedComment.toJSON();
    }
}
exports.CommentService = CommentService;
exports.commentService = new CommentService();
