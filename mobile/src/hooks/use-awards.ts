import { useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { awardDetailSchema, awardsSchema } from '@/lib/api/schemas';

// SessionProvider clears the query cache on sign-out. Only award IDs need to survive navigation.
const watches = ['watched-awards'] as const;
export function useWatches() {
  const client = useQueryClient();
  const { data } = useQuery<string[]>({
    queryKey: watches, initialData: [], enabled: false, gcTime: Infinity,
    queryFn: () => [],
  });
  return {
    ids: data,
    toggle: (id: string) => client.setQueryData<string[]>(watches, (ids = []) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]),
  };
}

export function useAwards(brief = false) {
  const { ids } = useWatches();
  return useQuery({
    queryKey: ['awards'], queryFn: () => api('/api/v1/awards', awardsSchema),
    refetchInterval: brief && ids.length ? 60_000 : false,
  });
}

export function useAward(id: string) {
  return useQuery({ queryKey: ['award', id], queryFn: () => api(`/api/v1/awards/${id}`, awardDetailSchema), staleTime: 0 });
}
