import multer from "multer";
import { fileTypeFromBuffer } from "file-type";
import { BadRequestException } from "../../exception";
import { Request } from "express";
import { IFile } from "../../types/file.type";

export const cloudFileUpload = ({ maxFileSize = 5 }: { maxFileSize?: number }) => {
  return multer({
    limits: { fileSize: maxFileSize * 1024 * 1024 },
  });
};

const validateSingleFile = async (file: IFile, validation: string[]) => {
  const result = await fileTypeFromBuffer(file.buffer);
  if (!result || !validation.includes(result.mime)) {
    throw new BadRequestException("Invalid file format");
  }
  return file;
};

export const processMulterUploadCloud = async ({
  req,
  validation = [],
}: {
  req: Request;
  validation: string[];
}): Promise<IFile[]> => {
  let allFiles: IFile[] = [];

  if (req.file) {
    allFiles = [req.file];
  } else if (Array.isArray(req.files)) {
    allFiles = req.files;
  } else if (req.files && typeof req.files === "object") {
    allFiles = Object.values(req.files).flat() as IFile[];
  }

  await Promise.all(allFiles.map((file) => validateSingleFile(file, validation)));

  return allFiles;
};
