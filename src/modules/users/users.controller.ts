import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { authentication } from "../../middleware/authentication.middleware.js";
import { responceFormatter } from "../../middleware/responce.middleware.js";
import { IFollowItem, IUser } from "../../common/interface/user.interface.js";
import { IResponse } from "../../common/interface/responce.interface.js";
import { uploadMiddleware } from "../../middleware/multer.middleware.js";
import { fileValidation, localFileUpload } from "../../common/utils/multer/local.multer.js";
import { HUser } from "../../DB/module/user.model.js";
import { IPagination } from "../../common/interface/pagination.interface.js";
import { validation } from "../../middleware/validation.middleware.js";
import * as validator from "./user.validation.js";
import { AttachmentEnum } from "../../common/enum/attachment.enum.js";
import { IFile } from "../../common/types/file.type.js";
import { userService } from "./users.services.js";
import { IChat } from "../../common/interface/chat.interface.js";

const router = Router({ caseSensitive: true, strict: true });

// get profile
router.get(
  "/",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<{ user: IUser, groups: IChat[] }>> => {
    const { user, groups } = await userService.Profile(req.user as HUser);
    return { data: { user, groups } };
  }),
);

// update profile
router.patch(
  "/",
  authentication(),
  validation(validator.update),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IUser>> => {
    const data = await userService.update(req.user, req.validate.body);
    return { data };
  }),
);

// get preSigned profile image url upload
router.patch(
  "/presigned-url-profile-image",
  authentication(),
  responceFormatter(async (req: Request, res: Response): Promise<IResponse<string>> => {
    const url = await userService.preSignedUrl(req.body, req.user as HUser);
    return {
      data: url,
    };
  }),
);

// upload cover images
router.patch(
  "/cover-images",
  authentication(),
  uploadMiddleware({
    upload: (m) => m.array("images"),
    validation: fileValidation.image,
    storageApproach: AttachmentEnum.cloud,
  }),
  responceFormatter(async (req: Request, res: Response): Promise<IResponse<IUser>> => {
    const account = await userService.coverImages(req.files as IFile[], req.user as HUser);
    return {
      data: account,
    };
  }),
);

// upload profile image
router.patch(
  "/profile-image",
  authentication(),
  uploadMiddleware({
    upload: (m) => m.single("image"),
    validation: fileValidation.image,
    storageApproach: AttachmentEnum.cloud,
    // localStorageType: StorageApproach.MEMORY,
  }),
  responceFormatter(async (req: Request, res: Response): Promise<IResponse<IUser>> => {
    const account = await userService.profileImage(req.file as IFile, req.user as HUser);
    return {
      data: account,
    };
  }),
);

// toggle private
router.post(
  "/toggle-private",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    await userService.togglePrivate(req.user._id!.toString());
  }),
);

// follow user
router.post(
  "/follow/:id",
  authentication(),
  validation(validator.followUser),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    await userService.followUser(req.user as HUser, req.validate.params.id, req.validate.body?.FCM);
  }),
);

// unfollow user
router.post(
  "/unfollow/:id",
  authentication(),
  validation(validator.followUser),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    await userService.unFollowUser(req.user._id!.toString(), req.validate.params);
  }),
);

// get pending follow request
router.get(
  "/get-pending-follow-requests",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFollowItem[]>> => {
    const data = await userService.getPendingFollowRequests(req.user._id!.toString());
    return { data };
  }),
);

// accept follow request
router.post(
  "/accept-follow-request/:id",
  authentication(),
  validation(validator.acceptFriendRequest),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    await userService.acceptFollowRequest(req.user._id!.toString(), req.validate.params);
  }),
);

// reject follow request
router.post(
  "/reject-follow-request/:id",
  authentication(),
  validation(validator.acceptFriendRequest),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    await userService.rejectFollowRequest(req.user._id!.toString(), req.validate.params);
  }),
);

// search user
router.get(
  "/search",
  authentication(),
  validation(validator.search),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPagination<IUser>>> => {
    const data = await userService.searchUser(req.validate.query, req.user._id!.toString());
    return { data };
  }),
);

// suggestions
router.get(
  "/suggestions",
  authentication(),
  responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPagination<IUser>>> => {
    const data = await userService.suggestions(req.user._id!.toString());
    return { data };
  }),
);

export default router;
