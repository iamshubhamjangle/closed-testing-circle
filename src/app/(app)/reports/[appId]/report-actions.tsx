"use client";

import { ArrowLeft, FileDown, Sheet } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";

/** Screen-only toolbar: back, CSV of the check-in matrix, and Save as PDF via the print dialog. */
export function ReportActions({ fileName, csv }: { fileName: string; csv: string }) {
  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${fileName}-check-ins.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };
  const print = () => {
    // The browser names the PDF after the document title.
    const title = document.title;
    document.title = `${fileName}-testing-report`;
    window.print();
    document.title = title;
  };

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2 print:hidden">
      <Link href="/my-apps" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        <ArrowLeft data-icon="inline-start" /> My Apps
      </Link>
      <div className="ml-auto flex flex-wrap gap-2">
        <Button variant="outline" onClick={downloadCsv}>
          <Sheet data-icon="inline-start" /> Download CSV
        </Button>
        <Button onClick={print}>
          <FileDown data-icon="inline-start" /> Download PDF
        </Button>
      </div>
    </div>
  );
}
