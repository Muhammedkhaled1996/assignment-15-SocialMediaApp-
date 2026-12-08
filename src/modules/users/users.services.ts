import { FollowStatus } from "../../common/enum/followStatus.enum.js";
import { BadRequestException, ConflictException, NotFoundException } from "../../common/exception/domain.exception.js";
import { IPagination } from "../../common/interface/pagination.interface.js";
import { IFollowItem, IUser } from "../../common/interface/user.interface.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { encryption } from "../../common/security/encryption.security.js";
import { IFile } from "../../common/types/file.type.js";
import { HUser } from "../../DB/module/user.model.js";
import { updateDto } from "./dto/user.dto.js";
import { cloudService, CloudService } from "./../../common/service/cloud.service";
import { localService, LocalService } from "../../common/service/local.service.js";
import { NotificationService, notificationService } from "./../../common/service/notification.service";
import { NotificationsTypesEnum } from "../../common/enum/notificationTypes.enum.js";
import { ChatRepository } from "../../common/repository/chat.repository.js";
import { ChatTypeEnum } from "../../common/enum/chatTypes.enum.js";
import { IChat } from './../../common/interface/chat.interface';

const userPopulate = [
  { path: "followers.id" },
  { path: "followings.id" }
]


export class UserService {
  private chatRepository: ChatRepository;
  private userRepository: UserRepository;
  private notificationService: NotificationService;
  private readonly cloudService: CloudService;
  private readonly localService: LocalService;
  constructor() {
    this.userRepository = new UserRepository();
    this.notificationService = notificationService;
    this.cloudService = cloudService;
    this.localService = localService;
    this.chatRepository = new ChatRepository()
  }

  // get profile
  async Profile(user: HUser): Promise<{ user: IUser, groups: IChat[] }> {
    const groups = await this.chatRepository.find({
      filter: {
        participants: { $elemMatch: { $eq: user._id } },
        type: ChatTypeEnum.GROUP
      }
    })
    await user.populate(userPopulate)
    return { user: user.toJSON(), groups };
  }

  // insert profile image
  async profileImage(file: IFile | undefined, user: HUser): Promise<HUser> {
    if (!file) {
      throw new BadRequestException("No image was uploaded or path is missing");
    }

    if (user.image) {
      await cloudService.deleteAsset(user.image);
    }

    user.image = await cloudService.uploadAsset({ file, folder: `User/${user._id.toString()}/profile` });
    await user.save();
    await user.populate(userPopulate)
    return user;
  }

  // create preSigned url to upload profile image
  async preSignedUrl(
    { ContentType, OriginalName }: { ContentType: string; OriginalName: string },
    user: HUser,
  ): Promise<string> {
    const oldImageProfile = user.image;

    if (oldImageProfile) {
      await cloudService.deleteAsset(oldImageProfile);
    }

    const { key, url } = await cloudService.createPreSignedUploadAssetURL({
      OriginalName,
      ContentType,
      folder: `User/${user._id.toString()}/profile`,
      expiresIn: 30,
    });

    return url;
  }

  async coverImages(files: IFile[] | undefined, user: HUser): Promise<HUser> {
    if (!files?.length) {
      throw new BadRequestException("No image was uploaded or path is missing");
    }

    const oldCoverImages = user.coverImage;
    if (oldCoverImages?.length) {
      await cloudService.deleteAssets(oldCoverImages);
    }

    user.coverImage = await cloudService.uploadAssets({ files, folder: `User/${user._id.toString()}/cover` });
    await user.save();
    await user.populate(userPopulate)
    return user;
  }

  // update user
  async update(user: IUser & { id?: string }, { userName, phone, gender }: updateDto["body"]) {
    const existingUser = await this.userRepository.findById({ id: user.id as string });

    if (!existingUser) {
      throw new NotFoundException("user not found");
    }

    if (userName) {
      existingUser.userName = userName;
      await existingUser.save();
    }
    if (phone) {
      existingUser.phone = await encryption(phone);
      await existingUser.save();
    }
    if (gender == 0 || gender == 1) {
      existingUser.gender = gender;
      await existingUser.save();
    }
    await existingUser.populate(userPopulate)
    return existingUser;
  }

  // follow user
  async followUser(user: HUser, targetUserId: string, FCM?: string) {
    const followerId = user._id.toString();

    if (followerId === targetUserId) {
      throw new BadRequestException("You cannot follow yourself");
    }

    const existingFollower = await this.userRepository.findById({ id: followerId });
    const existingFollowing = await this.userRepository.findById({ id: targetUserId });


    if (!existingFollower || !existingFollowing) {
      throw new NotFoundException("user not found");
    }

    const isAlreadyFollowing = existingFollower.followings?.some(
      (f) => f.id.toString() === existingFollowing._id!.toString(),
    );

    if (isAlreadyFollowing) {
      throw new ConflictException("Already following or follow request already sent");
    }

    const status = existingFollowing.isPrivate ? FollowStatus.PENDING : FollowStatus.ACCEPTED;

    existingFollower.followings = existingFollower.followings || [];
    existingFollowing.followers = existingFollowing.followers || [];

    existingFollower.followings.push({
      id: existingFollowing._id!,
      status,
      createdAt: new Date(),
    });

    existingFollowing.followers.push({
      id: existingFollower._id!,
      status,
      createdAt: new Date(),
    });

    await existingFollower.save();
    await existingFollowing.save();

    if (FCM) {
      await this.notificationService.addFCM({ userId: followerId, FCMToken: FCM });
    }

    // Push Notification
    await this.notificationService.notifyUser({
      recipientId: existingFollowing._id!,
      senderId: existingFollower._id!,
      targetId: existingFollower._id!,
      type: NotificationsTypesEnum.FOLLOW,
      title: existingFollowing.isPrivate ? "Follow Request" : "New Follower",
      body: `${existingFollower.userName || existingFollower.firstName} ${existingFollowing.isPrivate ? "requested to follow you" : "started following you"
        }`,
    });

    return;
  }

  // unfollow user
  async unFollowUser(followerId: string, { id }: { id: string }) {
    if (followerId === id) {
      throw new BadRequestException("You cannot unfollow yourself");
    }

    const existingFollower = await this.userRepository.findById({ id: followerId });
    const existingFollowing = await this.userRepository.findById({ id: id });

    if (!existingFollower || !existingFollowing) {
      throw new NotFoundException("user not found");
    }

    const isFollowing = existingFollower.followings?.some((f) => f.id.toString() === existingFollowing._id!.toString());

    if (!isFollowing) {
      throw new BadRequestException("You are not following this user");
    }

    existingFollower.followings = existingFollower.followings?.filter(
      (f) => f.id.toString() !== existingFollowing._id!.toString(),
    );
    existingFollowing.followers = existingFollowing.followers?.filter(
      (f) => f.id.toString() !== existingFollower._id!.toString(),
    );

    await existingFollower.save();
    await existingFollowing.save();

    return;
  }

  // get pending follow request
  async getPendingFollowRequests(userId: string): Promise<IFollowItem[]> {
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
      throw new NotFoundException("user not found");
    }

    const pendingFollowRequests = existingUser.followers?.filter((f) => f.status === FollowStatus.PENDING) || [];

    return pendingFollowRequests;
  }

  // accept follow request
  async acceptFollowRequest(userId: string, { id }: { id: string }) {
    if (userId === id) {
      throw new BadRequestException("Invalid operation");
    }

    const user = await this.userRepository.findById({ id: userId });
    const requester = await this.userRepository.findById({ id });

    if (!user || !requester) {
      throw new NotFoundException("user not found");
    }

    const hasPendingRequest = user.followers?.some(
      (f) => f.id.toString() === requester._id!.toString() && f.status === FollowStatus.PENDING,
    );

    if (!hasPendingRequest) {
      throw new NotFoundException("No pending follow request from this user");
    }

    user.followers = user.followers?.map((f) =>
      f.id.toString() === requester._id!.toString() ? { ...f, status: FollowStatus.ACCEPTED } : f,
    );

    requester.followings = requester.followings?.map((f) =>
      f.id.toString() === user._id!.toString() ? { ...f, status: FollowStatus.ACCEPTED } : f,
    );

    await user.save();
    await requester.save();

    // Push Notification
    await this.notificationService.notifyUser({
      recipientId: requester._id!,
      senderId: user._id!,
      targetId: user._id!,
      type: NotificationsTypesEnum.FOLLOW, // أو FOLLOW_ACCEPTED لو ضفتها في الـ Enum
      title: "Follow Request Accepted",
      body: `${user.userName || user.firstName} accepted your follow request`,
    });

    await user.populate(userPopulate)


    return user;
  }

  // reject follow request
  async rejectFollowRequest(userId: string, { id }: { id: string }) {
    if (userId === id) {
      throw new BadRequestException("Invalid operation");
    }

    const user = await this.userRepository.findById({ id: userId });
    const requester = await this.userRepository.findById({ id: id });

    if (!user || !requester) {
      throw new NotFoundException("user not found");
    }

    const hasPendingRequest = user.followers?.some(
      (f) => f.id.toString() === requester._id!.toString() && f.status === FollowStatus.PENDING,
    );

    if (!hasPendingRequest) {
      throw new NotFoundException("No pending follow request from this user");
    }

    user.followers = user.followers?.filter((f) => f.id.toString() !== requester._id!.toString());
    requester.followings = requester.followings?.filter((f) => f.id.toString() !== user._id!.toString());

    await user.save();
    await requester.save();

    return;
  }

  // toggle private
  async togglePrivate(userId: string) {
    const existingUser = await this.userRepository.findById({ id: userId });

    if (!existingUser) {
      throw new NotFoundException("user not found");
    }

    existingUser.isPrivate = !existingUser.isPrivate;
    await existingUser.save();
    return;
  }

  // search user
  async searchUser(
    { search }: { search: string },
    userId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<IPagination<IUser>> {
    console.log({ search });

    if (!search || !search.trim()) {
      throw new BadRequestException("Search keyword is required");
    }

    const trimmedSearch = search.trim();
    const escapedSearch = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const nameParts = trimmedSearch.split(/\s+/).filter(Boolean);

    const orConditions: any[] = [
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

  // suggestions
  async suggestions(userId: string): Promise<IPagination<IUser>> {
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
      throw new NotFoundException("user not found");
    }

    return existingUser;
  }
}

export const userService = new UserService();
