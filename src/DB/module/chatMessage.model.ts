import mongoose, { HydratedDocument } from "mongoose";
import { IChatMessage } from "../../common/interface";
import { reactionSchema } from "./post.model";
import { required } from "zod/mini";

const chatMessageSchema = new mongoose.Schema<IChatMessage>(
  {

    chatId: { type: mongoose.Types.ObjectId, ref: "Chat" },
    messageId: { type: mongoose.Types.ObjectId, ref: "ChatMessage" },
    seenBy: [{
      at: { type: Date, required: true },
      by: { type: mongoose.Types.ObjectId, ref: "User", required: true }
    }],

    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    attachments: [String],
    content: {
      type: String,
      required: function (this) {
        return !this.attachments?.length
      }, minlength: 2, maxlength: 50000
    },
    createdBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    reactions: [reactionSchema],
    deletedAt: Date,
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

chatMessageSchema.virtual("replies", {
  localField: "_id",
  foreignField: "messageId",
  ref: "ChatMessage",
})

chatMessageSchema.pre(["find", "findOne", "updateOne", "updateMany", "findOneAndUpdate"], function () {
  const query = { ...this.getFilter() };

  if (query.paranoid === false) {
    delete query.paranoid;
    this.setQuery(query);
  } else {
    delete query.paranoid;
    this.setQuery({ ...query, deletedAt: { $exists: false } });
  }
});

chatMessageSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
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

export const ChatMessageModel = mongoose.models.ChatMessage || mongoose.model<IChatMessage>("ChatMessage", chatMessageSchema);
export type HChatMessage = HydratedDocument<IChatMessage>;
