// Runs before the app loads so Arabic users get the right-to-left layout without a flash.
// Kept as an external file (not inline) so the server's Content-Security-Policy allows it.
try {
  if (localStorage.getItem('troupeau.lang') === 'ar') {
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
  }
} catch (e) {}
