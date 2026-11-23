import multer from "multer";
import { randomUUID } from "node:crypto";
import { readFile, unlink } from "node:fs/promises";
import { fileTypeFromBuffer } from "file-type";
import { BadRequestException } from "../../exception";
import { Request } from "express";
import { StorageApproach } from "../../enum";
import { tmpdir } from "node:os";
import { IFile } from "../../types/file.type";

export const fileValidation = {
  image: ["image/jpeg", "image/png", "image/gif"],
  files: ["application/pdf", "application/json"],
};

export const localFileUpload = ({
  maxFileSize = 5,
  storageApproach = StorageApproach.MEMORY,
}: {
  maxFileSize?: number;
  storageApproach?: StorageApproach;
}) => {
  const storage =
    storageApproach == StorageApproach.MEMORY
      ? multer.memoryStorage()
      : multer.diskStorage({
          destination(req, file, callback) {
            callback(null, tmpdir());
          },
          filename(req, file, callback) {
            callback(null, `${randomUUID()}-${file.originalname}`);
          },
        });

  return multer({ storage, limits: { fileSize: maxFileSize * 1024 * 1024 } });
};

const validateAndPrepareFile = async (file: IFile, validation: string[]): Promise<IFile> => {
  try {
    if (file.path) {
      file.buffer = await readFile(file.path);
    }

    const result = await fileTypeFromBuffer(file.buffer);
    if (!result || !validation.includes(result.mime)) {
      throw new BadRequestException("Invalid file format");
    }

    return file;
  } finally {
    if (file.path) {
      await unlink(file.path).catch(() => {});
      delete (file as any).path;
    }
  }
};

export const processFile = async ({ file, validation = [] }: { file: IFile; validation: string[] }): Promise<IFile> => {
  return validateAndPrepareFile(file, validation);
};

export const processFiles = async ({
  files = [],
  validation = [],
}: {
  files: IFile[];
  validation: string[];
}): Promise<IFile[]> => {
  return Promise.all(files.map((file) => validateAndPrepareFile(file, validation)));
};

export const processFields = async ({
  fields = {},
  validation = [],
}: {
  fields: Record<string, IFile[]>;
  validation: string[];
}): Promise<IFile[]> => {
  const allFiles = Object.values(fields).flat();
  return Promise.all(allFiles.map((file) => validateAndPrepareFile(file, validation)));
};

export const processMulterUpload = async ({ req, validation = [] }: { req: Request; validation: string[] }) => {
  if (req.file) {
    return processFile({ file: req.file, validation });
  } else if (Array.isArray(req.files)) {
    return processFiles({ files: req.files, validation });
  } else if (req.files && typeof req.files === "object" && Object.keys(req.files).length) {
    return processFields({ fields: req.files, validation });
  }
  return undefined;
};
