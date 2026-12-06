'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Loader2 } from 'lucide-react'

export function SwitchPathDialog({
  open,
  onOpenChange,
  currentTitle,
  nextTitle,
  onConfirm,
  pending,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentTitle: string
  nextTitle: string
  onConfirm: () => void
  pending: boolean
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Switch career pathway?</AlertDialogTitle>
          <AlertDialogDescription>
            You are moving from <span className="font-semibold">{currentTitle}</span> to{' '}
            <span className="font-semibold">{nextTitle}</span>. Your plan covers every
            pathway, and your enrollments, completed lessons and certificates stay saved —
            only your current pathway changes.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep current pathway</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            onClick={(event) => {
              event.preventDefault()
              onConfirm()
            }}
          >
            {pending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Switching…
              </>
            ) : (
              'Switch pathway'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
