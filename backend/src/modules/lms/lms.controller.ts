import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { LmsService } from './lms.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { UpdateModuleDto } from './dto/update-module.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { CreateMaterialDto } from './dto/create-material.dto';
import { UpdateMaterialDto } from './dto/update-material.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('lms')
export class LmsController {
  constructor(private readonly lmsService: LmsService) {}

  // -------------------------------------------------------------
  // Workspaces
  // -------------------------------------------------------------

  @Get('workspaces')
  listWorkspaces(@CurrentUser() user: any, @Query() query: any) {
    return this.lmsService.listWorkspaces(user, query);
  }

  @Post('workspaces/init')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  initWorkspace(@Body() dto: CreateWorkspaceDto, @CurrentUser() user: any) {
    return this.lmsService.initOrGetWorkspace(dto, user);
  }

  @Get('workspaces/:id')
  getWorkspace(@Param('id') id: string, @CurrentUser() user: any) {
    return this.lmsService.getWorkspace(id, user);
  }

  @Patch('workspaces/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  updateWorkspace(
    @Param('id') id: string,
    @Body() dto: UpdateWorkspaceDto,
    @CurrentUser() user: any,
  ) {
    return this.lmsService.updateWorkspace(id, dto, user);
  }

  @Delete('workspaces/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  deleteWorkspace(@Param('id') id: string, @CurrentUser() user: any) {
    return this.lmsService.deleteWorkspace(id, user);
  }

  @Get('workspaces/:id/progress/:studentId')
  getStudentProgress(
    @Param('id') id: string,
    @Param('studentId') studentId: string,
    @CurrentUser() user: any,
  ) {
    return this.lmsService.getStudentProgress(id, studentId, user);
  }

  // -------------------------------------------------------------
  // Modules
  // -------------------------------------------------------------

  @Post('modules')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  createModule(@Body() dto: CreateModuleDto, @CurrentUser() user: any) {
    return this.lmsService.createModule(dto, user);
  }

  @Patch('modules/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  updateModule(
    @Param('id') id: string,
    @Body() dto: UpdateModuleDto,
    @CurrentUser() user: any,
  ) {
    return this.lmsService.updateModule(id, dto, user);
  }

  @Delete('modules/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  deleteModule(@Param('id') id: string, @CurrentUser() user: any) {
    return this.lmsService.deleteModule(id, user);
  }

  // -------------------------------------------------------------
  // Lessons
  // -------------------------------------------------------------

  @Post('lessons')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  createLesson(@Body() dto: CreateLessonDto, @CurrentUser() user: any) {
    return this.lmsService.createLesson(dto, user);
  }

  @Patch('lessons/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  updateLesson(
    @Param('id') id: string,
    @Body() dto: UpdateLessonDto,
    @CurrentUser() user: any,
  ) {
    return this.lmsService.updateLesson(id, dto, user);
  }

  @Delete('lessons/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  deleteLesson(@Param('id') id: string, @CurrentUser() user: any) {
    return this.lmsService.deleteLesson(id, user);
  }

  // -------------------------------------------------------------
  // Materials
  // -------------------------------------------------------------

  @Post('materials')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  createMaterial(@Body() dto: CreateMaterialDto, @CurrentUser() user: any) {
    return this.lmsService.createMaterial(dto, user);
  }

  @Patch('materials/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  updateMaterial(
    @Param('id') id: string,
    @Body() dto: UpdateMaterialDto,
    @CurrentUser() user: any,
  ) {
    return this.lmsService.updateMaterial(id, dto, user);
  }

  @Delete('materials/:id')
  @Roles(Role.TEACHER, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  deleteMaterial(@Param('id') id: string, @CurrentUser() user: any) {
    return this.lmsService.deleteMaterial(id, user);
  }
}
