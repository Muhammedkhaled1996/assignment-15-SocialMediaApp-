import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { IChat, IPagination, IResponse } from "../../common/interface";
import { authentication, responceFormatter, validation } from "../../middleware";
import { chatService } from "./chat.service";
import { HChatMessage, HUser } from "../../DB/module";
import { listPostDto } from "../posts/dto/post.dto";
import { uploadMiddleware } from "../../middleware/multer.middleware";
import { fileValidation } from "../../common/utils";
import { AttachmentEnum } from "../../common/enum";
import { IFile } from "../../common/types/file.type";

const router = Router()

// get chats
router.get(
    "/",
    authentication(),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IPagination<HChatMessage>> => {
        const data = await chatService.getOvoChat(req.query as unknown as listPostDto['query'] & { friendId: string }, req.user as HUser);
        return { data } as any;
    }),
);

// get group chats
router.get(
    "/group",
    authentication(),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IPagination<HChatMessage>> => {
        const data = await chatService.getOvmChat(req.query as unknown as listPostDto['query'] & { groupId: string }, req.user as HUser);
        return { data } as any;
    }),
);

// create group
router.post(
    "/group",
    authentication(),
    uploadMiddleware({
        upload: (m) => m.single("attachment"),
        validation: fileValidation.image,
        isRequired: false,
        storageApproach: AttachmentEnum.cloud,
    }),
    // validation(validators.create),
    responceFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IChat>> => {
        const data = await chatService.createChattingGroup(req.user as HUser, req.body, req.file as IFile);
        return { data, status: 201 };
    }),
);


export default router