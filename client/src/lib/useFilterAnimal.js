import { useSearchParams } from 'react-router-dom';
import { useResource } from './useResource.js';

/** Reads an animal id from the query string (?animal= / ?mere=) and loads that animal for its description. */
export function useFilterAnimal(param) {
  const [params] = useSearchParams();
  const raw = params.get(param);
  const id = raw && /^\d+$/.test(raw) ? Number(raw) : null;
  const animal = useResource(id ? `/animals/${id}` : null);
  return { id, animal: animal.data, error: animal.error };
}
