/** A date as «21 ديسمبر 2026»: Gregorian calendar, Western digits. */
export const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(isoDate));
