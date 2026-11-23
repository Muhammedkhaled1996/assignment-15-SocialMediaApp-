import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { authentication, bearerAuth } from "../../middleware/authentication.middleware";
import { postService } from "./posts.services";
import { responceFormatter } from "../../middleware/responce.middleware";
import { IResponse, IResponseDelete, IResponseUpdate } from "../../common/interface/responce.interface";
import { uploadMiddleware } from "../../middleware/multer.middleware";
import { IPagination } from "../../common/interface/pagination.interface";
import { validation } from "../../middleware/validation.middleware";
import * as validators from "./posts.validation";
import { IPost } from "../../common/interface/post.interface";
import { cloudFileUpload, fileValidation, localFileUpload } from "../../common/utils/multer";
import { AttachmentEnum, StorageApproach, TokenEnum } from "../../common/enum";
import { IFile } from "../../common/types/file.type";
import { IUser } from "../../common/interface/user.interface";

const router = Router({ caseSensitive: true, strict: true });

// get posts
router.get(
  "/",
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPagination<IPost>>> => {
    const data = await postService.getPosts();
    return { data };
  }),
);

// get login userposts
router.get(
  "/login-user-posts",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPagination<IPost>>> => {
    const data = await postService.getUserPosts(req.user._id as unknown as string);
    return { data };
  }),
);

// get post by id
router.get(
  "/get-user-post/:postId",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const data = await postService.getSinglePost(req.params.postId as string);
    return { data };
  }),
);

// create post
router.post(
  "/",
  async (req: Request, res: Response, next: NextFunction) => {
    if (req.headers["authorization"]) {
      await bearerAuth({ req });
    }
    next();
  },
  uploadMiddleware({
    upload: (m) => m.array("images"),
    validation: fileValidation.image,
    isRequired: false,
    storageApproach: AttachmentEnum.cloud,
  }),
  validation(validators.createPost),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const data = await postService.createPost(req.body, req.files as IFile[], req.user as any);
    return { data, status: 201 };
  }),
);

// update post
router.patch(
  "/:postId",
  authentication(),
  uploadMiddleware({
    upload: (m) => m.array("images"),
    validation: fileValidation.image,
    isRequired: false,
    storageApproach: AttachmentEnum.cloud,
  }),
  validation(validators.createPost),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponseUpdate> => {
    const data = await postService.updatePost(
      req.body,
      req.files as IFile[],
      req.user as IUser,
      req.params.postId as string,
    );
    return { data } as unknown as IResponseUpdate;
  }),
);

// delete post
router.delete(
  "/:postId",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponseUpdate> => {
    const data = await postService.deletePost(
      req.user,
      req.params.postId as string,
      req.query.force as unknown as boolean,
    );

    return { data } as unknown as IResponseUpdate;
  }),
);

// share post
router.patch(
  "/share/:postId",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponseUpdate> => {
    const data = await postService.sharePost(req.user, req.params.postId as string);
    return { data } as unknown as IResponseUpdate;
  }),
);

// share post
router.patch(
  "/like/:postId",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponseUpdate> => {
    const data = await postService.likeUnlikePost(req.user, req.params.postId as string);
    return { data } as unknown as IResponseUpdate;
  }),
);

export default router;
