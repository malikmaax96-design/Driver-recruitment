import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col justify-center px-4 py-16">
      <h1 className="text-3xl font-extrabold tracking-tight">Page not found</h1>
      <p className="mt-3 text-lg text-ink-muted">This page does not exist, or we are not recruiting there yet.</p>
      <Link href="/drive" className="mt-6 font-bold text-brand-700 underline underline-offset-2">
        See all driver jobs
      </Link>
    </main>
  );
}
