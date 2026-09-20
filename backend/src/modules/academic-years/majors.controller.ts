import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { AcademicYearsService } from './academic-years.service';
import { CreateMajorDto, UpdateMajorDto } from './dto/create-major.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('majors')
export class MajorsController {
  constructor(private readonly service: AcademicYearsService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  create(@Body() dto: CreateMajorDto, @CurrentUser() user: any) {
    const schoolId = user.role === Role.SUPER_ADMIN ? (dto.schoolId || user.schoolId) : user.schoolId;
    if (!schoolId) {
      throw new ForbiddenException('شناسه مدرسه مشخص نشده است');
    }
    return this.service.createMajor(dto, schoolId, user);
  }

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('isActive') isActive?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @CurrentUser() user?: any,
  ) {
    const schoolId = user.role === Role.SUPER_ADMIN ? undefined : user.schoolId;
    const isActiveBool = isActive !== undefined ? isActive === 'true' : undefined;
    return this.service.findAllMajors(schoolId, { search, isActive: isActiveBool, page, limit });
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.findOneMajor(id, user);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateMajorDto, @CurrentUser() user: any) {
    return this.service.updateMajor(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.deleteMajor(id, user);
  }
}
