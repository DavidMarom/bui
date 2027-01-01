import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted">
        There is no component at this address.{" "}
        <Link
          href="/#components"
          className="text-accent-text underline underline-offset-4"
        >
          See all components
        </Link>
      </p>
    </div>
  );
}
