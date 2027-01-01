import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button, type ButtonProps } from "@/components/ui/button";
import { copyText } from "@/lib/browser";

type Props = Omit<ButtonProps, "onClick" | "children"> & {
  text: () => string;
  label: string;
  /** Shows only the icon and keeps the label for screen readers. */
  iconOnly?: boolean;
};

export function CopyButton({ text, label, iconOnly = false, ...props }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    if (await copyText(text())) setCopied(true);
    else toast.error("Copying was blocked by your browser. Select the text and copy it instead.");
  };

  const Icon = copied ? Check : Copy;
  return (
    <Button
      type="button"
      variant="outline"
      onClick={copy}
      {...(iconOnly && { size: "icon" as const, "aria-label": copied ? "Copied" : label })}
      {...props}
    >
      <Icon aria-hidden="true" />
      {iconOnly ? null : copied ? "Copied" : label}
    </Button>
  );
}
