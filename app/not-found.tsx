import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="shell">
      <h1>صفحه پیدا نشد</h1>
      <Link href="/">بازگشت به خانه</Link>
    </main>
  );
}
