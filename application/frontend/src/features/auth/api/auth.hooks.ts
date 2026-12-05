'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getProfile,
  loginWithPassword,
  registerAccount,
  requestContactChange,
  requestOtpCode,
  resetPassword,
  updateProfile,
  verifyOtpCode,
} from './auth.api';

export const authKeys = {
  all: ['auth'] as const,
  me: ['auth', 'me'] as const,
};

export function useProfileQuery() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: getProfile,
  });
}

export function useLoginMutation() {
  return useMutation({ mutationFn: loginWithPassword });
}

export function useRegisterMutation() {
  return useMutation({ mutationFn: registerAccount });
}

export function useRequestOtpMutation() {
  return useMutation({ mutationFn: requestOtpCode });
}

export function useVerifyOtpMutation() {
  return useMutation({ mutationFn: verifyOtpCode });
}

export function useResetPasswordMutation() {
  return useMutation({ mutationFn: resetPassword });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

export function useRequestContactChangeMutation() {
  return useMutation({ mutationFn: requestContactChange });
}
