import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { IPost, IReaction } from "./post.interface";
import { HUser } from "../../DB/module";
import { Socket } from "socket.io";


export interface JwtPayloadType {
  userRoles: number,
  iat: number,
  exp: number,
  iss: string,
  sub: string,
  jti: string
}

export interface IAuth {
  user: HUser,
  payload: JwtPayloadType
}

export interface ISocketAuth extends Socket {
  data: IAuth
}
