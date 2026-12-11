"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Pagination } from "@/components/ui/pagination";

type Props = { page: number; pageCount: number; label: string; previousLabel: string; nextLabel: string; currentLabel: string };

/** Keeps page state in the URL so results are shareable and back/forward works. */
export function ResultsPager(props: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return <Pagination {...props} onPageChange={(page) => {
    const next = new URLSearchParams(params);
    next.set("page", String(page));
    router.push(`${pathname}?${next}`);
  }} />;
}
