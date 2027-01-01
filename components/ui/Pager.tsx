import Link from "next/link";
import { PAGE_SIZE } from "@/lib/people";

export function Pager({
  path,
  params,
  pageKey = "page",
  page,
  total,
}: {
  path: string;
  params: Record<string, string>;
  pageKey?: string;
  page: number;
  total: number;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages === 1) return null;
  const href = (p: number) => `${path}?${new URLSearchParams({ ...params, [pageKey]: String(p) })}`;
  const button = "rounded-xl border border-[#E5DFD3] bg-white px-4 py-2 font-semibold";

  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-2 text-xs text-[#1C2120]">
      {page > 1 ? <Link href={href(page - 1)} scroll={false} className={button}>Previous</Link> : <span />}
      <span>Page {page} of {pages} · {total} total</span>
      {page < pages ? <Link href={href(page + 1)} scroll={false} className={button}>Next</Link> : <span />}
    </nav>
  );
}
