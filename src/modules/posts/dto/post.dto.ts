import { z } from "zod";
import { create, list, react, update } from "../posts.validation";

export type createPostDto = z.infer<ReturnType<typeof create>>;
export type updatePostDto = z.infer<ReturnType<typeof update>>;
export type listPostDto = z.infer<ReturnType<typeof list>>;
export type reactPostDto = z.infer<ReturnType<typeof react>>;
