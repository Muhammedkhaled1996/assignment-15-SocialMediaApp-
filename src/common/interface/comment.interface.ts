import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { IPost, IReaction } from "./post.interface";


export interface IComment {
  assetId: string
  content: string;
  attachments?: string[];
  mentions?: mongoose.Types.ObjectId[] | IUser[]
  reactions: IReaction[]

  postId: IPost,
  commentId?: mongoose.Types.ObjectId | IComment;

  createdBy: mongoose.Types.ObjectId | IUser;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}
