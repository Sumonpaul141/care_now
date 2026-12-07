import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import type { AuthUser } from '../../../common/types/auth-user.type';
import type { AdminUserResponseDto } from '../dtos/response/admin-user.response.dto';
import { ListAdminUsersQueryDto } from '../dtos/request/list-admin-users.query.dto';
import { UpdateUserStatusRequestDto } from '../dtos/request/update-user-status.request.dto';
import {
  type AdminUserPage,
  AdminUserService,
} from '../services/admin-user.service';

@Controller('admin/users')
@Roles(UserRole.PLATFORM_ADMIN)
export class AdminUserController {
  constructor(private readonly adminUserService: AdminUserService) {}

  @Get()
  @ResponseMessage('Users retrieved.')
  list(@Query() query: ListAdminUsersQueryDto): Promise<AdminUserPage> {
    return this.adminUserService.list(query);
  }

  @Patch(':id/status')
  @ResponseMessage('User status updated.')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateUserStatusRequestDto,
  ): Promise<AdminUserResponseDto> {
    return this.adminUserService.updateStatus(id, user, dto);
  }
}
