import { Ban, CircleCheck, CircleDollarSign, CirclePause, CircleX, Clock, LoaderCircle, Undo2 } from 'lucide-react'
import type { PaymentStatus, PayoutStatus } from './types'

const icons = {
  PENDING: Clock, SUCCEEDED: CircleCheck, FAILED: CircleX, CANCELLED: Ban,
  INELIGIBLE: Ban, ELIGIBLE: CircleDollarSign, HELD: CirclePause,
  PROCESSING: LoaderCircle, PAID: CircleCheck, REVERSED: Undo2,
}

export function StatusIcon({ status }: { status: PaymentStatus | PayoutStatus }) {
  const Icon = icons[status]
  return <Icon size={16} aria-hidden="true" />
}
