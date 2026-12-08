import { useQuery } from '@tanstack/react-query';
import { forum } from '../data';

export const SESSION_KEY = ['session'] as const;

export function useSession() {
  return useQuery({ queryKey: SESSION_KEY, queryFn: () => forum.getSession(), staleTime: Infinity });
}
