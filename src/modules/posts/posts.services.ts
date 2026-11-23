import { unlink } from "node:fs/promises";
import { ConflictException, NotFoundException } from "../../common/exception/domain.exception.js";
import { PostRepository } from "../../common/repository/post.repository.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { IPagination } from "./../../common/interface/pagination.interface";
import { IResponseUpdate } from "../../common/interface/responce.interface.js";
import { IPost } from "./../../common/interface/post.interface";
import { IUser } from "../../common/interface/user.interface.js";
import { IFile } from "../../common/types/file.type.js";
import { cloudService } from "../../common/service/cloud.service.js";
import mongoose from "mongoose";
import { NotificationRepository } from "../../common/repository/notification.repository.js";
import { NotificationsTypesEnum } from "../../common/enum/notificationTypes.enum.js";
import { FollowStatus } from "../../common/enum/followStatus.enum.js";
import { notificationService, NotificationService } from "../../common/service/notification.service.js";
import { toObjectId } from "../../common/utils/toObjectId.js";

export class PostService {
  private userRepository: UserRepository;
  private notificcationRepository: NotificationRepository;
  private notificationService: NotificationService;
  private postRepository: PostRepository;
  constructor() {
    this.userRepository = new UserRepository();
    this.notificationService = notificationService;
    this.notificcationRepository = new NotificationRepository();
    this.postRepository = new PostRepository();
  }

  // get posts
  getPosts(): Promise<IPagination<IPost>> {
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
      throw new NotFoundException("No posts found");
    }
    return posts;
  }

  // get login user posts
  getUserPosts(userId: string): Promise<IPagination<IPost>> {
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
      throw new NotFoundException("No posts found for this user");
    }
    return posts;
  }

  // get single post
  async getSinglePost(postId: string): Promise<IPost> {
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
        // lean: true,
      },
    });
    if (!post) {
      throw new NotFoundException("Post not found");
    }
    return post;
  }

  // create post
  async createPost({ content }: { content: string }, files: IFile[] = [], user: IUser): Promise<IPost> {
    // 1. ولّد ID البوست مقدماً
    const postId = new mongoose.Types.ObjectId();

    // 2. ارفع الصور جوه فولدر خاص بالبوست ده تحديداً!
    const images = files.length
      ? await cloudService.uploadAssets({
          files,
          folder: `Posts/${user._id}/${postId.toString()}`,
        })
      : [];

    // 3. احفظ البوست في الداتابيز بنفس الـ _id
    const post = await this.postRepository.createOne({
      data: {
        _id: postId,
        userId: user._id,
        content,
        images,
      },
    });

    // 4. (اختياري) إرسال إشعار للمتابعين المقبولين فقط
    const acceptedFollowers = user.followers?.filter((f) => f.status === FollowStatus.ACCEPTED) || [];

    if (acceptedFollowers.length > 0) {
      Promise.all(
        acceptedFollowers.map((follower) =>
          this.notificationService.notifyUser({
            recipientId: new mongoose.Types.ObjectId(follower.id.toString()),
            senderId: new mongoose.Types.ObjectId(user._id!.toString()),
            targetId: postId,
            type: NotificationsTypesEnum.POST,
            title: "New Post",
            body: `${user.userName || user.firstName} shared a new post${content ? `: "${content.slice(0, 30)}..."` : ""}`,
          }),
        ),
      );
    }

    return post;
  }

  // update post
  async updatePost(
    { content }: { content: string },
    files: IFile[],
    user: any,
    postId: string,
  ): Promise<IResponseUpdate> {
    const existingPost = await this.postRepository.findOne({
      filter: { userId: user._id, _id: postId },
    });
    if (!existingPost) {
      throw new NotFoundException("Post not found");
    }

    let updatedImages = existingPost.images || [];

    // لو اليوزر بعت صور جديدة
    if (files?.length > 0) {
      // 1. ارفع الصور الجديدة الأول (سواء cloudService أو localService)
      updatedImages = await cloudService.uploadAssets({
        files,
        folder: `Posts/${existingPost.userId}`,
      });

      // 2. بعد ما الرفع ينجح، امسح الصور القديمة بأمان
      if (existingPost.images?.length) {
        await cloudService.deleteAssets(existingPost.images).catch((err) => {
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
      throw new NotFoundException("Post not found or no changes made");
    }

    // 2. بعد ما الرفع ينجح، امسح الصور القديمة بأمان
    if (existingPost.images?.length) {
      await cloudService.deleteAssets(existingPost.images).catch((err) => {
        console.error("Failed to delete old images:", err);
      });
    }

    return post as IResponseUpdate;
  }

  //  Soft Delete (الحذف الناعم - نقل لسلة المهملات)
  async deletePost(user: IUser, postId: string, force: boolean): Promise<IResponseUpdate> {
    if (force) {
      // 1. ابحث عن البوست الأول (بما فيهم المحذوفين Soft Delete) عشان تجيب مسارات الصور
      const post = await this.postRepository.findOne({
        filter: {
          _id: postId,
          userId: user._id!.toString(),
        },
        options: { paranoid: false }, // أو حسب طريقتك في تخطي الـ Soft Delete hook في الـ Repository
      });

      if (!post) {
        throw new NotFoundException("Post not found or cannot be permanently deleted");
      }

      // 2. امسح الصور من الكلاود (أو اللوكال) لو البوست فيه صور
      await cloudService
        .deleteFolderByPrefix({ prefix: `Posts/${user._id}/${postId}` }) // <-- اتأكد إن ده نفس مسار الرفع بالظبط!
        .catch((err) => {
          console.error("Failed to delete post folder:", err);
        });

      // 3. امسح البوست نهائياً من الداتابيز
      const result = await this.postRepository.deleteOne({
        filter: { _id: postId, userId: user._id!.toString() },
      });

      return result as unknown as IResponseUpdate;
    }

    // 2. إذا كان حذف ناعم عادي (Soft Delete) -> هنا مش بنمسح الصور عشان لو اليوزر عمل Restore
    const post = await this.postRepository.updateOne({
      filter: {
        userId: user._id!.toString(),
        _id: postId,
        deletedAt: { $exists: false },
      },
      data: { deletedAt: new Date() },
    });

    if (post.modifiedCount === 0) {
      throw new NotFoundException("Post not found or already in trash");
    }

    return post as IResponseUpdate;
  }

  // like / unlike post
  async likeUnlikePost(user: IUser, postId: string): Promise<IResponseUpdate> {
    const existingPost = (await this.postRepository.findOne({
      filter: { _id: postId },
    })) as IPost;

    if (!existingPost) {
      throw new NotFoundException("Post not found");
    }

    const isLiked =
      Array.isArray(existingPost.likes) && existingPost.likes.some((id) => id.toString() === user._id?.toString());

    const updateData = isLiked ? { $pull: { likes: user._id } } : { $addToSet: { likes: user._id } };

    const post = await this.postRepository.updateOne({
      filter: { _id: postId },
      data: updateData,
    });

    if (post.modifiedCount === 0) {
      throw new NotFoundException("Post not found or no changes made");
    }

    const postOwnerId = existingPost.userId;

    // نتأكد إن اللي عمل لايك مش هو نفسه صاحب البوست
    if (postOwnerId && postOwnerId.toString() !== user._id!.toString()) {
      if (!isLiked) {
        // 1. حالة الـ Like: ابعت واحفظ الإشعار
        await this.notificationService.notifyUser({
          recipientId: new mongoose.Types.ObjectId(postOwnerId.toString()),
          senderId: new mongoose.Types.ObjectId(user._id!.toString()),
          targetId: new mongoose.Types.ObjectId(postId),
          type: NotificationsTypesEnum.LIKE,
          title: "New Like",
          body: `${user.userName || user.firstName} liked your post`,
        });
      } else {
        // 2. حالة الـ Unlike: امسح الإشعار القديم من الداتابيز
        await this.notificcationRepository.deleteOne({
          filter: {
            recipient_id: toObjectId(postOwnerId.toString()),
            sender_id: toObjectId(user._id!.toString()),
            target_id: toObjectId(postId),
            type: NotificationsTypesEnum.LIKE,
          },
        });
      }
    }

    return post as IResponseUpdate;
  }

  // share post
  async sharePost(user: IUser, postId: string): Promise<IResponseUpdate> {
    const existingPost = (await this.postRepository.findOne({
      filter: { _id: postId },
    })) as IPost;

    if (!existingPost) {
      throw new NotFoundException("Post not found");
    }

    const isShared =
      Array.isArray(existingPost.shares) && existingPost.shares.some((id) => id.toString() === user._id?.toString());

    if (isShared) {
      throw new ConflictException("Post already shared by this user");
    }

    const post = await this.postRepository.updateOne({
      filter: { _id: postId },
      data: { $addToSet: { shares: user._id } },
    });

    if (post.modifiedCount === 0) {
      throw new NotFoundException("Post not found or no changes made");
    }

    // إرسال إشعار لصاحب البوست الأصلي (بشرط ميكونش هو اللي عمل شير لبوسته)
    const postOwnerId = existingPost.userId; // أو createdBy حسب اسم الحقل في IPost عندك

    if (postOwnerId && postOwnerId.toString() !== user._id!.toString()) {
      await this.notificationService.notifyUser({
        recipientId: new mongoose.Types.ObjectId(postOwnerId.toString()),
        senderId: new mongoose.Types.ObjectId(user._id!.toString()),
        targetId: new mongoose.Types.ObjectId(postId),
        type: NotificationsTypesEnum.SHARE, // تأكد إن SHARE موجودة في الـ Enum
        title: "Post Shared",
        body: `${user.userName || user.firstName} shared your post`,
      });
    }

    return post as IResponseUpdate;
  }
}

export const postService = new PostService();
