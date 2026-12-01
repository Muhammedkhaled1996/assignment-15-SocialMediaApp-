import { BadRequestException, NotFoundException } from "../../common/exception/domain.exception.js";
import { PostRepository } from "../../common/repository/post.repository.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { IPagination } from "./../../common/interface/pagination.interface";
import { IPost } from "./../../common/interface/post.interface";
import { IFile } from "../../common/types/file.type.js";
import { cloudService } from "../../common/service/cloud.service.js";
import mongoose, { Types } from "mongoose";
import { NotificationsTypesEnum } from "../../common/enum/notificationTypes.enum.js";
import { FollowStatus } from "../../common/enum/followStatus.enum.js";
import { notificationService, NotificationService } from "../../common/service/notification.service.js";
import { toObjectId } from "../../common/utils/toObjectId.js";
import { createPostDto, listPostDto, reactPostDto, updatePostDto } from "./dto/post.dto.js";
import { HUser } from "../../DB/module/user.model.js";
import { randomUUID } from "node:crypto";
import { PrivacyEnum } from "../../common/enum/reaction.enum.js";

export class PostService {
  private readonly userRepository: UserRepository;
  private readonly notificationService: NotificationService;
  private readonly postRepository: PostRepository;
  constructor() {
    this.userRepository = new UserRepository();
    this.notificationService = notificationService;
    this.postRepository = new PostRepository();
  }

  private getPrivacy(user: HUser) {
    const acceptedFollowingIds = user.followings
      ?.filter((following) => following.status === FollowStatus.ACCEPTED)
      .map((following) => following.id) || [];

    return {
      $or: [
        { privacy: PrivacyEnum.PUBLIC },
        { privacy: PrivacyEnum.FRIENDS, createdBy: { $in: [user._id, ...acceptedFollowingIds] } },
        { privacy: PrivacyEnum.ONLY_ME, createdBy: user._id }
      ]
    }
  }

  // get posts
  async list(user: HUser, { page, limit, search }: listPostDto['query']): Promise<IPagination<IPost>> {
    const privacyFilter = this.getPrivacy(user);

    // بناء الفلتر الأساسي مع دمج البحث بأمان باستخدام $and
    const filter: any = search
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
        sort: { createdAt: -1 }, // ترتيب البوستات من الأحدث للأقدم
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
      throw new NotFoundException("no posts found");
    }

    return posts;
  }

  // create post
  async create({ allowShare, privacy, content, mentions }: createPostDto['body'], user: HUser, files: IFile[]): Promise<IPost> {

    const assetId = randomUUID()

    let attachments: string[] = []

    if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions.length) {
      throw new NotFoundException("Some of mentions accounts not exists")
    }

    if (files?.length) {
      attachments = await cloudService.uploadAssets({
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
    })

    // 1. استخراج IDs المتابعين المقبولين
    const acceptedFollowersIds = (user.followers || [])
      .filter(
        (follower) =>
          follower.status === FollowStatus.ACCEPTED &&
          follower.id.toString() !== user._id!.toString()
      )
      .map((follower) => follower.id);

    // 2. إرسال الإشعارات لكل المتابعين في نفس الوقت
    if (acceptedFollowersIds.length > 0) {
      const senderName = user.userName || user.firstName;
      const postPreview = content ? `: "${content.slice(0, 30)}..."` : "";

      await Promise.all(
        acceptedFollowersIds.map((followerId) =>
          this.notificationService.notifyUser({
            recipientId: new mongoose.Types.ObjectId(followerId.toString()),
            senderId: new mongoose.Types.ObjectId(user._id!.toString()),
            targetId: new mongoose.Types.ObjectId(post._id.toString()),
            type: NotificationsTypesEnum.NEW_POST, // تأكد من إضافة النوع ده في الـ Enum عندك
            title: "New Post",
            body: `${senderName} published a new post${postPreview}`,
          })
        )
      );
    }

    return post
  }

  // update post
  async update(
    { postId }: updatePostDto['params'],
    {
      allowShare,
      privacy,
      content,
      mentions = [],
      removeAttachments = [],
      removeMentions = [],
    }: updatePostDto['body'],
    user: HUser,
    files: IFile[] = [],
  ): Promise<IPost> {
    // 1. Deduplicate incoming mentions before querying
    const uniqueMentions = [...new Set(mentions)];
    if (uniqueMentions.length) {
      const foundUsers = await this.userRepository.find({
        filter: { _id: { $in: uniqueMentions } },
      });
      if (foundUsers.length !== uniqueMentions.length) {
        throw new NotFoundException('Some mentioned accounts do not exist');
      }
    }

    // 2. Fetch existing post
    const post = await this.postRepository.findOne({
      filter: { _id: postId, createdBy: user._id },
    });
    if (!post) {
      throw new NotFoundException('Invalid post ID');
    }

    // 3. Safely calculate attachment lengths
    const existingAttachments = post.attachments ?? [];
    const validRemoveAttachments = removeAttachments.filter((ele) =>
      existingAttachments.includes(ele),
    );

    const postAttachmentsLength =
      existingAttachments.length + files.length - validRemoveAttachments.length;

    if (postAttachmentsLength > 10) {
      throw new BadRequestException('Post cannot hold more than 10 files');
    }

    const postContent = content ?? post.content ?? '';
    if (!postContent.trim().length && postAttachmentsLength < 1) {
      throw new BadRequestException('Post cannot be empty');
    }

    // 4. Upload new files
    let newAttachments: string[] = [];
    if (files.length) {
      newAttachments = await cloudService.uploadAssets({
        files,
        folder: `Posts/${post.assetId}`,
      });
    }

    // 5. Update DB first (wrap arrays in $ifNull so $setUnion/$setDifference never fail)
    const uPost = await this.postRepository.findOneAndUpdate({
      filter: {
        _id: postId, createdBy: user._id
        , $expr: {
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
                    removeMentions.map((ele) => toObjectId(ele)),
                  ],
                },
                uniqueMentions.map((ele) => toObjectId(ele)),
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

    // 6. Rollback newly uploaded assets on DB failure; otherwise delete ONLY removed assets
    if (!uPost) {
      if (newAttachments.length) {
        await cloudService.deleteAssets(newAttachments);
      }
      throw new NotFoundException('Invalid post');
    }

    if (validRemoveAttachments.length) {
      await cloudService.deleteAssets(validRemoveAttachments);
    }

    return uPost.toJSON() as IPost;
  }

  // react post
  async react(user: HUser, { postId }: reactPostDto['params'], { reaction }: reactPostDto['body']): Promise<IPost> {


    const userId = new Types.ObjectId(user._id);

    const post = await this.postRepository.findOneAndUpdate({
      filter: { _id: postId, ...this.getPrivacy(user) },
      data: [
        {
          $set: {
            reactions: {
              $let: {
                vars: {
                  // تأمين المصفوفة لو كانت null أو مش موجودة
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
                    // لو اليوزر عامل reaction قبل كده
                    {
                      $cond: [
                        { $eq: [{ $first: "$$userReactions.reaction" }, reaction] },
                        // 1. نفس الـ reaction -> احذفه
                        {
                          $filter: {
                            input: "$$currentReactions",
                            as: "item",
                            cond: { $ne: ["$$item.createdBy", userId] }
                          }
                        },
                        // 2. reaction مختلف -> عدله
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
                    // 3. لو اليوزر معملش reaction قبل كده -> ضيفه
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
      throw new NotFoundException("fail to find post")
    }

    return post.toJSON() as IPost
  }

  // Get Single Post
  async getById(user: HUser, postId: string): Promise<IPost> {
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
      throw new NotFoundException("Post not found or you don't have permission to view it");
    }

    return post.toJSON() as IPost;
  }

  // Delete Post (Soft by default, Hard if force=true)
  async delete(
    user: HUser,
    postId: string,
    force: boolean = false,
  ): Promise<IPost | { message: string }> {
    // 1. حالة الحذف النهائي (Hard Delete)
    if (force) {
      const post = await this.postRepository.findOne({
        filter: {
          _id: postId,
          createdBy: user._id,
          paranoid: false,
        } as any,
      });

      if (!post) {
        throw new NotFoundException("Post not found");
      }

      if (post.attachments?.length) {
        await cloudService.deleteFolderByPrefix({ prefix: `Posts/${post.assetId}` });
      }

      await this.postRepository.findOneAndDelete({
        filter: {
          _id: postId,
          createdBy: user._id,
          force: true,
        } as any,
      });

      return { message: "Post permanently deleted" };
    }

    // 2. حالة الحذف المؤقت (Soft Delete - Default)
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
      throw new NotFoundException("Post not found or already deleted");
    }

    return post.toJSON() as IPost;
  }

  // Share Post (Once per user)
  async share(user: HUser, postId: string, content?: string): Promise<IPost> {
    const originalPost = await this.postRepository.findOne({
      filter: {
        _id: postId,
        ...this.getPrivacy(user),
      },
    });

    if (!originalPost) {
      throw new NotFoundException("Post not found");
    }

    if (originalPost.allowShare === false) {
      throw new BadRequestException("Sharing is disabled for this post");
    }

    const userId = new Types.ObjectId(user._id);

    // 1. التحقق المبدئي مما إذا كان المستخدم قد شارك البوست مسبقاً
    const alreadyShared = originalPost.sharedBy?.some(
      (id) => id.toString() === userId.toString()
    );

    if (alreadyShared) {
      throw new BadRequestException("You have already shared this post");
    }

    // 2. تحديث ذري (Atomic): يشترط عدم وجود userId في sharedBy لمنع التكرار عند تزامن الطلبات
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
      throw new BadRequestException("You have already shared this post");
    }

    // 3. إنشاء بوست جديد في بروفايل اليوزر بيعرض البوست المتشارك
    const sharedPost = await this.postRepository.createOne({
      data: {
        assetId: randomUUID(),
        content: content || originalPost.content,
        attachments: originalPost.attachments,
        allowShare: true,
        privacy: PrivacyEnum.PUBLIC,
        createdBy: user._id,
      },
    });

    // 4. إرسال إشعار لصاحب البوست الأصلي (لو مش هو نفس الشخص)
    if (originalPost.createdBy.toString() !== userId.toString()) {
      const senderName = user.userName || user.firstName;
      await this.notificationService.notifyUser({
        recipientId: new mongoose.Types.ObjectId(originalPost.createdBy.toString()),
        senderId: userId,
        targetId: new mongoose.Types.ObjectId(originalPost._id.toString()),
        type: NotificationsTypesEnum.NEW_POST,
        title: "Post Shared",
        body: `${senderName} shared your post`,
      });
    }

    return sharedPost.toJSON() as IPost;
  }

}

export const postService = new PostService();
