import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { IPost, IReaction } from "./post.interface";
import { ChatTypeEnum } from "../enum";


export interface IChat {

  participants: mongoose.Types.ObjectId[] | IUser[]
  ChatId?: mongoose.Types.ObjectId | IChat;
  type: ChatTypeEnum
  createdBy: mongoose.Types.ObjectId | IUser;

  groupName?: String,
  groupImage?: String,
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;

}

export interface IChatMessage {

  content: string;
  attachments?: string[];
  // assetId?: mongoose.Types.ObjectId
  chatId?: mongoose.Types.ObjectId | IChat;
  messageId?: mongoose.Types.ObjectId | IChatMessage;
  mentions?: mongoose.Types.ObjectId[] | IUser[]
  reactions: IReaction[]
  seenBy?: { at: Date, by: mongoose.Types.ObjectId | IUser }[]
  createdBy: mongoose.Types.ObjectId | IUser;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;

}
