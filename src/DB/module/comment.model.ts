import mongoose, { HydratedDocument } from "mongoose";
import { IComment } from "../../common/interface";
import { reactionSchema } from "./post.model";

const commentSchema = new mongoose.Schema<IComment>(
  {
    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    attachments: [String],
    content: {
      type: String, required: function (this) {
        return !this.attachments?.length
      }, minlength: 5, maxlength: 50000
    },
    createdBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    reactions: [reactionSchema],
    deletedAt: Date,
    assetId: { type: String, required: true },
    postId: { type: mongoose.Types.ObjectId, ref: "Post", required: true },
    commentId: { type: mongoose.Types.ObjectId, ref: "Comment" }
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


commentSchema.virtual("replies", {
  localField: "_id",
  foreignField: "commentId",
  ref: "Comment",
  justOne: true
})

commentSchema.virtual("replies", {
  localField: "_id",
  foreignField: "commentId",
  ref: "Comment",
  justOne: true,
});

commentSchema.pre(["find", "findOne", "updateOne", "updateMany", "findOneAndUpdate"], function () {
  const query = { ...this.getFilter() };

  if (query.paranoid === false) {
    delete query.paranoid;
    this.setQuery(query);
  } else {
    delete query.paranoid;
    this.setQuery({ ...query, deletedAt: { $exists: false } });
  }
});

commentSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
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

export const CommentModel = mongoose.models.Comment || mongoose.model<IComment>("Comment", commentSchema);
export type HComment = HydratedDocument<IComment>;
