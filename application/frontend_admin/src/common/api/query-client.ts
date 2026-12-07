import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from './api-error';

function reportError(error: unknown): void {
  if (error instanceof ApiError) {
    // Forms bind validation details to their own fields.
    if (error.isValidation) return;
    toast.error(error.message);
    return;
  }
  toast.error('Something went wrong. Please try again.');
}

/**
 * One client for the whole app.
 * Query and mutation errors reach the user here unless a caller handles them.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) =>
          error instanceof ApiError && error.statusCode >= 500 && failureCount < 1,
      },
      mutations: {
        retry: false,
      },
    },
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.meta?.silentError === true) return;
        reportError(error);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (mutation.meta?.silentError === true) return;
        reportError(error);
      },
    }),
  });
}
