'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { localeHref, routes } from '@/common/constants/routes.constants';
import type {
  AdminHospitalDto,
  HospitalReviewDecision,
} from '@/common/types/admin.types';
import type { HospitalStatus, HospitalType } from '@/common/types/hospital.types';
import { HOSPITAL_TYPES } from '@/common/types/hospital.types';
import { formatDate, formatRelativeTime, isOlderThanHours } from '@/common/utils/time';
import { messageOf } from '@/common/utils/form-error';
import {
  useAdminHospitalsQuery,
  useHospitalCitiesQuery,
  useReviewHospitalMutation,
} from '@/features/admin/api/admin.hooks';
import { HospitalStatusBadge } from '@/features/hospital/components/hospital-badges';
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

type TabStatus = 'ALL' | Exclude<HospitalStatus, 'REJECTED'>;

const TABS: TabStatus[] = ['ALL', 'VERIFIED', 'PENDING', 'SUSPENDED'];
const PAGE_SIZE = 10;

function escapeCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function AdminHospitalsView() {
  const { locale, dictionary } = useLocale();
  const dict = dictionary.admin.hospitals;

  const [tab, setTab] = useState<TabStatus>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [type, setType] = useState<'' | HospitalType>('');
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
      ...(city ? { city } : {}),
      ...(type ? { type } : {}),
    }),
    [city, page, search, tab, type],
  );

  const hospitalsQuery = useAdminHospitalsQuery(query);
  const citiesQuery = useHospitalCitiesQuery();
  const reviewMutation = useReviewHospitalMutation();

  const [reviewing, setReviewing] = useState<AdminHospitalDto | null>(null);
  const [decision, setDecision] = useState<HospitalReviewDecision>('APPROVE');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  function openReview(hospital: AdminHospitalDto): void {
    setReviewing(hospital);
    setDecision('APPROVE');
    setReason('');
    setReasonError(null);
    setDialogError(null);
  }

  function closeReview(): void {
    if (reviewMutation.isPending) return;
    setReviewing(null);
  }

  const needsReason = decision === 'REJECT' || decision === 'SUSPEND';

  async function submitReview(): Promise<void> {
    if (!reviewing) return;
    setDialogError(null);
    const trimmed = reason.trim();
    if (needsReason && !trimmed) {
      setReasonError(dict.reasonRequired);
      return;
    }
    setReasonError(null);

    try {
      await reviewMutation.mutateAsync({
        id: reviewing.id,
        payload: { decision, ...(trimmed ? { reason: trimmed } : {}) },
      });
      toast.success(dict.reviewed);
      setReviewing(null);
    } catch (error) {
      setDialogError(messageOf(error, dictionary.admin.errors.generic));
    }
  }

  function exportCsv(): void {
    const rows = hospitalsQuery.data?.items ?? [];
    if (rows.length === 0) return;

    const header = [
      'Hospital',
      'Type',
      'City',
      'Care units',
      'Last availability update',
      'Status',
    ];
    const lines = rows.map((hospital) =>
      [
        hospital.name,
        dictionary.hospital.type[hospital.type],
        hospital.city,
        hospital.careUnitTypes
          .map((unitType) => dictionary.hospital.unitType[unitType])
          .join(' / '),
        hospital.lastAvailabilityUpdateAt
          ? formatDate(hospital.lastAvailabilityUpdateAt, locale)
          : '',
        dictionary.hospital.status[hospital.status],
      ]
        .map((value) => escapeCsv(String(value)))
        .join(','),
    );

    const blob = new Blob([[header.join(','), ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hospitals-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const items = hospitalsQuery.data?.items ?? [];
  const meta = hospitalsQuery.data?.meta;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{dict.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" asChild>
            <Link href={localeHref(locale, routes.admin.newHospital)}>{dict.create}</Link>
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={items.length === 0}>
            {dict.export}
          </Button>
        </div>
      </div>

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

        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={dict.searchPlaceholder}
            aria-label={dict.searchPlaceholder}
          />
          <Select
            value={city}
            onChange={(event) => {
              setCity(event.target.value);
              setPage(1);
            }}
            aria-label={dict.allCities}
          >
            <option value="">{dict.allCities}</option>
            {(citiesQuery.data ?? []).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
          <Select
            value={type}
            onChange={(event) => {
              setType(event.target.value as '' | HospitalType);
              setPage(1);
            }}
            aria-label={dict.allTypes}
          >
            <option value="">{dict.allTypes}</option>
            {HOSPITAL_TYPES.map((option) => (
              <option key={option} value={option}>
                {dictionary.hospital.type[option]}
              </option>
            ))}
          </Select>
          <p className="self-center text-sm text-slate-500">
            {dict.count.replace('{count}', String(meta?.totalItems ?? 0))}
          </p>
        </div>

        {hospitalsQuery.isError ? (
          <div className="space-y-3 p-6 text-center">
            <p className="text-sm text-slate-500">{dictionary.admin.errors.loadFailed}</p>
            <Button variant="outline" size="sm" onClick={() => void hospitalsQuery.refetch()}>
              {dictionary.common.retry}
            </Button>
          </div>
        ) : hospitalsQuery.isLoading ? (
          <p className="p-10 text-center text-sm text-slate-500">{dictionary.common.loading}</p>
        ) : items.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">{dict.empty}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.columns.hospital}</TableHead>
                <TableHead>{dict.columns.type}</TableHead>
                <TableHead>{dict.columns.careUnits}</TableHead>
                <TableHead>{dict.columns.availability}</TableHead>
                <TableHead>{dict.columns.status}</TableHead>
                <TableHead className="text-right">{dict.columns.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((hospital) => (
                <TableRow key={hospital.id}>
                  <TableCell>
                    <p className="font-medium text-slate-900">{hospital.name}</p>
                    <p className="text-xs text-slate-500">
                      {hospital.city} · {hospital.district}
                    </p>
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {dictionary.hospital.type[hospital.type]}
                  </TableCell>
                  <TableCell>
                    {hospital.careUnitTypes.length === 0 ? (
                      <span className="text-slate-400">{dict.noUnits}</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {hospital.careUnitTypes.map((unitType) => (
                          <Badge key={unitType} tone="info">
                            {dictionary.hospital.unitType[unitType]}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {hospital.lastAvailabilityUpdateAt ? (
                      <div className="space-y-1">
                        <p className="text-slate-600">
                          {formatRelativeTime(hospital.lastAvailabilityUpdateAt, locale)}
                        </p>
                        {isOlderThanHours(hospital.lastAvailabilityUpdateAt, 6) ? (
                          <Badge tone="warning">{dict.outdated}</Badge>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-slate-400">{dict.noAvailability}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <HospitalStatusBadge status={hospital.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link
                          href={localeHref(locale, routes.admin.editHospital(hospital.id))}
                        >
                          {dict.edit}
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openReview(hospital)}>
                        {dict.review}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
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
              disabled={!meta?.hasPrev || hospitalsQuery.isFetching}
              onClick={() => setPage((current) => Math.max(current - 1, 1))}
            >
              {dictionary.common.previous}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!meta?.hasNext || hospitalsQuery.isFetching}
              onClick={() => setPage((current) => current + 1)}
            >
              {dictionary.common.next}
            </Button>
          </div>
        </div>
      </div>

      <Dialog
        open={Boolean(reviewing)}
        onClose={closeReview}
        title={dict.reviewTitle}
        description={dict.reviewDescription}
        footer={
          <>
            <Button variant="outline" onClick={closeReview} disabled={reviewMutation.isPending}>
              {dictionary.common.cancel}
            </Button>
            <Button onClick={() => void submitReview()} disabled={reviewMutation.isPending}>
              {reviewMutation.isPending ? dict.saving : dict.confirm}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {reviewing ? (
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="font-medium text-slate-900">{reviewing.name}</p>
              <p className="text-sm text-slate-500">
                {dictionary.hospital.type[reviewing.type]} · {reviewing.city}
              </p>
              <div className="mt-2">
                <HospitalStatusBadge status={reviewing.status} />
              </div>
            </div>
          ) : null}

          {dialogError ? <FormAlert>{dialogError}</FormAlert> : null}

          <div className="space-y-2">
            <Label>{dict.decision}</Label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: 'APPROVE', label: dict.approve },
                  { value: 'REJECT', label: dict.reject },
                  { value: 'SUSPEND', label: dict.suspend },
                ] as { value: HospitalReviewDecision; label: string }[]
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setDecision(option.value);
                    setReasonError(null);
                  }}
                  className={
                    decision === option.value
                      ? 'rounded-md border border-teal-600 bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-700'
                      : 'rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50'
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {needsReason ? (
            <div className="space-y-1.5">
              <Label htmlFor="review-reason">{dict.reason}</Label>
              <Textarea
                id="review-reason"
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
                <p className="text-xs text-slate-500">{dict.rejection}</p>
              )}
            </div>
          ) : null}
        </div>
      </Dialog>
    </div>
  );
}
