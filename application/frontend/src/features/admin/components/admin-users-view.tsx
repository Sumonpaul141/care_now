'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type {
  AdminUserDto,
  AdminUserStatus,
  AdminUserStatusDecision,
} from '@/common/types/admin.types';
import type { UserRole } from '@/common/types/auth.types';
import { formatDate } from '@/common/utils/time';
import { messageOf } from '@/common/utils/form-error';
import {
  useAdminUsersQuery,
  useUpdateUserStatusMutation,
} from '@/features/admin/api/admin.hooks';
import { FormAlert } from '@/shared/components/feedback/form-alert';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Dialog } from '@/shared/components/ui/dialog';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Select } from '@/shared/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table';
import { Textarea } from '@/shared/components/ui/textarea';
import { useDictionary, useLocale } from '@/shared/providers/locale-provider';
import { useSession } from '@/shared/providers/session-provider';

type TabStatus = 'ALL' | AdminUserStatus;

const TABS: TabStatus[] = ['ALL', 'ACTIVE', 'SUSPENDED'];
const ROLES: UserRole[] = [
  'PUBLIC',
  'DOCTOR',
  'HOSPITAL_STAFF',
  'HOSPITAL_ADMIN',
  'PLATFORM_ADMIN',
];
const PAGE_SIZE = 10;

export function AdminUsersView() {
  const { locale, dictionary } = useLocale();
  const { user: currentUser } = useSession();
  const dict = dictionary.admin.users;

  const [tab, setTab] = useState<TabStatus>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<'' | UserRole>('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      ...(tab === 'ALL' ? {} : { status: tab }),
      ...(search ? { search } : {}),
      ...(role ? { role } : {}),
    }),
    [page, role, search, tab],
  );

  const usersQuery = useAdminUsersQuery(query);
  const statusMutation = useUpdateUserStatusMutation();

  const [target, setTarget] = useState<AdminUserDto | null>(null);
  const [decision, setDecision] = useState<AdminUserStatusDecision>('SUSPEND');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  function openStatusDialog(user: AdminUserDto, next: AdminUserStatusDecision): void {
    setTarget(user);
    setDecision(next);
    setReason('');
    setReasonError(null);
    setDialogError(null);
  }

  function closeStatusDialog(): void {
    if (statusMutation.isPending) return;
    setTarget(null);
  }

  const needsReason = decision === 'SUSPEND';

  async function submitStatus(): Promise<void> {
    if (!target) return;
    setDialogError(null);
    const trimmed = reason.trim();
    if (needsReason && !trimmed) {
      setReasonError(dict.reasonRequired);
      return;
    }
    setReasonError(null);

    try {
      await statusMutation.mutateAsync({
        id: target.id,
        payload: { decision, ...(trimmed ? { reason: trimmed } : {}) },
      });
      toast.success(needsReason ? dict.suspended : dict.reactivated);
      setTarget(null);
    } catch (error) {
      setDialogError(messageOf(error, dictionary.admin.errors.generic));
    }
  }

  const items = usersQuery.data?.items ?? [];
  const meta = usersQuery.data?.meta;

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500">{dict.description}</p>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4">
          {TABS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setTab(value);
                setPage(1);
              }}
              className={
                tab === value
                  ? 'border-b-2 border-teal-600 px-3 py-3 text-sm font-medium text-teal-700'
                  : 'border-b-2 border-transparent px-3 py-3 text-sm text-slate-500 hover:text-slate-800'
              }
            >
              {dict.tabs[value]}
            </button>
          ))}
        </div>

        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={dict.searchPlaceholder}
            aria-label={dict.searchPlaceholder}
          />
          <Select
            value={role}
            onChange={(event) => {
              setRole(event.target.value as '' | UserRole);
              setPage(1);
            }}
            aria-label={dict.allRoles}
          >
            <option value="">{dict.allRoles}</option>
            {ROLES.map((option) => (
              <option key={option} value={option}>
                {dictionary.profile.roles[option]}
              </option>
            ))}
          </Select>
          <p className="self-center text-sm text-slate-500">
            {dict.count.replace('{count}', String(meta?.totalItems ?? 0))}
          </p>
        </div>

        {usersQuery.isError ? (
          <div className="space-y-3 p-6 text-center">
            <p className="text-sm text-slate-500">{dictionary.admin.errors.loadFailed}</p>
            <Button variant="outline" size="sm" onClick={() => void usersQuery.refetch()}>
              {dictionary.common.retry}
            </Button>
          </div>
        ) : usersQuery.isLoading ? (
          <p className="p-10 text-center text-sm text-slate-500">{dictionary.common.loading}</p>
        ) : items.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">{dict.empty}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.columns.name}</TableHead>
                <TableHead>{dict.columns.contact}</TableHead>
                <TableHead>{dict.columns.role}</TableHead>
                <TableHead>{dict.columns.status}</TableHead>
                <TableHead>{dict.columns.joined}</TableHead>
                <TableHead className="text-right">{dict.columns.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((user) => {
                const isSelf = user.id === currentUser?.id;
                const isAdmin = user.role === 'PLATFORM_ADMIN';
                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-900">{user.fullName}</p>
                        {isSelf ? <Badge tone="info">{dict.you}</Badge> : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-slate-700">{user.phone}</p>
                      <p className="text-xs text-slate-500">{user.email ?? '—'}</p>
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {dictionary.profile.roles[user.role]}
                    </TableCell>
                    <TableCell>
                      <Badge tone={user.isActive ? 'success' : 'danger'}>
                        {user.isActive ? dict.status.ACTIVE : dict.status.SUSPENDED}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {formatDate(user.createdAt, locale)}
                    </TableCell>
                    <TableCell className="text-right">
                      {isSelf || isAdmin ? (
                        <span className="text-slate-400">—</span>
                      ) : user.isActive ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openStatusDialog(user, 'SUSPEND')}
                        >
                          {dict.suspend}
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openStatusDialog(user, 'REACTIVATE')}
                        >
                          {dict.reactivate}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
          <p className="text-xs text-slate-500">
            {dict.pageInfo
              .replace('{page}', String(meta?.page ?? page))
              .replace('{total}', String(Math.max(meta?.totalPages ?? 1, 1)))}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!meta?.hasPrev || usersQuery.isFetching}
              onClick={() => setPage((current) => Math.max(current - 1, 1))}
            >
              {dictionary.common.previous}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!meta?.hasNext || usersQuery.isFetching}
              onClick={() => setPage((current) => current + 1)}
            >
              {dictionary.common.next}
            </Button>
          </div>
        </div>
      </div>

      <Dialog
        open={Boolean(target)}
        onClose={closeStatusDialog}
        title={needsReason ? dict.suspendTitle : dict.reactivateTitle}
        description={
          needsReason ? dict.suspendDescription : dict.reactivateDescription
        }
        footer={
          <>
            <Button variant="outline" onClick={closeStatusDialog} disabled={statusMutation.isPending}>
              {dictionary.common.cancel}
            </Button>
            <Button onClick={() => void submitStatus()} disabled={statusMutation.isPending}>
              {statusMutation.isPending ? dict.saving : needsReason ? dict.suspend : dict.reactivate}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {target ? (
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="font-medium text-slate-900">{target.fullName}</p>
              <p className="text-sm text-slate-500">
                {target.phone} · {dictionary.profile.roles[target.role]}
              </p>
            </div>
          ) : null}

          {dialogError ? <FormAlert>{dialogError}</FormAlert> : null}

          {needsReason ? (
            <div className="space-y-1.5">
              <Label htmlFor="suspend-reason">{dict.reason}</Label>
              <Textarea
                id="suspend-reason"
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (reasonError) setReasonError(null);
                }}
                placeholder={dict.reasonHint}
                aria-invalid={Boolean(reasonError)}
              />
              {reasonError ? (
                <p className="text-xs text-destructive" role="alert">
                  {reasonError}
                </p>
              ) : (
                <p className="text-xs text-slate-500">{dict.reasonHint}</p>
              )}
            </div>
          ) : null}
        </div>
      </Dialog>
    </div>
  );
}
