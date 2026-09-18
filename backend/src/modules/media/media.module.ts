import { Module } from '@nestjs/common';
import { MediaService } from './media.service';
import { MediaController } from './media.controller';
import { STORAGE_SERVICE } from './storage/storage.interface';
import { LocalStorageService } from './storage/local-storage.service';

@Module({
  controllers: [MediaController],
  providers: [
    MediaService,
    {
      provide: STORAGE_SERVICE,
      useClass: LocalStorageService,
    },
  ],
  exports: [MediaService, STORAGE_SERVICE],
})
export class MediaModule {}
