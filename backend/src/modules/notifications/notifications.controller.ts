import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  /**
   * GET /api/notifications
   * List notifications for the authenticated user with pagination and optional unread filter.
   */
  @Get()
  async getMyNotifications(
    @CurrentUser() currentUser: any,
    @Query() query: QueryNotificationsDto,
  ) {
    return await this.notificationsService.getUserNotifications(currentUser.id, query);
  }

  /**
   * PATCH /api/notifications/:id/read
   * Mark a specific notification as read (strictly owned by current user).
   */
  @Patch(':id/read')
  async markAsRead(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ) {
    return await this.notificationsService.markAsRead(id, currentUser.id);
  }

  /**
   * PATCH /api/notifications/read-all
   * Mark all notifications of current user as read.
   */
  @Patch('read-all')
  @HttpCode(HttpStatus.OK)
  async markAllAsRead(@CurrentUser() currentUser: any) {
    return await this.notificationsService.markAllAsRead(currentUser.id);
  }
}
