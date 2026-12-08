import mongoose, { HydratedDocument } from "mongoose";
import { IChat } from "../../common/interface";
import { reactionSchema } from "./post.model";
import { ChatTypeEnum } from "../../common/enum";

const chatSchema = new mongoose.Schema<IChat>(
  {

    participants: [{ type: mongoose.Types.ObjectId, ref: "User ", required: true }],
    createdBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    type: { type: Number, enum: ChatTypeEnum, default: ChatTypeEnum.INDIVIDUAL },
    groupImage: String,
    groupName: { type: String, required: function (this: IChat) { return this.type == ChatTypeEnum.GROUP } },

    deletedAt: Date,
    ChatId: { type: mongoose.Types.ObjectId, ref: "Chat" }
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


chatSchema.virtual("messages", {
  localField: "_id",
  foreignField: "ChatId",
  ref: "ChatMessage",
})


chatSchema.pre(["find", "findOne", "updateOne", "updateMany", "findOneAndUpdate"], function () {
  const query = { ...this.getFilter() };

  if (query.paranoid === false) {
    delete query.paranoid;
    this.setQuery(query);
  } else {
    delete query.paranoid;
    this.setQuery({ ...query, deletedAt: { $exists: false } });
  }
});

chatSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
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

export const ChatModel = mongoose.models.Chat || mongoose.model<IChat>("Chat", chatSchema);
export type HChat = HydratedDocument<IChat>;
