import {
  CompleteMultipartUploadCommandOutput,
  DeleteObjectCommand,
  DeleteObjectCommandOutput,
  DeleteObjectsCommand,
  DeleteObjectsCommandOutput,
  GetObjectCommand,
  GetObjectCommandOutput,
  ListObjectsV2Command,
  ListObjectsV2CommandOutput,
  ObjectCannedACL,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  APPLICATIION_NAME,
  AWS_ACCESS_KEY_ID,
  AWS_BUCKET_NAME,
  AWS_REGION,
  AWS_S3_EXPIRES_IN,
  AWS_SECRET_ACCESS_KEY,
} from "../../config";
import { randomUUID } from "node:crypto";
import { BadRequestException } from "../exception";
import path from "node:path";
import { IFile } from "../types/file.type";
import { Progress, Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export class CloudService {
  private client: S3Client;

  constructor() {
    this.client = new S3Client({
      region: AWS_REGION,
      credentials: {
        accessKeyId: AWS_ACCESS_KEY_ID,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  private generateKey({ folder = "public", file }: { folder?: string; file: IFile }) {
    return `${APPLICATIION_NAME}/${folder}/${randomUUID()}${path.extname(file.originalname)}`;
  }

  async createPreSignedUploadAssetURL({
    Bucket = AWS_BUCKET_NAME,
    folder = "public",
    ContentType,
    OriginalName,
    expiresIn = AWS_S3_EXPIRES_IN,
  }: {
    Bucket?: string;
    folder?: string;
    ContentType: string;
    OriginalName: string;
    expiresIn?: number;
  }): Promise<{ url: string; key: string }> {
    const command = new PutObjectCommand({
      Bucket,
      Key: this.generateKey({ folder, file: { originalname: OriginalName } as IFile }),
      ContentType,
    });

    if (!command.input.Key) {
      throw new BadRequestException("Fail to upload asset");
    }

    const url = await getSignedUrl(this.client, command, { expiresIn });

    return { url, key: command.input.Key };
  }

  async createPreSignedFetchAssetLink({
    Bucket = AWS_BUCKET_NAME,
    Key,
    expiresIn = AWS_S3_EXPIRES_IN,
    download = "false",
    filename,
  }: {
    Key: string;
    Bucket?: string;
    expiresIn?: number;
    download?: "false" | "true";
    filename?: string | undefined;
  }): Promise<string> {
    const safeFilename = (filename || Key.split("/").pop() || "download").replace(/"/g, "");

    const command = new GetObjectCommand({
      Bucket,
      Key,
      ResponseContentDisposition: download === "true" ? `attachment; filename="${safeFilename}"` : undefined,
    });

    return await getSignedUrl(this.client, command, { expiresIn });
  }

  async uploadAsset({
    file,
    ACL = ObjectCannedACL.private,
    Bucket = AWS_BUCKET_NAME,
    folder = "public",
  }: {
    file: IFile;
    ACL?: ObjectCannedACL;
    Bucket?: string;
    folder?: string;
  }): Promise<string> {
    const command = new PutObjectCommand({
      Bucket,
      Key: this.generateKey({ folder, file }),
      ACL,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    if (!command.input.Key) {
      throw new BadRequestException("Fail to upload asset");
    }

    await this.client.send(command);

    return command.input.Key;
  }

  async uploadLargeAsset({
    file,
    ACL = ObjectCannedACL.private,
    Bucket = AWS_BUCKET_NAME,
    folder = "public",
    partSize = 5,
  }: {
    file: IFile;
    ACL?: ObjectCannedACL;
    Bucket?: string;
    folder?: string;
    partSize: number;
  }): Promise<CompleteMultipartUploadCommandOutput> {
    const upload = new Upload({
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

    upload.on("httpUploadProgress", (process: Progress) => {
      console.log(`File upload is ${((process.loaded as number) / (process.total as number)) * 100}`);
    });
    return await upload.done();
  }

  async uploadAssets({
    files,
    ACL = ObjectCannedACL.private,
    Bucket = AWS_BUCKET_NAME,
    folder = "public",
  }: {
    files: IFile[];
    ACL?: ObjectCannedACL;
    Bucket?: string;
    folder?: string;
  }): Promise<string[]> {
    return Promise.all(files.map((file) => this.uploadAsset({ file, ACL, Bucket, folder })));
  }

  async uploadLargeAssets({
    files,
    ACL = ObjectCannedACL.private,
    Bucket = AWS_BUCKET_NAME,
    folder = "public",
    partSize = 5,
  }: {
    files: IFile[];
    ACL?: ObjectCannedACL;
    Bucket?: string;
    folder?: string;
    partSize: number;
  }): Promise<string[]> {
    const result = await Promise.all(
      files.map((file) => this.uploadLargeAsset({ file, ACL, Bucket, folder, partSize })),
    );
    return result.map((ele) => ele.Key) as string[];
  }

  async deleteAsset(Key: string, Bucket = AWS_BUCKET_NAME): Promise<DeleteObjectCommandOutput> {
    return await this.client.send(
      new DeleteObjectCommand({
        Bucket,
        Key,
      }),
    );
  }

  async deleteAssets(Keys: string[], Bucket = AWS_BUCKET_NAME): Promise<DeleteObjectsCommandOutput> {
    return await this.client.send(
      new DeleteObjectsCommand({
        Bucket,
        Delete: { Objects: Keys.map((Key) => ({ Key })) },
      }),
    );
  }

  async listFolderDirs({
    prefix,
    Bucket = AWS_BUCKET_NAME,
  }: {
    prefix: string;
    Bucket?: string;
  }): Promise<ListObjectsV2CommandOutput> {
    // التأكد إن المسار بيبدأ باسم التطبيق وبينتهي بـ / عشان ميمسحش فولدرات متشابهة في الاسم
    const normalizedPrefix = `${APPLICATIION_NAME}/${prefix.replace(/^\/+|\/+$/g, "")}/`;

    const command = new ListObjectsV2Command({
      Bucket,
      Prefix: normalizedPrefix,
    });
    return await this.client.send(command);
  }

  async deleteFolderByPrefix({ prefix, Bucket = AWS_BUCKET_NAME }: { prefix: string; Bucket?: string }): Promise<void> {
    const { Contents } = await this.listFolderDirs({ Bucket, prefix });
    const paths = Contents?.map((ele) => ele.Key).filter((key): key is string => Boolean(key)) || [];

    if (!paths.length) return;
    await this.deleteAssets(paths, Bucket);
  }

  async getAsset({
    Bucket = AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key?: string;
  }): Promise<GetObjectCommandOutput> {
    const command = new GetObjectCommand({
      Bucket,
      Key,
    });

    return await this.client.send(command);
  }
}

export const cloudService = new CloudService();
