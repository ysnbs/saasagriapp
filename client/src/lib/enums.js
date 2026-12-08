export const SEXES = ['F', 'M'];
export const CATEGORIES = ['brebis', 'veau'];
export const ETATS = ['nouveau', 'achete', 'enceinte', 'allaitante', 'vendu', 'mort'];
/** États that only make sense for females. */
export const FEMALE_ETATS = new Set(['enceinte', 'allaitante']);
export const MAX_DESCENDANTS = 20;
