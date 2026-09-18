import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, ForbiddenException, HttpCode, HttpStatus } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { BulkActionDto } from '../../common/dto/bulk-action.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  create(@Body() createUserDto: CreateUserDto, @CurrentUser() currentUser: any) {
    return this.usersService.create(createUserDto, currentUser);
  }

  @Post('bulk-deactivate')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async bulkDeactivate(@Body() dto: BulkActionDto, @CurrentUser() currentUser: any) {
    return this.usersService.bulkDeactivate(dto.ids, currentUser);
  }

  @Post('bulk-activate')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async bulkActivate(@Body() dto: BulkActionDto, @CurrentUser() currentUser: any) {
    return this.usersService.bulkActivate(dto.ids, currentUser);
  }

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.COUNSELOR, Role.TEACHER)
  findAll(
    @Query('role') role?: Role,
    @Query('schoolId') schoolId?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('isActive') isActive?: string,
    @Query('classId') classId?: string,
    @Query('counselorId') counselorId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @CurrentUser() currentUser?: any,
  ) {
    // If not SUPER_ADMIN, strictly restrict to current user's school
    const effectiveSchoolId =
      currentUser.role === Role.SUPER_ADMIN ? schoolId : currentUser.schoolId;

    return this.usersService.findAll(
      {
        role,
        schoolId: effectiveSchoolId,
        search,
        status: status || (isActive !== undefined ? (isActive === 'true' ? 'ACTIVE' : 'INACTIVE') : undefined),
        classId,
        counselorId,
        page,
        limit,
        sortBy,
        sortOrder,
      },
      currentUser,
    );
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() currentUser: any) {
    return this.usersService.findOne(id, currentUser);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.usersService.update(id, updateUserDto, currentUser);
  }

  @Patch(':id/deactivate')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async deactivate(@Param('id') id: string, @CurrentUser() currentUser: any) {
    return this.usersService.deactivate(id, currentUser);
  }

  @Patch(':id/activate')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async activate(@Param('id') id: string, @CurrentUser() currentUser: any) {
    return this.usersService.activate(id, currentUser);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async remove(@Param('id') id: string, @CurrentUser() currentUser: any) {
    // Deletes/deactivates user safely preserving educational integrity
    return this.usersService.deactivate(id, currentUser);
  }

  @Patch('students/:studentId/assign-counselor')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  async assignCounselor(
    @Param('studentId') studentId: string,
    @Body() body: { counselorProfileId?: string | null; counselorId?: string | null },
    @CurrentUser() currentUser: any,
  ) {
    const targetCounselorId = body.counselorProfileId !== undefined ? body.counselorProfileId : body.counselorId;
    return this.usersService.assignCounselor(studentId, targetCounselorId ?? null, currentUser);
  }
}
