/** Turns an ApiError (or anything thrown) into a translated, user-facing message. */
export function errorMessage(error, t) {
  if (!error) return '';
  switch (error.status) {
    case 0:
      return t('errors.network');
    case 401:
      return t('errors.unauthorized');
    case 404:
      return t('errors.notFound');
    case 400:
    case 422:
      return t('errors.validation');
    default:
      return t('errors.generic');
  }
}
