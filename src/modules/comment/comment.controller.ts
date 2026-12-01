import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { authentication } from "../../middleware/authentication.middleware";
import { responceFormatter } from "../../middleware/responce.middleware";
import { IResponse } from "../../common/interface/responce.interface";
import { uploadMiddleware } from "../../middleware/multer.middleware";
import { IPagination } from "../../common/interface/pagination.interface";
import { validation } from "../../middleware/validation.middleware";
import * as validators from "./comment.validation";
import { fileValidation } from "../../common/utils/multer";
import { AttachmentEnum, } from "../../common/enum";
import { IFile } from "../../common/types/file.type";
import { HUser } from "../../DB/module";
import { commentService } from "./comment.services";
import { IComment } from "../../common/interface";

const router = Router({ caseSensitive: true, strict: true });

// get comments
router.get(
    "/",
    authentication(),
    validation(validators.list),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPagination<IComment>>> => {
        const data = await commentService.list(req.user as HUser, req.validate.query);
        return { data };
    }),
);

// create comment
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
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {

        const data = await commentService.create(req.validate.body, req.user as HUser, req.files as IFile[]);
        return { data, status: 201 };
    }),
);

// reply comment
router.post(
    "/reply",
    authentication(),
    uploadMiddleware({
        upload: (m) => m.array("attachments"),
        validation: fileValidation.image,
        isRequired: false,
        storageApproach: AttachmentEnum.cloud,
    }),
    validation(validators.reply),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {

        const data = await commentService.reply(req.validate.body, req.user as HUser, req.files as IFile[]);
        return { data, status: 201 };
    }),
);

// Update Comment
router.patch(
    "/:commentId",
    authentication(),
    uploadMiddleware({
        upload: (m) => m.array("attachments"),
        validation: fileValidation.image,
        isRequired: false,
        storageApproach: AttachmentEnum.cloud,
    }),
    validation(validators.update),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
        const data = await commentService.update(
            { commentId: req.validate.params.commentId },
            req.validate.body,
            req.user as HUser,
            req.files as IFile[],
        );
        return { data };
    }),
);

// Update Reply Comment
router.patch(
    "/:parentCommentId/replies/:commentId",
    authentication(),
    uploadMiddleware({
        upload: (m) => m.array("attachments"),
        validation: fileValidation.image,
        isRequired: false,
        storageApproach: AttachmentEnum.cloud,
    }),
    validation(validators.updateReply),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
        const data = await commentService.update(
            {
                parentCommentId: req.validate.params.parentCommentId,
                commentId: req.validate.params.commentId,
            },
            req.validate.body,
            req.user as HUser,
            req.files as IFile[],
        );
        return { data };
    }),
);

// ==========================================
// React Comment
// ==========================================
router.patch(
    "/:commentId/react",
    authentication(),
    validation(validators.react),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
        const data = await commentService.react(
            req.user as HUser,
            { commentId: req.validate.params.commentId },
            req.validate.body,
        );
        return { data };
    }),
);

// ==========================================
// React Reply Comment
// ==========================================
router.patch(
    "/:parentCommentId/replies/:commentId/react",
    authentication(),
    validation(validators.reactReply),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
        const data = await commentService.react(
            req.user as HUser,
            {
                parentCommentId: req.validate.params.parentCommentId,
                commentId: req.validate.params.commentId,
            },
            req.validate.body,
        );
        return { data };
    }),
);

// Delete Comment / Reply (soft by default, ?force=true for hard delete)
router.delete(
    "/:commentId",
    authentication(),
    validation(validators.deleteComment),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment | { message: string }>> => {
        const data = await commentService.delete(
            req.user as HUser,
            req.validate.params.commentId,
            req.validate.query?.force,
        );
        return { data };
    }),
);

export default router;
