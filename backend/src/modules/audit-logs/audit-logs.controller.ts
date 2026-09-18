import { Controller, Get, Query } from '@nestjs/common';
import { AuditLogService } from './audit-logs.service';
import { QueryAuditLogsDto } from './dto/query-audit-logs.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async findAll(@Query() query: QueryAuditLogsDto, @CurrentUser() currentUser: any) {
    return this.auditLogService.findAll(query, currentUser);
  }
}
