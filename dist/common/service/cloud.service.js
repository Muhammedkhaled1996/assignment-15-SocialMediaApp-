"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cloudService = exports.CloudService = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const config_1 = require("../../config");
const node_crypto_1 = require("node:crypto");
const exception_1 = require("../exception");
const node_path_1 = __importDefault(require("node:path"));
const lib_storage_1 = require("@aws-sdk/lib-storage");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
class CloudService {
    client;
    constructor() {
        this.client = new client_s3_1.S3Client({
            region: config_1.AWS_REGION,
            credentials: {
                accessKeyId: config_1.AWS_ACCESS_KEY_ID,
                secretAccessKey: config_1.AWS_SECRET_ACCESS_KEY,
            },
        });
    }
    generateKey({ folder = "public", file }) {
        return `${config_1.APPLICATIION_NAME}/${folder}/${(0, node_crypto_1.randomUUID)()}${node_path_1.default.extname(file.originalname)}`;
    }
    async createPreSignedUploadAssetURL({ Bucket = config_1.AWS_BUCKET_NAME, folder = "public", ContentType, OriginalName, expiresIn = config_1.AWS_S3_EXPIRES_IN, }) {
        const command = new client_s3_1.PutObjectCommand({
            Bucket,
            Key: this.generateKey({ folder, file: { originalname: OriginalName } }),
            ContentType,
        });
        if (!command.input.Key) {
            throw new exception_1.BadRequestException("Fail to upload asset");
        }
        const url = await (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn });
        return { url, key: command.input.Key };
    }
    async createPreSignedFetchAssetLink({ Bucket = config_1.AWS_BUCKET_NAME, Key, expiresIn = config_1.AWS_S3_EXPIRES_IN, download = "false", filename, }) {
        const safeFilename = (filename || Key.split("/").pop() || "download").replace(/"/g, "");
        const command = new client_s3_1.GetObjectCommand({
            Bucket,
            Key,
            ResponseContentDisposition: download === "true" ? `attachment; filename="${safeFilename}"` : undefined,
        });
        return await (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn });
    }
    async uploadAsset({ file, ACL = client_s3_1.ObjectCannedACL.private, Bucket = config_1.AWS_BUCKET_NAME, folder = "public", }) {
        const command = new client_s3_1.PutObjectCommand({
            Bucket,
            Key: this.generateKey({ folder, file }),
            ACL,
            Body: file.buffer,
            ContentType: file.mimetype,
        });
        if (!command.input.Key) {
            throw new exception_1.BadRequestException("Fail to upload asset");
        }
        await this.client.send(command);
        return command.input.Key;
    }
    async uploadLargeAsset({ file, ACL = client_s3_1.ObjectCannedACL.private, Bucket = config_1.AWS_BUCKET_NAME, folder = "public", partSize = 5, }) {
        const upload = new lib_storage_1.Upload({
            client: this.client,
            params: {
                Bucket,
                Key: this.generateKey({ folder, file }),
                ACL,
                Body: file.buffer,
                ContentType: file.mimetype,
            },
            partSize: partSize * 1024 * 1024,
        });
        upload.on("httpUploadProgress", (process) => {
            console.log(`File upload is ${(process.loaded / process.total) * 100}`);
        });
        return await upload.done();
    }
    async uploadAssets({ files, ACL = client_s3_1.ObjectCannedACL.private, Bucket = config_1.AWS_BUCKET_NAME, folder = "public", }) {
        return Promise.all(files.map((file) => this.uploadAsset({ file, ACL, Bucket, folder })));
    }
    async uploadLargeAssets({ files, ACL = client_s3_1.ObjectCannedACL.private, Bucket = config_1.AWS_BUCKET_NAME, folder = "public", partSize = 5, }) {
        const result = await Promise.all(files.map((file) => this.uploadLargeAsset({ file, ACL, Bucket, folder, partSize })));
        return result.map((ele) => ele.Key);
    }
    async deleteAsset(Key, Bucket = config_1.AWS_BUCKET_NAME) {
        return await this.client.send(new client_s3_1.DeleteObjectCommand({
            Bucket,
            Key,
        }));
    }
    async deleteAssets(Keys, Bucket = config_1.AWS_BUCKET_NAME) {
        return await this.client.send(new client_s3_1.DeleteObjectsCommand({
            Bucket,
            Delete: { Objects: Keys.map((Key) => ({ Key })) },
        }));
    }
    async listFolderDirs({ prefix, Bucket = config_1.AWS_BUCKET_NAME, }) {
        const normalizedPrefix = `${config_1.APPLICATIION_NAME}/${prefix.replace(/^\/+|\/+$/g, "")}/`;
        const command = new client_s3_1.ListObjectsV2Command({
            Bucket,
            Prefix: normalizedPrefix,
        });
        return await this.client.send(command);
    }
    async deleteFolderByPrefix({ prefix, Bucket = config_1.AWS_BUCKET_NAME }) {
        const { Contents } = await this.listFolderDirs({ Bucket, prefix });
        const paths = Contents?.map((ele) => ele.Key).filter((key) => Boolean(key)) || [];
        if (!paths.length)
            return;
        await this.deleteAssets(paths, Bucket);
    }
    async getAsset({ Bucket = config_1.AWS_BUCKET_NAME, Key, }) {
        const command = new client_s3_1.GetObjectCommand({
            Bucket,
            Key,
        });
        return await this.client.send(command);
    }
}
exports.CloudService = CloudService;
exports.cloudService = new CloudService();
