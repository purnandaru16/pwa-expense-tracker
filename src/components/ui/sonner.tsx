"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="top-center"
      offset={16}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-full !px-4 !py-2.5 !text-xs !font-medium !shadow-lg !border !border-zinc-800/20 dark:!border-zinc-200/20 !bg-zinc-950 !text-zinc-50 dark:!bg-zinc-100 dark:!text-zinc-950 !w-fit !mx-auto",
          description: "!text-xs !opacity-80",
        },
      }}
      {...props}
    />
  );
}
