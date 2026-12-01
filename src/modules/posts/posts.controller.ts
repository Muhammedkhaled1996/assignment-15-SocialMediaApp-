import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { authentication } from "../../middleware/authentication.middleware";
import { postService } from "./posts.services";
import { responceFormatter } from "../../middleware/responce.middleware";
import { IResponse, IResponseUpdate } from "../../common/interface/responce.interface";
import { uploadMiddleware } from "../../middleware/multer.middleware";
import { IPagination } from "../../common/interface/pagination.interface";
import { validation } from "../../middleware/validation.middleware";
import * as validators from "./posts.validation";
import { IPost } from "../../common/interface/post.interface";
import { fileValidation } from "../../common/utils/multer";
import { AttachmentEnum } from "../../common/enum";
import { IFile } from "../../common/types/file.type";
import { HUser } from "../../DB/module";
import { reactPostDto, updatePostDto } from "./dto/post.dto";

const router = Router({ caseSensitive: true, strict: true });

// get posts
router.get(
    "/",
    authentication(),
    validation(validators.list),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPagination<IPost>>> => {
        const data = await postService.list(req.user as HUser, req.validate.query);
        return { data };
    }),
);

// create post
router.post(
    "/",
    authentication(),
    uploadMiddleware({
        upload: (m) => m.array("attachments"),
        validation: fileValidation.image,
        isRequired: false,
        storageApproach: AttachmentEnum.cloud,
    }),
    validation(validators.create),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {

        const data = await postService.create(req.validate.body, req.user as HUser, req.files as IFile[]);
        return { data, status: 201 };
    }),
);

// update post
router.patch(
    "/:postId",
    authentication(),
    uploadMiddleware({
        upload: (m) => m.array("attachments"),
        validation: fileValidation.image,
        isRequired: false,
        storageApproach: AttachmentEnum.cloud,
    }),
    validation(validators.update),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponseUpdate> => {
        const data = await postService.update(
            req.validate.params as updatePostDto['params'],
            req.validate.body,
            req.user as HUser,
            req.files as IFile[],
        );
        return { data } as unknown as IResponseUpdate;
    }),
);

// react post
router.patch(
    "/:postId/react",
    authentication(),
    validation(validators.react),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponseUpdate> => {
        const data = await postService.react(
            req.user as HUser,
            req.validate.params as reactPostDto['params'],
            req.validate.body as reactPostDto['body'],
        );
        return { data } as unknown as IResponseUpdate;
    }),
);

// get single post
router.get(
    "/:postId",
    authentication(),
    validation(validators.postIdParam),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
        const data = await postService.getById(req.user as HUser, req.validate.params.postId);
        return { data };
    }),
);

// share post
router.post(
    "/:postId/share",
    authentication(),
    validation(validators.share),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
        const data = await postService.share(
            req.user as HUser,
            req.validate.params.postId,
            req.validate.body?.content,
        );
        return { data, status: 201 };
    }),
);

// delete post (soft by default, ?force=true for hard delete)
router.delete(
    "/:postId",
    authentication(),
    validation(validators.deletePost),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost | { message: string }>> => {
        const data = await postService.delete(
            req.user as HUser,
            req.validate.params.postId,
            req.validate.query?.force,
        );
        return { data };
    }),
);



export default router;
