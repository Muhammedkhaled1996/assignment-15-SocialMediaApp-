import { z } from "zod";
import { commentIdParam, create, list, react, reactReply, reply, replyIdParam, update, updateReply } from "../comment.validation";

export type createCommentDto = z.infer<ReturnType<typeof create>>;
export type updateCommentDto = z.infer<ReturnType<typeof update>>;
export type listCommentDto = z.infer<ReturnType<typeof list>>;
export type reactCommentDto = z.infer<ReturnType<typeof react>>;
export type replyCommentDto = z.infer<ReturnType<typeof reply>>;
export type commentIdParamDto = z.infer<ReturnType<typeof commentIdParam>>["params"];
export type replyIdParamDto = z.infer<ReturnType<typeof replyIdParam>>["params"];

export type updateReplyCommentDto = z.infer<ReturnType<typeof updateReply>>;

export type reactReplyCommentDto = z.infer<ReturnType<typeof reactReply>>;