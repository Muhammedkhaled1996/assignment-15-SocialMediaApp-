"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadMiddleware = void 0;
const exception_1 = require("../common/exception");
const cloud_multer_1 = require("../common/utils/multer/cloud.multer");
const local_multer_1 = require("../common/utils/multer/local.multer");
const enum_1 = require("../common/enum");
const uploadMiddleware = ({ upload, validation = [], storageApproach = enum_1.AttachmentEnum.cloud, maxFileSize = 5, isRequired = true, localStorageType = enum_1.StorageApproach.MEMORY, }) => {
    const multerInstance = storageApproach === enum_1.AttachmentEnum.cloud
        ? (0, cloud_multer_1.cloudFileUpload)({ maxFileSize })
        : (0, local_multer_1.localFileUpload)({ maxFileSize, storageApproach: localStorageType });
    const multerHandler = upload(multerInstance);
    return (req, res, next) => {
        multerHandler(req, res, async (error) => {
            if (error) {
                return next(new Error(error.message, { cause: { status: 400 } }));
            }
            try {
                const hasFiles = Boolean(req.file) ||
                    (Array.isArray(req.files) && req.files.length > 0) ||
                    (typeof req.files === "object" && req.files !== null && Object.keys(req.files).length > 0);
                if (isRequired && !hasFiles) {
                    return next(new exception_1.BadRequestException("File is required"));
                }
                if (!hasFiles) {
                    return next();
                }
                if (storageApproach === enum_1.AttachmentEnum.cloud) {
                    await (0, cloud_multer_1.processMulterUploadCloud)({ validation, req });
                }
                else {
                    await (0, local_multer_1.processMulterUpload)({ validation, req });
                }
                next();
            }
            catch (error) {
                next(new Error(error.message, { cause: { status: 400 } }));
            }
        });
    };
};
exports.uploadMiddleware = uploadMiddleware;
