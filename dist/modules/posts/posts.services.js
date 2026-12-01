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
exports.postService = exports.PostService = void 0;
const domain_exception_js_1 = require("../../common/exception/domain.exception.js");
const post_repository_js_1 = require("../../common/repository/post.repository.js");
const user_repository_js_1 = require("../../common/repository/user.repository.js");
const cloud_service_js_1 = require("../../common/service/cloud.service.js");
const mongoose_1 = __importStar(require("mongoose"));
const notificationTypes_enum_js_1 = require("../../common/enum/notificationTypes.enum.js");
const followStatus_enum_js_1 = require("../../common/enum/followStatus.enum.js");
const notification_service_js_1 = require("../../common/service/notification.service.js");
const toObjectId_js_1 = require("../../common/utils/toObjectId.js");
const node_crypto_1 = require("node:crypto");
const reaction_enum_js_1 = require("../../common/enum/reaction.enum.js");
class PostService {
    userRepository;
    notificationService;
    postRepository;
    constructor() {
        this.userRepository = new user_repository_js_1.UserRepository();
        this.notificationService = notification_service_js_1.notificationService;
        this.postRepository = new post_repository_js_1.PostRepository();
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
        const privacyFilter = this.getPrivacy(user);
        const filter = search
            ? {
                $and: [
                    privacyFilter,
                    {
                        content: { $regex: search, $options: "i" },
                    },
                ],
            }
            : privacyFilter;
        const posts = await this.postRepository.paginate({
            filter,
            page,
            limit,
            options: {
                sort: { createdAt: -1 },
                populate: [
                    { path: "createdBy", select: "userName firstName lastName profilePicture" },
                    {
                        path: "comments",
                        match: { commentId: { $exists: false } },
                        populate: [
                            { path: "createdBy", select: "userName firstName lastName profilePicture" },
                            { path: "replies", populate: { path: "replies" } },
                        ],
                    },
                ],
            },
        });
        if (!posts) {
            throw new domain_exception_js_1.NotFoundException("no posts found");
        }
        return posts;
    }
    async create({ allowShare, privacy, content, mentions }, user, files) {
        const assetId = (0, node_crypto_1.randomUUID)();
        let attachments = [];
        if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions.length) {
            throw new domain_exception_js_1.NotFoundException("Some of mentions accounts not exists");
        }
        if (files?.length) {
            attachments = await cloud_service_js_1.cloudService.uploadAssets({
                files,
                folder: `Posts/${assetId}`,
            });
        }
        const post = await this.postRepository.createOne({
            data: {
                assetId,
                content,
                attachments,
                allowShare,
                privacy,
                mentions,
                createdBy: user._id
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
                targetId: new mongoose_1.default.Types.ObjectId(post._id.toString()),
                type: notificationTypes_enum_js_1.NotificationsTypesEnum.NEW_POST,
                title: "New Post",
                body: `${senderName} published a new post${postPreview}`,
            })));
        }
        return post;
    }
    async update({ postId }, { allowShare, privacy, content, mentions = [], removeAttachments = [], removeMentions = [], }, user, files = []) {
        const uniqueMentions = [...new Set(mentions)];
        if (uniqueMentions.length) {
            const foundUsers = await this.userRepository.find({
                filter: { _id: { $in: uniqueMentions } },
            });
            if (foundUsers.length !== uniqueMentions.length) {
                throw new domain_exception_js_1.NotFoundException('Some mentioned accounts do not exist');
            }
        }
        const post = await this.postRepository.findOne({
            filter: { _id: postId, createdBy: user._id },
        });
        if (!post) {
            throw new domain_exception_js_1.NotFoundException('Invalid post ID');
        }
        const existingAttachments = post.attachments ?? [];
        const validRemoveAttachments = removeAttachments.filter((ele) => existingAttachments.includes(ele));
        const postAttachmentsLength = existingAttachments.length + files.length - validRemoveAttachments.length;
        if (postAttachmentsLength > 10) {
            throw new domain_exception_js_1.BadRequestException('Post cannot hold more than 10 files');
        }
        const postContent = content ?? post.content ?? '';
        if (!postContent.trim().length && postAttachmentsLength < 1) {
            throw new domain_exception_js_1.BadRequestException('Post cannot be empty');
        }
        let newAttachments = [];
        if (files.length) {
            newAttachments = await cloud_service_js_1.cloudService.uploadAssets({
                files,
                folder: `Posts/${post.assetId}`,
            });
        }
        const uPost = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId, createdBy: user._id,
                $expr: {
                    $lte: [
                        {
                            $size: {
                                $setUnion: [
                                    { $setDifference: [{ $ifNull: ['$attachments', []] }, removeAttachments] },
                                    newAttachments,
                                ],
                            },
                        },
                        10,
                    ]
                }
            },
            data: [
                {
                    $set: {
                        allowShare: allowShare ?? post.allowShare,
                        privacy: privacy ?? post.privacy,
                        content: postContent,
                        mentions: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        { $ifNull: ['$mentions', []] },
                                        removeMentions.map((ele) => (0, toObjectId_js_1.toObjectId)(ele)),
                                    ],
                                },
                                uniqueMentions.map((ele) => (0, toObjectId_js_1.toObjectId)(ele)),
                            ],
                        },
                        attachments: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        "$attachments",
                                        removeAttachments,
                                    ],
                                },
                                newAttachments,
                            ],
                        },
                    },
                },
            ],
            options: { updatePipeline: true, new: true },
        });
        if (!uPost) {
            if (newAttachments.length) {
                await cloud_service_js_1.cloudService.deleteAssets(newAttachments);
            }
            throw new domain_exception_js_1.NotFoundException('Invalid post');
        }
        if (validRemoveAttachments.length) {
            await cloud_service_js_1.cloudService.deleteAssets(validRemoveAttachments);
        }
        return uPost.toJSON();
    }
    async react(user, { postId }, { reaction }) {
        const userId = new mongoose_1.Types.ObjectId(user._id);
        const post = await this.postRepository.findOneAndUpdate({
            filter: { _id: postId, ...this.getPrivacy(user) },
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
                                            cond: { $eq: ["$$item.createdBy", userId] }
                                        }
                                    }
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
                                                        cond: { $ne: ["$$item.createdBy", userId] }
                                                    }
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
                                                                        {
                                                                            reaction,
                                                                            updatedAt: "$$NOW"
                                                                        }
                                                                    ]
                                                                },
                                                                "$$item"
                                                            ]
                                                        }
                                                    }
                                                }
                                            ]
                                        },
                                        {
                                            $concatArrays: [
                                                "$$currentReactions",
                                                [
                                                    {
                                                        createdBy: userId,
                                                        reaction,
                                                        createdAt: "$$NOW",
                                                        updatedAt: "$$NOW"
                                                    }
                                                ]
                                            ]
                                        }
                                    ]
                                }
                            }
                        }
                    }
                }
            ],
            options: {
                updatePipeline: true,
                new: true
            }
        });
        if (!post) {
            throw new domain_exception_js_1.NotFoundException("fail to find post");
        }
        return post.toJSON();
    }
    async getById(user, postId) {
        const post = await this.postRepository.findOne({
            filter: {
                _id: postId,
                ...this.getPrivacy(user),
            },
            options: {
                populate: [
                    { path: "createdBy", select: "userName firstName lastName profilePicture" },
                    {
                        path: "comments",
                        match: { commentId: { $exists: false } },
                        populate: { path: "replies", populate: { path: "replies" } },
                    },
                ],
            },
        });
        if (!post) {
            throw new domain_exception_js_1.NotFoundException("Post not found or you don't have permission to view it");
        }
        return post.toJSON();
    }
    async delete(user, postId, force = false) {
        if (force) {
            const post = await this.postRepository.findOne({
                filter: {
                    _id: postId,
                    createdBy: user._id,
                    paranoid: false,
                },
            });
            if (!post) {
                throw new domain_exception_js_1.NotFoundException("Post not found");
            }
            if (post.attachments?.length) {
                await cloud_service_js_1.cloudService.deleteFolderByPrefix({ prefix: `Posts/${post.assetId}` });
            }
            await this.postRepository.findOneAndDelete({
                filter: {
                    _id: postId,
                    createdBy: user._id,
                    force: true,
                },
            });
            return { message: "Post permanently deleted" };
        }
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                createdBy: user._id,
            },
            data: {
                deletedAt: new Date(),
            },
            options: { new: true },
        });
        if (!post) {
            throw new domain_exception_js_1.NotFoundException("Post not found or already deleted");
        }
        return post.toJSON();
    }
    async share(user, postId, content) {
        const originalPost = await this.postRepository.findOne({
            filter: {
                _id: postId,
                ...this.getPrivacy(user),
            },
        });
        if (!originalPost) {
            throw new domain_exception_js_1.NotFoundException("Post not found");
        }
        if (originalPost.allowShare === false) {
            throw new domain_exception_js_1.BadRequestException("Sharing is disabled for this post");
        }
        const userId = new mongoose_1.Types.ObjectId(user._id);
        const alreadyShared = originalPost.sharedBy?.some((id) => id.toString() === userId.toString());
        if (alreadyShared) {
            throw new domain_exception_js_1.BadRequestException("You have already shared this post");
        }
        const updatedOriginal = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                sharedBy: { $ne: userId },
            },
            data: {
                $addToSet: { sharedBy: userId },
            },
            options: { new: true },
        });
        if (!updatedOriginal) {
            throw new domain_exception_js_1.BadRequestException("You have already shared this post");
        }
        const sharedPost = await this.postRepository.createOne({
            data: {
                assetId: (0, node_crypto_1.randomUUID)(),
                content: content || originalPost.content,
                attachments: originalPost.attachments,
                allowShare: true,
                privacy: reaction_enum_js_1.PrivacyEnum.PUBLIC,
                createdBy: user._id,
            },
        });
        if (originalPost.createdBy.toString() !== userId.toString()) {
            const senderName = user.userName || user.firstName;
            await this.notificationService.notifyUser({
                recipientId: new mongoose_1.default.Types.ObjectId(originalPost.createdBy.toString()),
                senderId: userId,
                targetId: new mongoose_1.default.Types.ObjectId(originalPost._id.toString()),
                type: notificationTypes_enum_js_1.NotificationsTypesEnum.NEW_POST,
                title: "Post Shared",
                body: `${senderName} shared your post`,
            });
        }
        return sharedPost.toJSON();
    }
}
exports.PostService = PostService;
exports.postService = new PostService();
