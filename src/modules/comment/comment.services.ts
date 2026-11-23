import { unlink } from "node:fs/promises";
import { ForbiddenException, NotFoundException } from "../../common/exception/domain.exception.js";
import { IPost } from "../../common/interface/post.interface.js";
import { PostRepository } from "../../common/repository/post.repository.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { IPagination } from "../../common/interface/pagination.interface.js";
import { IResponseDelete, IResponseUpdate } from "../../common/interface/responce.interface.js";
import { CommentRepository } from "../../common/repository/comment.repository.js";
import { IComment } from "../../common/interface/comment.interface.js";
import { IUser } from "../../common/interface/user.interface.js";
import { IFile } from "../../common/types/file.type.js";
import { localService } from "../../common/service/local.service.js";
import { cloudService } from "../../common/service/cloud.service.js";
import { notificationService, NotificationService } from "../../common/service/notification.service.js";
import mongoose from "mongoose";
import { NotificationsTypesEnum } from "../../common/enum/notificationTypes.enum.js";
import { NotificationRepository } from "../../common/repository/notification.repository.js";
import { toObjectId } from "../../common/utils/toObjectId.js";

export class CommentService {
  private userRepository: UserRepository;
  private notificationRepository: NotificationRepository;
  private postRepository: PostRepository;
  private commentRepository: CommentRepository;
  private notificationService: NotificationService;
  constructor() {
    this.userRepository = new UserRepository();
    this.notificationRepository = new NotificationRepository();
    this.postRepository = new PostRepository();
    this.commentRepository = new CommentRepository();
    this.notificationService = notificationService;
  }

  // get post comments
  async getPostComments(postId: string): Promise<IPagination<IComment>> {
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
      throw new NotFoundException("No comments found for this post");
    }
    return comments;
  }

  // get single comment
  async getSingleComment(commentId: string): Promise<IComment> {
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
      throw new NotFoundException("No comments found for this post");
    }
    return comment;
  }

  // create comment
  async createComment(
    { content }: { content: string },
    postId: string,
    files: IFile[] = [],
    user: IUser,
  ): Promise<IComment> {
    // 1. نجيب البوست الأول عشان نتأكد إنه موجود ونعرف مين صاحبه
    const post = await this.postRepository.findById({ id: postId });
    if (!post) {
      throw new NotFoundException("Post not found");
    }

    // 2. رفع الصور (لو المستخدم بعت صور) والحصول على المسارات/Keys
    const images = files.length
      ? await localService.uploadAssets({
          files,
          folder: `Posts/${postId}/comments`,
        })
      : [];

    // 3. حفظ الكومنت بالمسارات الجديدة
    const comment = await this.commentRepository.createOne({
      data: {
        userId: user._id,
        postId,
        content,
        images,
      },
    });

    // 4. ربط الكومنت بالبوست
    await this.postRepository.updateOne({
      filter: { _id: postId },
      data: {
        $push: { comments: comment._id },
      },
    });

    // 5. إرسال الإشعار لصاحب البوست (بشرط ميكونش هو نفس الشخص اللي كتب الكومنت)
    const postOwnerId = post.userId;

    if (postOwnerId && postOwnerId.toString() !== user._id!.toString()) {
      await this.notificationService.notifyUser({
        recipientId: new mongoose.Types.ObjectId(postOwnerId.toString()),
        senderId: new mongoose.Types.ObjectId(user._id!.toString()),
        targetId: new mongoose.Types.ObjectId(postId),
        type: NotificationsTypesEnum.COMMENT,
        title: "New Comment",
        body: `${user.userName || user.firstName} commented on your post${content ? `: "${content.slice(0, 30)}..."` : ""}`,
      });
    }

    return comment;
  }

  // update comment
  async updateComment(
    { content }: { content: string },
    files: IFile[] = [],
    user: IUser,
    commentId: string,
  ): Promise<IResponseUpdate> {
    const existingComment = await this.commentRepository.findOne({
      filter: { _id: commentId, userId: user._id!.toString() },
    });

    if (!existingComment) {
      throw new NotFoundException("Comment not found");
    }

    let updatedImages = existingComment.images || [];

    // لو اليوزر بعت صور جديدة
    if (files?.length > 0) {
      // 1. ارفع الصور الجديدة الأول (سواء cloudService أو localService)
      updatedImages = await localService.uploadAssets({
        files,
        folder: `Posts/${existingComment.postId}/comments`,
      });

      // 2. بعد ما الرفع ينجح، امسح الصور القديمة بأمان
      if (existingComment.images?.length) {
        await localService.deleteAssets(existingComment.images).catch((err) => {
          console.error("Failed to delete old images:", err);
        });
      }
    }

    // 3. حدث البيانات في الداتابيز
    const comment = await this.commentRepository.updateOne({
      filter: { _id: commentId, userId: user._id!.toString() },
      data: {
        content,
        images: updatedImages,
      },
    });

    // (اختياري) لو حابب تبعت إشعار عند تعديل الكومنت:
    const post = await this.postRepository.findById({ id: existingComment.postId.toString() });
    const postOwnerId = post?.userId;

    if (postOwnerId && postOwnerId.toString() !== user._id!.toString()) {
      await this.notificationService.notifyUser({
        recipientId: new mongoose.Types.ObjectId(postOwnerId!.toString()),
        senderId: new mongoose.Types.ObjectId(user._id!.toString()),
        targetId: new mongoose.Types.ObjectId(existingComment.postId.toString()),
        type: NotificationsTypesEnum.COMMENT,
        title: "Comment Updated",
        body: `${user.userName || user.firstName} updated their comment on your post`,
      });
    }

    return comment as unknown as IResponseUpdate;
  }
  // delete comment
  async deleteComment(user: IUser, commentId: string, force: boolean): Promise<IResponseUpdate> {
    if (force) {
      const filter: any = {
        userId: user._id!.toString(),
        _id: commentId,
        force: true,
      };

      const result = await this.commentRepository.deleteOne({ filter });

      if (result.deletedCount === 0) {
        throw new NotFoundException("Comment not found or cannot be permanently deleted");
      }

      // حذف الإشعار المرتبط بالكومنت نهائياً
      await this.notificationRepository.deleteOne({
        filter: {
          sender_id: user._id!,
          target_id: toObjectId(commentId),
          type: NotificationsTypesEnum.COMMENT,
        },
      });

      return result as unknown as IResponseUpdate;
    }

    // 2. إذا كان حذف ناعم عادي (Soft Delete)
    const comment = await this.commentRepository.updateOne({
      filter: {
        userId: user._id!.toString(),
        _id: commentId,
        deletedAt: { $exists: false },
      },
      data: { deletedAt: new Date() },
    });

    if (comment.modifiedCount === 0) {
      throw new NotFoundException("Comment not found or already in trash");
    }

    // حذف الإشعار المرتبط بالكومنت عشان ميظهرش إشعار لحاجة محذوفة
    await this.notificationRepository.deleteOne({
      filter: {
        sender_id: user._id!,
        target_id: new mongoose.Types.ObjectId(commentId),
        type: NotificationsTypesEnum.COMMENT,
      },
    });

    return comment as IResponseUpdate;
  }
}

export const commentService = new CommentService();
