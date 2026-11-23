import { unlink } from "node:fs/promises";
import { NotFoundException } from "../../common/exception/domain.exception.js";
import { PostRepository } from "../../common/repository/post.repository.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { IPagination } from "./../../common/interface/pagination.interface";
import { IResponseUpdate } from "../../common/interface/responce.interface.js";
import { IPost } from "./../../common/interface/post.interface";
import { IUser } from "../../common/interface/user.interface.js";
import { IFile } from "../../common/types/file.type.js";
import { cloudService } from "../../common/service/cloud.service.js";
import mongoose from "mongoose";

export class PostService {
  private userRepository: UserRepository;
  private postRepository: PostRepository;
  constructor() {
    this.userRepository = new UserRepository();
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

    const isLiked = Array.isArray(existingPost.likes) && existingPost?.likes?.includes(user._id?.toString());

    let updateData;

    if (isLiked) {
      updateData = { $pull: { likes: user._id } };
    } else {
      updateData = { $push: { likes: user._id } };
    }

    const post = await this.postRepository.updateOne({
      filter: { _id: postId },
      data: updateData,
    });

    if (post.modifiedCount === 0) {
      throw new NotFoundException("Post not found or no changes made");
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

    const isShared = Array.isArray(existingPost.shares) && existingPost?.shares?.includes(user._id?.toString());

    let updateData;

    if (isShared) {
      throw new NotFoundException("Post already shared by this user");
    }

    const post = await this.postRepository.updateOne({
      filter: { _id: postId },
      data: { $push: { shares: user._id } },
    });

    if (post.modifiedCount === 0) {
      throw new NotFoundException("Post not found or no changes made");
    }

    return post as IResponseUpdate;
  }
}

export const postService = new PostService();
