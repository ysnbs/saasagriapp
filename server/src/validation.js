import { z } from 'zod';

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')
  .refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid date');
export const sex = z.enum(['M', 'F']);
export const category = z.enum(['brebis', 'veau']);
export const etat = z.enum(['nouveau', 'achete', 'vendu', 'enceinte', 'allaitante', 'mort']);
// États that only make sense for a female.
export const FEMALE_ONLY_ETATS = ['enceinte', 'allaitante'];
export const femaleOnlyMessage = 'enceinte and allaitante are only valid for a female (sex F)';

export const id = z.coerce.number().int().positive();

export function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}
