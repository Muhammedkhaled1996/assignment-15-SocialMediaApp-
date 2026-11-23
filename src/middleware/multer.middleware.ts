// middleware/multer.middleware.ts
import { NextFunction, Request, RequestHandler, Response } from "express";
import { Multer } from "multer";
import { BadRequestException } from "../common/exception";
import { cloudFileUpload, processMulterUploadCloud } from "../common/utils/multer/cloud.multer";
import { localFileUpload, processMulterUpload } from "../common/utils/multer/local.multer";
import { AttachmentEnum, StorageApproach } from "../common/enum";

export const uploadMiddleware = ({
  upload,
  validation = [],
  storageApproach = AttachmentEnum.cloud,
  maxFileSize = 5,
  isRequired = true,
  localStorageType = StorageApproach.MEMORY,
}: {
  upload: (multerInstance: Multer) => RequestHandler;
  validation: string[];
  storageApproach?: AttachmentEnum;
  maxFileSize?: number;
  isRequired?: boolean;
  localStorageType?: StorageApproach;
}) => {
  // 1. الـ Middleware بيختار cloudFileUpload أو localFileUpload لوحده بناءً على storageApproach
  const multerInstance =
    storageApproach === AttachmentEnum.cloud
      ? cloudFileUpload({ maxFileSize })
      : localFileUpload({ maxFileSize, storageApproach: localStorageType });

  // 2. بيديك الـ multerInstance عشان تنادي عليه .single أو .array أو .fields بطبيعتهم
  const multerHandler = upload(multerInstance);

  return (req: Request, res: Response, next: NextFunction) => {
    multerHandler(req, res, async (error: any) => {
      if (error) {
        return next(new Error(error.message, { cause: { status: 400 } }));
      }

      try {
        const hasFiles =
          Boolean(req.file) ||
          (Array.isArray(req.files) && req.files.length > 0) ||
          (typeof req.files === "object" && req.files !== null && Object.keys(req.files).length > 0);

        if (isRequired && !hasFiles) {
          return next(new BadRequestException("File is required"));
        }

        if (!hasFiles) {
          return next();
        }

        if (storageApproach === AttachmentEnum.cloud) {
          await processMulterUploadCloud({ validation, req });
        } else {
          await processMulterUpload({ validation, req });
        }

        next();
      } catch (error: any) {
        next(new Error(error.message, { cause: { status: 400 } }));
      }
    });
  };
};
