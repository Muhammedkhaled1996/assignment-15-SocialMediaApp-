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

export class CommentService {
  private userRepository: UserRepository;
  private postRepository: PostRepository;
  private commentRepository: CommentRepository;
  constructor() {
    this.userRepository = new UserRepository();
    this.postRepository = new PostRepository();
    this.commentRepository = new CommentRepository();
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
    // 1. رفع الصور (لو المستخدم بعت صور) والحصول على المسارات/Keys
    const images = files.length
      ? await localService.uploadAssets({
          files,
          folder: `Posts/${postId}/comments`,
        })
      : [];

    // 2. حفظ الكومنت بالمسارات الجديدة
    const comment = await this.commentRepository.createOne({
      data: {
        userId: user._id,
        postId,
        content,
        images,
      },
    });

    // 3. ربط الكومنت بالبوست (ملحوظة: يفضل تحط السطر ده في try/catch عشان لو فشل تمسح الصور اللي اترفعت)
    await this.postRepository.updateOne({
      filter: { _id: postId },
      data: {
        $push: { comments: comment._id },
      },
    });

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

      return result as unknown as IResponseUpdate;
    }

    // 2. إذا كان حذف ناعم عادي (Soft Delete)
    const comment = await this.commentRepository.updateOne({
      filter: {
        userId: user._id!.toString(),
        _id: commentId,
        deletedAt: { $exists: false }, // التأكد إنه غير محذوف مسبقاً
      },
      data: { deletedAt: new Date() },
    });

    if (comment.modifiedCount === 0) {
      throw new NotFoundException("Comment not found or already in trash");
    }

    return comment as IResponseUpdate;
  }
}

export const commentService = new CommentService();
