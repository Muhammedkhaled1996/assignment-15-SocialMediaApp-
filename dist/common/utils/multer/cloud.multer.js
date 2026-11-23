"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processMulterUploadCloud = exports.cloudFileUpload = void 0;
const multer_1 = __importDefault(require("multer"));
const file_type_1 = require("file-type");
const exception_1 = require("../../exception");
const cloudFileUpload = ({ maxFileSize = 5 }) => {
    return (0, multer_1.default)({
        limits: { fileSize: maxFileSize * 1024 * 1024 },
    });
};
exports.cloudFileUpload = cloudFileUpload;
const validateSingleFile = async (file, validation) => {
    const result = await (0, file_type_1.fileTypeFromBuffer)(file.buffer);
    if (!result || !validation.includes(result.mime)) {
        throw new exception_1.BadRequestException("Invalid file format");
    }
    return file;
};
const processMulterUploadCloud = async ({ req, validation = [], }) => {
    let allFiles = [];
    if (req.file) {
        allFiles = [req.file];
    }
    else if (Array.isArray(req.files)) {
        allFiles = req.files;
    }
    else if (req.files && typeof req.files === "object") {
        allFiles = Object.values(req.files).flat();
    }
    await Promise.all(allFiles.map((file) => validateSingleFile(file, validation)));
    return allFiles;
};
exports.processMulterUploadCloud = processMulterUploadCloud;
