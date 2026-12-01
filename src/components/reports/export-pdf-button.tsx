import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ExportPdfButton({ href }: { href: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      render={<a href={href} target="_blank" rel="noopener noreferrer" />}
      nativeButton={false}
    >
      <FileText className="h-4 w-4" />
      Export PDF
    </Button>
  );
}
