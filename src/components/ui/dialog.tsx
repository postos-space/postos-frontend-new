"use client"

import * as React from "react"
import { Dialog as Base } from "@base-ui/react/dialog"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/cn"

/** A centred modal. Pass `bare` to fill it yourself (no header/padding). */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
  bare = false,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  footer?: React.ReactNode
  className?: string
  bare?: boolean
}) {
  return (
    <Base.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <Base.Portal>
        <Base.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Base.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[20px] border border-edge-strong bg-card text-fg shadow-[0_40px_120px_-20px_var(--app-shadow)] outline-none transition-[opacity,transform] duration-200 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0",
            className,
          )}
        >
          {bare ? (
            children
          ) : (
            <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
              <div className="flex items-start gap-3 px-5 pt-5">
                <div className="min-w-0 flex-1">
                  {title ? <Base.Title className="text-[16px] font-medium text-fg">{title}</Base.Title> : null}
                  {description ? (
                    <Base.Description className="mt-1 text-[13px] leading-relaxed text-muted">
                      {description}
                    </Base.Description>
                  ) : null}
                </div>
                <Base.Close
                  aria-label="Close"
                  className="-mt-1 -mr-1 flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-fg"
                >
                  <XIcon className="size-4" />
                </Base.Close>
              </div>
              {children ? <div className="scroll-slim min-h-0 overflow-y-auto px-5 pt-4 pb-5">{children}</div> : <div className="h-4" />}
              {footer ? (
                <div className="flex items-center justify-end gap-2 border-t border-edge bg-panel/60 px-5 py-3">
                  {footer}
                </div>
              ) : null}
            </div>
          )}
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  )
}

export const ModalTitle = Base.Title
export const ModalClose = Base.Close
