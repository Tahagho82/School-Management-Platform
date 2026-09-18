import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  UseInterceptors,
  UploadedFile,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { MediaService } from './media.service';
import { UploadMediaDto } from './dto/upload-media.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  async uploadMedia(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadMediaDto,
    @CurrentUser() user: any,
  ) {
    return this.mediaService.uploadMedia(user, file, dto);
  }

  @Post('cleanup-orphans')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  @HttpCode(HttpStatus.OK)
  async cleanupOrphans(
    @CurrentUser() user: any,
    @Body('olderThanHours') olderThanHours?: number,
  ) {
    return this.mediaService.cleanupOrphanMedia(olderThanHours ?? 24, user);
  }

  @Get(':id')
  async getMedia(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Res() res: Response,
  ) {
    const { media, filePath } = await this.mediaService.getMedia(id, user);

    res.setHeader('Content-Type', media.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(media.originalName)}"`,
    );

    return res.sendFile(filePath);
  }

  @Delete(':id')
  async deleteMedia(@Param('id') id: string, @CurrentUser() user: any) {
    return this.mediaService.deleteMedia(id, user);
  }
}
