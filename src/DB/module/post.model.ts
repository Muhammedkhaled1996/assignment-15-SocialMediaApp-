import mongoose, { HydratedDocument } from "mongoose";
import { IPost, IReaction } from "../../common/interface";
import { PrivacyEnum, ReactionEnum } from "../../common/enum";

export const reactionSchema = new mongoose.Schema<IReaction>(
  {
    reaction: { type: Number, enum: ReactionEnum, default: ReactionEnum.LIKE },
    createdBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },


  },
  {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

const postSchema = new mongoose.Schema<IPost>(
  {
    sharedBy: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    allowShare: Boolean,
    attachments: [String],
    content: {
      type: String, required: function (this) {
        return !this.attachments?.length
      }, minlength: 5, maxlength: 500000
    },
    createdBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    privacy: { type: Number, enum: PrivacyEnum, default: PrivacyEnum.PUBLIC },
    reactions: [reactionSchema],
    deletedAt: Date,
    assetId: { type: String, required: true }
  },
  {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);


postSchema.virtual("comments", {
  localField: "_id",
  foreignField: "postId",
  ref: "Comment",
  justOne: true
})

postSchema.pre(["find", "findOne", "updateOne", "updateMany", "findOneAndUpdate"], function () {
  const query = { ...this.getFilter() };

  if (query.paranoid === false) {
    delete query.paranoid;
    this.setQuery(query);
  } else {
    delete query.paranoid;
    this.setQuery({ ...query, deletedAt: { $exists: false } });
  }
});

postSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
  const query = { ...this.getFilter() };

  if (query.force === true) {
    delete query.force;
    this.setQuery(query);
  } else {
    delete query.force;
    this.setQuery({
      ...query,
      deletedAt: { $exists: true, $ne: null },
    });
  }
});

export const PostModel = mongoose.models.Post || mongoose.model<IPost>("Post", postSchema);
export type HPost = HydratedDocument<IPost>;
