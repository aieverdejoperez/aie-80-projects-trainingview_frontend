export const dynamic = 'force-dynamic';

export default function SentryExamplePage() {
  // @ts-ignore
  myUndefinedFunction();
  return <div>Sentry Test Remote</div>;
}
