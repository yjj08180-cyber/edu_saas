"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

export function Modal({ open, onOpenChange, title, description, children, width = "max-w-2xl" }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  width?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-deep/30 backdrop-blur-[2px] data-[state=open]:animate-in" />
        <Dialog.Content className={`fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[calc(100%-28px)] ${width} -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-line bg-white p-6 shadow-2xl sm:p-7`}>
          <div className="mb-5 flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="text-lg font-bold tracking-tight text-deep">{title}</Dialog.Title>
              {description && <Dialog.Description className="mt-1 text-xs leading-5 text-steel">{description}</Dialog.Description>}
            </div>
            <Dialog.Close className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-steel hover:bg-soft" aria-label="닫기">
              <X size={18} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
