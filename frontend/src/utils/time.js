// The backend stores naive UTC datetimes and sends them without a "Z"; the browser
// would read them as local (IST) time and show them 5.5 hours off. Parse them as UTC.
export const utc = (s) => (s ? new Date(/[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : `${s}Z`) : null);
