import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { PrivacyEnum, ReactionEnum } from "../enum";

export interface IReaction {
  createdBy: mongoose.Types.ObjectId | IUser
  createdAt?: Date
  updatedAt?: Date
  reaction: ReactionEnum
}

export interface IPost {
  assetId: string
  content: string;
  attachments?: string[];
  mentions?: mongoose.Types.ObjectId[] | IUser[]
  reactions: IReaction[]
  privacy: PrivacyEnum
  sharedBy: mongoose.Types.ObjectId[] | IUser[]
  allowShare: boolean

  createdBy: mongoose.Types.ObjectId | IUser
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}
