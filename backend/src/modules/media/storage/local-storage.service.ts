import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { StorageService, SavedFileResult } from './storage.interface';

@Injectable()
export class LocalStorageService implements StorageService {
  private readonly logger = new Logger(LocalStorageService.name);
  private readonly baseUploadDir: string;

  constructor() {
    this.baseUploadDir = process.env.UPLOAD_DIR
      ? path.resolve(process.env.UPLOAD_DIR)
      : path.resolve(process.cwd(), 'uploads');
    this.ensureDirectoryExists(this.baseUploadDir);
  }

  private ensureDirectoryExists(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  async saveFile(
    file: Express.Multer.File,
    subDirectory: string,
  ): Promise<SavedFileResult> {
    const sanitizedSubDir = subDirectory.replace(/\\/g, '/').replace(/\.\./g, '');
    const targetDir = path.join(this.baseUploadDir, sanitizedSubDir);
    this.ensureDirectoryExists(targetDir);

    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueFileName = `${randomUUID()}${ext}`;
    const fullFilePath = path.join(targetDir, uniqueFileName);

    await fs.promises.writeFile(fullFilePath, file.buffer);

    // Relative storageKey from base uploads
    const storageKey = path
      .relative(this.baseUploadDir, fullFilePath)
      .replace(/\\/g, '/');

    return {
      storageKey,
      fileName: uniqueFileName,
      size: file.size,
    };
  }

  getFilePath(storageKey: string): string {
    const sanitizedKey = storageKey.replace(/\\/g, '/').replace(/\.\./g, '');
    const fullPath = path.resolve(this.baseUploadDir, sanitizedKey);

    // Path traversal guard
    if (!fullPath.startsWith(this.baseUploadDir)) {
      throw new Error('مسیر فایل نامعتبر است');
    }

    return fullPath;
  }

  async deleteFile(storageKey: string): Promise<void> {
    try {
      const fullPath = this.getFilePath(storageKey);
      if (fs.existsSync(fullPath)) {
        await fs.promises.unlink(fullPath);
      }
    } catch (err) {
      this.logger.warn(`Failed to delete local file: ${storageKey}`, err);
    }
  }

  async fileExists(storageKey: string): Promise<boolean> {
    try {
      const fullPath = this.getFilePath(storageKey);
      await fs.promises.access(fullPath, fs.constants.F_OK);
      return true;
    } catch {
      return false;
    }
  }

  getFileStream(storageKey: string): NodeJS.ReadableStream {
    const fullPath = this.getFilePath(storageKey);
    return fs.createReadStream(fullPath);
  }
}
