import { BadRequestException, NotFoundException } from "../../common/exception/domain.exception.js";
import { PostRepository } from "../../common/repository/post.repository.js";
import { UserRepository } from "../../common/repository/user.repository.js";
import { IPagination } from "../../common/interface/pagination.interface.js";
import { IFile } from "../../common/types/file.type.js";
import { cloudService } from "../../common/service/cloud.service.js";
import mongoose, { Types } from "mongoose";
import { NotificationsTypesEnum } from "../../common/enum/notificationTypes.enum.js";
import { FollowStatus } from "../../common/enum/followStatus.enum.js";
import { notificationService, NotificationService } from "../../common/service/notification.service.js";
import { HUser } from "../../DB/module/user.model.js";
import { randomUUID } from "node:crypto";
import { PrivacyEnum } from "../../common/enum/reaction.enum.js";
import { createCommentDto, listCommentDto, reactCommentDto, replyCommentDto, updateCommentDto } from "./dto/comment.dto.js";
import { CommentRepository } from "../../common/repository/comment.repository.js";
import { IComment } from "../../common/interface/comment.interface.js";
import { toObjectId } from "../../common/utils/toObjectId.js";
import { notificationServiceController } from "../notification/notification.services.js";

export class CommentService {
  private readonly userRepository: UserRepository;
  private readonly notificationService: NotificationService;
  private readonly postRepository: PostRepository;
  private readonly commentRepository: CommentRepository;
  constructor() {
    this.userRepository = new UserRepository();
    this.notificationService = notificationService;
    this.postRepository = new PostRepository();
    this.commentRepository = new CommentRepository();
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

  // get comments
  async list(user: HUser, { page, limit, search }: listCommentDto['query']): Promise<IPagination<IComment>> {
    const comments = await this.commentRepository.paginate({
      filter: {
        ...this.getPrivacy(user)
      },
      page,
      limit
    })

    if (!comments) {
      throw new NotFoundException("no posts found")
    }

    return comments;
  }

  // create comment
  async create(
    { postId, content, mentions }: createCommentDto['body'],
    user: HUser,
    files: IFile[],
  ): Promise<IComment> {
    const post = await this.postRepository.findOne({
      filter: { _id: postId, ...this.getPrivacy(user) },
    });

    if (!post) {
      throw new NotFoundException("fail to find post");
    }

    const assetId = randomUUID();
    let attachments: string[] = [];

    const uniqueMentions = mentions?.length ? [...new Set(mentions.map((id) => id.toString()))] : [];
    if (
      uniqueMentions.length &&
      (await this.userRepository.find({ filter: { _id: { $in: uniqueMentions } } })).length !== uniqueMentions.length
    ) {
      throw new NotFoundException("Some of mentions accounts not exists");
    }

    if (files?.length) {
      attachments = await cloudService.uploadAssets({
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
        mentions: uniqueMentions as any,
        createdBy: user._id,
      },
    });

    const senderName = user.userName || user.firstName;
    const commentPreview = content ? `: "${content.slice(0, 30)}..."` : "";
    const senderId = new mongoose.Types.ObjectId(user._id!.toString());
    const targetId = new mongoose.Types.ObjectId(comment._id.toString());

    // 1. إرسال إشعار لصاحب البوست (إذا لم يكن هو نفس كاتب الكومنت)
    const postOwnerId = post.createdBy.toString();
    if (postOwnerId !== user._id!.toString()) {
      await this.notificationService.notifyUser({
        recipientId: new mongoose.Types.ObjectId(postOwnerId),
        senderId,
        targetId,
        type: NotificationsTypesEnum.COMMENT,
        title: "New Comment",
        body: `${senderName} commented on your post${commentPreview}`,
      });
    }

    // 2. (اختياري) إرسال إشعار للأشخاص المذكورين في Mentions (مع استبعاد كاتب الكومنت وصاحب البوست حتى لا يتكرر الإشعار)
    const mentionRecipients = uniqueMentions.filter(
      (id) => id !== user._id!.toString() && id !== postOwnerId,
    );

    if (mentionRecipients.length > 0) {
      await Promise.all(
        mentionRecipients.map((recipientId) =>
          this.notificationService.notifyUser({
            recipientId: new mongoose.Types.ObjectId(recipientId),
            senderId,
            targetId,
            type: NotificationsTypesEnum.MENTION, // أو NEW_COMMENT
            title: "New Mention",
            body: `${senderName} mentioned you in a comment${commentPreview}`,
          }),
        ),
      );
    }

    return comment;
  }

  // reply comment
  async reply({ postId, content, mentions, commentId }: replyCommentDto['body'], user: HUser, files: IFile[]): Promise<IComment> {

    const parentComment = await this.commentRepository.findOne({
      filter: { _id: commentId },
      options: { populate: { path: "postId", match: { ...this.getPrivacy(user) } } }
    })

    if (!parentComment?.postId) {
      throw new NotFoundException("fail to find comment")
    }

    const assetId = randomUUID()

    let attachments: string[] = []

    if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions.length) {
      throw new NotFoundException("Some of mentions accounts not exists")
    }

    if (files?.length) {
      attachments = await cloudService.uploadAssets({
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
            targetId: new mongoose.Types.ObjectId(postId.toString()),
            type: NotificationsTypesEnum.NEW_POST, // تأكد من إضافة النوع ده في الـ Enum عندك
            title: "New Post",
            body: `${senderName} published a new post${postPreview}`,
          })
        )
      );
    }

    return comment
  }

  // Update Comment & Update Reply Comment
  async update(
    { commentId, parentCommentId }: { commentId: string; parentCommentId?: string },
    {
      content,
      mentions = [],
      removeAttachments = [],
      removeMentions = [],
    }: updateCommentDto['body'],
    user: HUser,
    files: IFile[] = [],
  ): Promise<IComment> {
    // 1. التحقق من الـ Mentions الجديدة
    const uniqueMentions = [...new Set(mentions)];
    if (uniqueMentions.length) {
      const foundUsers = await this.userRepository.find({
        filter: { _id: { $in: uniqueMentions } },
      });
      if (foundUsers.length !== uniqueMentions.length) {
        throw new NotFoundException("Some mentioned accounts do not exist");
      }
    }

    // 2. البحث عن الكومنت أو الـ Reply والتأكد أن اليوزر هو صاحبه
    const filter: any = { _id: commentId, createdBy: user._id };
    if (parentCommentId) {
      filter.commentId = parentCommentId;
    }

    const comment = await this.commentRepository.findOne({ filter });
    if (!comment) {
      throw new NotFoundException(parentCommentId ? "Invalid reply ID" : "Invalid comment ID");
    }

    // 3. التحقق من البوست والخصوصية باستخدام getPrivacy مباشرة
    const post = await this.postRepository.findOne({
      filter: { _id: comment.postId, ...this.getPrivacy(user) },
    });
    if (!post) {
      throw new NotFoundException("Fail to find post");
    }

    // 4. حساب عدد المرفقات بعد الإضافة والحذف
    const existingAttachments = comment.attachments ?? [];
    const validRemoveAttachments = removeAttachments.filter((ele) =>
      existingAttachments.includes(ele),
    );

    const attachmentsLength =
      existingAttachments.length + files.length - validRemoveAttachments.length;

    if (attachmentsLength > 10) {
      throw new BadRequestException("Comment cannot hold more than 10 files");
    }

    const updatedContent = content ?? comment.content ?? "";
    if (!updatedContent.trim().length && attachmentsLength < 1) {
      throw new BadRequestException("Comment cannot be empty");
    }

    // 5. رفع الملفات الجديدة على Cloud
    let newAttachments: string[] = [];
    if (files.length) {
      newAttachments = await cloudService.uploadAssets({
        files,
        folder: `Post/${post.assetId}/Comments/${comment.assetId}`,
      });
    }

    // 6. تحديث الداتابيز باستخدام Update Pipeline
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
                    removeMentions.map((ele) => toObjectId(ele)),
                  ],
                },
                uniqueMentions.map((ele) => toObjectId(ele)),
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

    // 7. Rollback في حالة الفشل، أو حذف الملفات القديمة المزالة في حالة النجاح
    if (!uComment) {
      if (newAttachments.length) {
        await cloudService.deleteAssets(newAttachments);
      }
      throw new NotFoundException("Failed to update comment");
    }

    if (validRemoveAttachments.length) {
      await cloudService.deleteAssets(validRemoveAttachments);
    }

    return uComment.toJSON() as IComment;
  }

  // React Comment & React Reply Comment
  async react(
    user: HUser,
    { commentId, parentCommentId }: { commentId: string; parentCommentId?: string },
    { reaction }: reactCommentDto['body'],
  ): Promise<IComment> {
    const filter: any = { _id: commentId };
    if (parentCommentId) {
      filter.commentId = parentCommentId;
    }

    // جلب الكومنت وعمل populate للبوست مع تطبيق getPrivacy في خطوة واحدة (نفس أسلوبك في reply)
    const existingComment = await this.commentRepository.findOne({
      filter,
      options: { populate: { path: "postId", match: { ...this.getPrivacy(user) } } },
    });

    if (!existingComment?.postId) {
      throw new NotFoundException(parentCommentId ? "Reply not found" : "Comment not found");
    }

    const userId = new Types.ObjectId(user._id);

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
                        // 1. نفس الـ Reaction -> احذفه
                        {
                          $filter: {
                            input: "$$currentReactions",
                            as: "item",
                            cond: { $ne: ["$$item.createdBy", userId] },
                          },
                        },
                        // 2. Reaction مختلف -> عدّله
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
                    // 3. مفيش Reaction سابق -> أضفه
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
      throw new NotFoundException("Failed to react to comment");
    }

    return comment.toJSON() as IComment;
  }

  // Delete Comment / Reply (Soft by default, Hard if force=true)
  async delete(
    user: HUser,
    commentId: string,
    force: boolean = false,
  ): Promise<IComment | { message: string }> {
    const comment = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
        ...(force ? { paranoid: false } : {}),
      } as any,
    });

    if (!comment) {
      throw new NotFoundException(
        force ? "Comment not found" : "Comment not found or already deleted",
      );
    }

    const post = await this.postRepository.findOne({
      filter: {
        _id: comment.postId,
        ...(force ? { paranoid: false } : {}),
      } as any,
    });

    const isCommentOwner = comment.createdBy.toString() === user._id!.toString();
    const isPostOwner = post?.createdBy.toString() === user._id!.toString();

    if (!isCommentOwner && !isPostOwner) {
      throw new BadRequestException("You are not authorized to delete this comment");
    }

    // جلب كل الردود التابعة للكومنت (لحذف إشعاراتها أيضاً)
    const childReplies = await this.commentRepository.find({
      filter: { commentId: comment._id, paranoid: false } as any,
    });

    const targetIdsToDelete = [
      comment._id,
      ...childReplies.map((reply) => reply._id),
    ];

    // Auto-Delete: حذف جميع الإشعارات المرتبطة بالكومنت وردوده تلقائياً
    await notificationServiceController.deleteByTargetIds(targetIdsToDelete);

    if (force) {
      // ... (كود مسح ملفات الـ Cloud والكومنت نهائياً كما هو)
      if (post) {
        if (comment.attachments?.length) {
          await cloudService.deleteFolderByPrefix({
            prefix: `Post/${post.assetId}/Comments/${comment.assetId}`,
          });
        }
        for (const reply of childReplies) {
          if (reply.attachments?.length) {
            await cloudService.deleteFolderByPrefix({
              prefix: `Post/${post.assetId}/Comments/${reply.assetId}`,
            });
          }
        }
      }

      if (childReplies.length) {
        await this.commentRepository.deleteMany({
          filter: { commentId: comment._id, force: true } as any,
        });
      }

      await this.commentRepository.findOneAndDelete({
        filter: { _id: commentId, force: true } as any,
      });

      return { message: "Comment permanently deleted" };
    }

    // Soft Delete للكومنت
    const deletedComment = await this.commentRepository.findOneAndUpdate({
      filter: { _id: commentId },
      data: { deletedAt: new Date() },
      options: { new: true },
    });

    return deletedComment!.toJSON() as IComment;
  }
}

export const commentService = new CommentService();
