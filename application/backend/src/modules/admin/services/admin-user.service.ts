import { HttpStatus, Injectable } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { buildPaginationMeta } from '../../../common/dtos/pagination-meta.dto';
import type { PaginationMetaDto } from '../../../common/dtos/pagination-meta.dto';
import { ErrorCode } from '../../../common/enums/error-code.enum';
import { AppException } from '../../../common/exceptions/app.exception';
import type { AuthUser } from '../../../common/types/auth-user.type';
import { TransactionService } from '../../../shared/database/transaction.service';
import { RefreshTokenRepository } from '../../auth/repositories/refresh-token.repository';
import type { AdminUserResponseDto } from '../dtos/response/admin-user.response.dto';
import type { ListAdminUsersQueryDto } from '../dtos/request/list-admin-users.query.dto';
import {
  AdminUserStatusDecision,
  type UpdateUserStatusRequestDto,
} from '../dtos/request/update-user-status.request.dto';
import { toAdminUserResponseDto } from '../mappers/admin-user.mapper';
import { AdminUserRepository } from '../repositories/admin-user.repository';

export interface AdminUserPage {
  items: AdminUserResponseDto[];
  meta: PaginationMetaDto;
}

@Injectable()
export class AdminUserService {
  constructor(
    private readonly adminUserRepository: AdminUserRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly transactionService: TransactionService,
  ) {}

  async list(query: ListAdminUsersQueryDto): Promise<AdminUserPage> {
    const { items, total } = await this.adminUserRepository.list({
      page: query.page,
      limit: query.limit,
      role: query.role,
      status: query.status,
      search: query.search,
    });
    return {
      items: items.map(toAdminUserResponseDto),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async updateStatus(
    targetId: string,
    actor: AuthUser,
    dto: UpdateUserStatusRequestDto,
  ): Promise<AdminUserResponseDto> {
    if (targetId === actor.id) {
      throw this.conflict('You cannot change your own account status.');
    }

    const target = await this.adminUserRepository.findById(targetId);
    if (!target) throw this.notFound('User not found.');

    if (target.role === UserRole.PLATFORM_ADMIN) {
      throw this.conflict('Platform administrator accounts cannot be suspended.');
    }

    const nextActive = dto.decision === AdminUserStatusDecision.REACTIVATE;
    if (target.isActive === nextActive) {
      throw this.conflict(
        nextActive
          ? 'This account is already active.'
          : 'This account is already suspended.',
      );
    }

    const reason = dto.reason?.trim() || null;
    if (!nextActive && !reason) {
      throw new AppException(
        ErrorCode.VALIDATION_ERROR,
        'Validation failed',
        HttpStatus.BAD_REQUEST,
        [{ field: 'reason', constraints: ['A suspension reason is required.'] }],
      );
    }

    const now = new Date();
    const updated = await this.transactionService.run(async (tx) => {
      const next = await this.adminUserRepository.setActive(
        targetId,
        nextActive,
        tx,
      );
      if (!nextActive) {
        await this.refreshTokenRepository.revokeAllForUser(targetId, now, tx);
      }
      await this.adminUserRepository.createAuditLog(
        {
          actorId: actor.id,
          action: nextActive ? 'USER_REACTIVATED' : 'USER_SUSPENDED',
          entityType: 'User',
          entityId: targetId,
          metadata: { reason },
        },
        tx,
      );
      return next;
    });

    return toAdminUserResponseDto(updated);
  }

  private notFound(message: string): AppException {
    return new AppException(
      ErrorCode.COMMON_NOT_FOUND,
      message,
      HttpStatus.NOT_FOUND,
    );
  }

  private conflict(message: string): AppException {
    return new AppException(
      ErrorCode.COMMON_CONFLICT,
      message,
      HttpStatus.CONFLICT,
    );
  }
}
