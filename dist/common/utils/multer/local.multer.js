"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processMulterUpload = exports.processFields = exports.processFiles = exports.processFile = exports.localFileUpload = exports.fileValidation = void 0;
const multer_1 = __importDefault(require("multer"));
const node_crypto_1 = require("node:crypto");
const promises_1 = require("node:fs/promises");
const file_type_1 = require("file-type");
const exception_1 = require("../../exception");
const enum_1 = require("../../enum");
const node_os_1 = require("node:os");
exports.fileValidation = {
    image: ["image/jpeg", "image/png", "image/gif"],
    files: ["application/pdf", "application/json"],
};
const localFileUpload = ({ maxFileSize = 5, storageApproach = enum_1.StorageApproach.MEMORY, }) => {
    const storage = storageApproach == enum_1.StorageApproach.MEMORY
        ? multer_1.default.memoryStorage()
        : multer_1.default.diskStorage({
            destination(req, file, callback) {
                callback(null, (0, node_os_1.tmpdir)());
            },
            filename(req, file, callback) {
                callback(null, `${(0, node_crypto_1.randomUUID)()}-${file.originalname}`);
            },
        });
    return (0, multer_1.default)({ storage, limits: { fileSize: maxFileSize * 1024 * 1024 } });
};
exports.localFileUpload = localFileUpload;
const validateAndPrepareFile = async (file, validation) => {
    try {
        if (file.path) {
            file.buffer = await (0, promises_1.readFile)(file.path);
        }
        const result = await (0, file_type_1.fileTypeFromBuffer)(file.buffer);
        if (!result || !validation.includes(result.mime)) {
            throw new exception_1.BadRequestException("Invalid file format");
        }
        return file;
    }
    finally {
        if (file.path) {
            await (0, promises_1.unlink)(file.path).catch(() => { });
            delete file.path;
        }
    }
};
const processFile = async ({ file, validation = [] }) => {
    return validateAndPrepareFile(file, validation);
};
exports.processFile = processFile;
const processFiles = async ({ files = [], validation = [], }) => {
    return Promise.all(files.map((file) => validateAndPrepareFile(file, validation)));
};
exports.processFiles = processFiles;
const processFields = async ({ fields = {}, validation = [], }) => {
    const allFiles = Object.values(fields).flat();
    return Promise.all(allFiles.map((file) => validateAndPrepareFile(file, validation)));
};
exports.processFields = processFields;
const processMulterUpload = async ({ req, validation = [] }) => {
    if (req.file) {
        return (0, exports.processFile)({ file: req.file, validation });
    }
    else if (Array.isArray(req.files)) {
        return (0, exports.processFiles)({ files: req.files, validation });
    }
    else if (req.files && typeof req.files === "object" && Object.keys(req.files).length) {
        return (0, exports.processFields)({ fields: req.files, validation });
    }
    return undefined;
};
exports.processMulterUpload = processMulterUpload;
