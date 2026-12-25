import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="bg-gradient-to-br from-brand-500 to-brand-800 bg-clip-text text-8xl font-black tracking-tighter text-transparent">404</p>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight">This page has moved out</h1>
      <p className="mt-3 text-muted">Looks like this listing or page isn&apos;t available anymore.</p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-xl bg-brand px-6 py-3 font-semibold text-white shadow-brand transition-all hover:-translate-y-px hover:bg-brand-700"
      >
        Go home
      </Link>
    </div>
  );
}
