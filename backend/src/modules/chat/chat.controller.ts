import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateChatRequestDto } from './dto/create-chat-request.dto';
import { RespondChatRequestDto } from './dto/respond-chat-request.dto';
import { SendChatMessageDto } from './dto/send-message.dto';
import { QueryChatRequestsDto } from './dto/query-chat-requests.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('chat')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  /**
   * GET /api/chat/targets
   * Get eligible counselors and teachers in current school
   */
  @Get('targets')
  async getTargets(@CurrentUser() currentUser: any) {
    return await this.chatService.getTargetStaff(currentUser);
  }

  /**
   * POST /api/chat/requests
   * Create a new consultation chat request
   */
  @Post('requests')
  async createRequest(
    @CurrentUser() currentUser: any,
    @Body() dto: CreateChatRequestDto,
  ) {
    return await this.chatService.createRequest(currentUser, dto);
  }

  /**
   * GET /api/chat/requests
   * List incoming or outgoing chat requests
   */
  @Get('requests')
  async getRequests(
    @CurrentUser() currentUser: any,
    @Query() query: QueryChatRequestsDto,
  ) {
    return await this.chatService.getMyRequests(currentUser, query);
  }

  /**
   * PATCH /api/chat/requests/:id/respond
   * Accept or reject a chat request
   */
  @Patch('requests/:id/respond')
  async respondToRequest(
    @CurrentUser() currentUser: any,
    @Param('id') id: string,
    @Body() dto: RespondChatRequestDto,
  ) {
    return await this.chatService.respondToRequest(currentUser, id, dto);
  }

  /**
   * GET /api/chat/sessions
   * List current user's active chat conversations
   */
  @Get('sessions')
  async getSessions(@CurrentUser() currentUser: any) {
    return await this.chatService.getMySessions(currentUser);
  }

  /**
   * GET /api/chat/sessions/:id/messages
   * Get messages for a chat session
   */
  @Get('sessions/:id/messages')
  async getMessages(
    @CurrentUser() currentUser: any,
    @Param('id') id: string,
  ) {
    return await this.chatService.getSessionMessages(currentUser, id);
  }

  /**
   * POST /api/chat/sessions/:id/messages
   * Send a message in a session
   */
  @Post('sessions/:id/messages')
  async sendMessage(
    @CurrentUser() currentUser: any,
    @Param('id') id: string,
    @Body() dto: SendChatMessageDto,
  ) {
    return await this.chatService.sendMessage(currentUser, id, dto);
  }
}
