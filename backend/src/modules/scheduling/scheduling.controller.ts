import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SchedulingService } from './scheduling.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { GenerateSessionsDto } from './dto/generate-sessions.dto';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('schedules')
export class SchedulesController {
  constructor(private readonly schedulingService: SchedulingService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  create(@Body() dto: CreateScheduleDto, @CurrentUser() user: any) {
    return this.schedulingService.createSchedule(dto, user);
  }

  @Post('generate-sessions')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  generateSessions(@Body() dto: GenerateSessionsDto, @CurrentUser() user: any) {
    return this.schedulingService.generateSessions(dto, user);
  }

  @Get()
  findAll(@Query() query: any, @CurrentUser() user: any) {
    return this.schedulingService.findAllSchedules(query, user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.schedulingService.findScheduleById(id, user);
  }

  @Put(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateScheduleDto,
    @CurrentUser() user: any,
  ) {
    return this.schedulingService.updateSchedule(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.schedulingService.deleteSchedule(id, user);
  }
}

@Controller('sessions')
export class SessionsController {
  constructor(private readonly schedulingService: SchedulingService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.TEACHER)
  create(@Body() dto: CreateSessionDto, @CurrentUser() user: any) {
    return this.schedulingService.createSession(dto, user);
  }

  @Get()
  findAll(@Query() query: any, @CurrentUser() user: any) {
    return this.schedulingService.findAllSessions(query, user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.schedulingService.findSessionById(id, user);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.TEACHER)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSessionDto,
    @CurrentUser() user: any,
  ) {
    return this.schedulingService.updateSession(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL)
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.schedulingService.deleteSession(id, user);
  }
}
