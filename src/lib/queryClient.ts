import { QueryClient } from '@tanstack/react-query'

/**
 * Shared TanStack Query client.
 *
 * Inventories change slowly and this is a single-user app, so we lean on
 * caching rather than refetching constantly.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data is considered fresh for a minute, so switching between the grid
      // and a detail page does not re-hit the network every time.
      staleTime: 60_000,
      // On a phone, tabbing away and back should not trigger a refetch storm.
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})
