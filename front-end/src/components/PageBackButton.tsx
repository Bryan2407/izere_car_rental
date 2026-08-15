import { useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/language-context";

export function PageBackButton({ className }: { className?: string }) {
  const router = useRouter();
  const { lang } = useLanguage();

  return (
    <Button
      variant="soft"
      className={className ?? "mb-6"}
      onClick={() => router.history.back()}
      type="button"
    >
      <ArrowLeft className="size-4" />
      {lang === "rw" ? "Subira inyuma" : "Back"}
    </Button>
  );
}
