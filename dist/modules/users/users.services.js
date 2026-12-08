"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userService = exports.UserService = void 0;
const followStatus_enum_js_1 = require("../../common/enum/followStatus.enum.js");
const domain_exception_js_1 = require("../../common/exception/domain.exception.js");
const user_repository_js_1 = require("../../common/repository/user.repository.js");
const encryption_security_js_1 = require("../../common/security/encryption.security.js");
const cloud_service_1 = require("./../../common/service/cloud.service");
const local_service_js_1 = require("../../common/service/local.service.js");
const notification_service_1 = require("./../../common/service/notification.service");
const notificationTypes_enum_js_1 = require("../../common/enum/notificationTypes.enum.js");
const chat_repository_js_1 = require("../../common/repository/chat.repository.js");
const chatTypes_enum_js_1 = require("../../common/enum/chatTypes.enum.js");
const userPopulate = [
    { path: "followers.id" },
    { path: "followings.id" }
];
class UserService {
    chatRepository;
    userRepository;
    notificationService;
    cloudService;
    localService;
    constructor() {
        this.userRepository = new user_repository_js_1.UserRepository();
        this.notificationService = notification_service_1.notificationService;
        this.cloudService = cloud_service_1.cloudService;
        this.localService = local_service_js_1.localService;
        this.chatRepository = new chat_repository_js_1.ChatRepository();
    }
    async Profile(user) {
        const groups = await this.chatRepository.find({
            filter: {
                participants: { $elemMatch: { $eq: user._id } },
                type: chatTypes_enum_js_1.ChatTypeEnum.GROUP
            }
        });
        await user.populate(userPopulate);
        return { user: user.toJSON(), groups };
    }
    async profileImage(file, user) {
        if (!file) {
            throw new domain_exception_js_1.BadRequestException("No image was uploaded or path is missing");
        }
        if (user.image) {
            await cloud_service_1.cloudService.deleteAsset(user.image);
        }
        user.image = await cloud_service_1.cloudService.uploadAsset({ file, folder: `User/${user._id.toString()}/profile` });
        await user.save();
        await user.populate(userPopulate);
        return user;
    }
    async preSignedUrl({ ContentType, OriginalName }, user) {
        const oldImageProfile = user.image;
        if (oldImageProfile) {
            await cloud_service_1.cloudService.deleteAsset(oldImageProfile);
        }
        const { key, url } = await cloud_service_1.cloudService.createPreSignedUploadAssetURL({
            OriginalName,
            ContentType,
            folder: `User/${user._id.toString()}/profile`,
            expiresIn: 30,
        });
        return url;
    }
    async coverImages(files, user) {
        if (!files?.length) {
            throw new domain_exception_js_1.BadRequestException("No image was uploaded or path is missing");
        }
        const oldCoverImages = user.coverImage;
        if (oldCoverImages?.length) {
            await cloud_service_1.cloudService.deleteAssets(oldCoverImages);
        }
        user.coverImage = await cloud_service_1.cloudService.uploadAssets({ files, folder: `User/${user._id.toString()}/cover` });
        await user.save();
        await user.populate(userPopulate);
        return user;
    }
    async update(user, { userName, phone, gender }) {
        const existingUser = await this.userRepository.findById({ id: user.id });
        if (!existingUser) {
            throw new domain_exception_js_1.NotFoundException("user not found");
        }
        if (userName) {
            existingUser.userName = userName;
            await existingUser.save();
        }
        if (phone) {
            existingUser.phone = await (0, encryption_security_js_1.encryption)(phone);
            await existingUser.save();
        }
        if (gender == 0 || gender == 1) {
            existingUser.gender = gender;
            await existingUser.save();
        }
        await existingUser.populate(userPopulate);
        return existingUser;
    }
    async followUser(user, targetUserId, FCM) {
        const followerId = user._id.toString();
        if (followerId === targetUserId) {
            throw new domain_exception_js_1.BadRequestException("You cannot follow yourself");
        }
        const existingFollower = await this.userRepository.findById({ id: followerId });
        const existingFollowing = await this.userRepository.findById({ id: targetUserId });
        if (!existingFollower || !existingFollowing) {
            throw new domain_exception_js_1.NotFoundException("user not found");
        }
        const isAlreadyFollowing = existingFollower.followings?.some((f) => f.id.toString() === existingFollowing._id.toString());
        if (isAlreadyFollowing) {
            throw new domain_exception_js_1.ConflictException("Already following or follow request already sent");
        }
        const status = existingFollowing.isPrivate ? followStatus_enum_js_1.FollowStatus.PENDING : followStatus_enum_js_1.FollowStatus.ACCEPTED;
        existingFollower.followings = existingFollower.followings || [];
        existingFollowing.followers = existingFollowing.followers || [];
        existingFollower.followings.push({
            id: existingFollowing._id,
            status,
            createdAt: new Date(),
        });
        existingFollowing.followers.push({
            id: existingFollower._id,
            status,
            createdAt: new Date(),
        });
        await existingFollower.save();
        await existingFollowing.save();
        if (FCM) {
            await this.notificationService.addFCM({ userId: followerId, FCMToken: FCM });
        }
        await this.notificationService.notifyUser({
            recipientId: existingFollowing._id,
            senderId: existingFollower._id,
            targetId: existingFollower._id,
            type: notificationTypes_enum_js_1.NotificationsTypesEnum.FOLLOW,
            title: existingFollowing.isPrivate ? "Follow Request" : "New Follower",
            body: `${existingFollower.userName || existingFollower.firstName} ${existingFollowing.isPrivate ? "requested to follow you" : "started following you"}`,
        });
        return;
    }
    async unFollowUser(followerId, { id }) {
        if (followerId === id) {
            throw new domain_exception_js_1.BadRequestException("You cannot unfollow yourself");
        }
        const existingFollower = await this.userRepository.findById({ id: followerId });
        const existingFollowing = await this.userRepository.findById({ id: id });
        if (!existingFollower || !existingFollowing) {
            throw new domain_exception_js_1.NotFoundException("user not found");
        }
        const isFollowing = existingFollower.followings?.some((f) => f.id.toString() === existingFollowing._id.toString());
        if (!isFollowing) {
            throw new domain_exception_js_1.BadRequestException("You are not following this user");
        }
        existingFollower.followings = existingFollower.followings?.filter((f) => f.id.toString() !== existingFollowing._id.toString());
        existingFollowing.followers = existingFollowing.followers?.filter((f) => f.id.toString() !== existingFollower._id.toString());
        await existingFollower.save();
        await existingFollowing.save();
        return;
    }
    async getPendingFollowRequests(userId) {
        const existingUser = await this.userRepository.findById({
            id: userId,
            options: {
                populate: {
                    path: "followers.id",
                    select: "_id firstName lastName userName image",
                },
            },
        });
        if (!existingUser) {
            throw new domain_exception_js_1.NotFoundException("user not found");
        }
        const pendingFollowRequests = existingUser.followers?.filter((f) => f.status === followStatus_enum_js_1.FollowStatus.PENDING) || [];
        return pendingFollowRequests;
    }
    async acceptFollowRequest(userId, { id }) {
        if (userId === id) {
            throw new domain_exception_js_1.BadRequestException("Invalid operation");
        }
        const user = await this.userRepository.findById({ id: userId });
        const requester = await this.userRepository.findById({ id });
        if (!user || !requester) {
            throw new domain_exception_js_1.NotFoundException("user not found");
        }
        const hasPendingRequest = user.followers?.some((f) => f.id.toString() === requester._id.toString() && f.status === followStatus_enum_js_1.FollowStatus.PENDING);
        if (!hasPendingRequest) {
            throw new domain_exception_js_1.NotFoundException("No pending follow request from this user");
        }
        user.followers = user.followers?.map((f) => f.id.toString() === requester._id.toString() ? { ...f, status: followStatus_enum_js_1.FollowStatus.ACCEPTED } : f);
        requester.followings = requester.followings?.map((f) => f.id.toString() === user._id.toString() ? { ...f, status: followStatus_enum_js_1.FollowStatus.ACCEPTED } : f);
        await user.save();
        await requester.save();
        await this.notificationService.notifyUser({
            recipientId: requester._id,
            senderId: user._id,
            targetId: user._id,
            type: notificationTypes_enum_js_1.NotificationsTypesEnum.FOLLOW,
            title: "Follow Request Accepted",
            body: `${user.userName || user.firstName} accepted your follow request`,
        });
        await user.populate(userPopulate);
        return user;
    }
    async rejectFollowRequest(userId, { id }) {
        if (userId === id) {
            throw new domain_exception_js_1.BadRequestException("Invalid operation");
        }
        const user = await this.userRepository.findById({ id: userId });
        const requester = await this.userRepository.findById({ id: id });
        if (!user || !requester) {
            throw new domain_exception_js_1.NotFoundException("user not found");
        }
        const hasPendingRequest = user.followers?.some((f) => f.id.toString() === requester._id.toString() && f.status === followStatus_enum_js_1.FollowStatus.PENDING);
        if (!hasPendingRequest) {
            throw new domain_exception_js_1.NotFoundException("No pending follow request from this user");
        }
        user.followers = user.followers?.filter((f) => f.id.toString() !== requester._id.toString());
        requester.followings = requester.followings?.filter((f) => f.id.toString() !== user._id.toString());
        await user.save();
        await requester.save();
        return;
    }
    async togglePrivate(userId) {
        const existingUser = await this.userRepository.findById({ id: userId });
        if (!existingUser) {
            throw new domain_exception_js_1.NotFoundException("user not found");
        }
        existingUser.isPrivate = !existingUser.isPrivate;
        await existingUser.save();
        return;
    }
    async searchUser({ search }, userId, page = 1, limit = 10) {
        console.log({ search });
        if (!search || !search.trim()) {
            throw new domain_exception_js_1.BadRequestException("Search keyword is required");
        }
        const trimmedSearch = search.trim();
        const escapedSearch = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const nameParts = trimmedSearch.split(/\s+/).filter(Boolean);
        const orConditions = [
            { firstName: { $regex: escapedSearch, $options: "i" } },
            { lastName: { $regex: escapedSearch, $options: "i" } },
            { email: { $regex: escapedSearch, $options: "i" } },
            { phone: { $regex: escapedSearch, $options: "i" } },
        ];
        if (nameParts.length >= 2) {
            const [firstNamePart, ...restParts] = nameParts;
            const first = (firstNamePart || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const rest = restParts.join(" ").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            orConditions.push({
                $and: [{ firstName: { $regex: first, $options: "i" } }, { lastName: { $regex: rest, $options: "i" } }],
            });
        }
        const result = await this.userRepository.paginate({
            filter: {
                $or: orConditions,
                _id: { $ne: userId },
            },
            options: {
                populate: userPopulate,
                select: "firstName lastName email phone image isPrivate",
            },
            page,
            limit,
        });
        return result;
    }
    async suggestions(userId) {
        const existingUser = await this.userRepository.paginate({
            filter: {
                _id: { $ne: userId },
                "followings.id": { $ne: userId },
                "followers.id": { $ne: userId },
            },
            options: userPopulate,
            page: 1,
            limit: 10,
        });
        if (!existingUser.docs) {
            throw new domain_exception_js_1.NotFoundException("user not found");
        }
        return existingUser;
    }
}
exports.UserService = UserService;
exports.userService = new UserService();
