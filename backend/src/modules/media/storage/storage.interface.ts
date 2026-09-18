export interface SavedFileResult {
  storageKey: string;
  fileName: string;
  size: number;
}

export interface StorageService {
  saveFile(file: Express.Multer.File, subDirectory: string): Promise<SavedFileResult>;
  getFilePath(storageKey: string): string;
  deleteFile(storageKey: string): Promise<void>;
  fileExists(storageKey: string): Promise<boolean>;
  getFileStream?(storageKey: string): NodeJS.ReadableStream | Promise<NodeJS.ReadableStream>;
}

export const STORAGE_SERVICE = 'STORAGE_SERVICE';
