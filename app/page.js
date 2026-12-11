import Home from './home';
export const dynamic = 'force-dynamic';
export default function Page() {
  const now = Date.now();
  const md = process.env.BIRTHDAY_MONTH_DAY || '12-18';
  const year = new Date(now + 7 * 3600000).getUTCFullYear();
  const at = y => Date.parse(`${y}-${md}T00:00:00+07:00`);
  const target = now >= at(year) + 86400000 ? at(year + 1) : at(year);
  return <Home serverNow={now} target={target} />;
}
