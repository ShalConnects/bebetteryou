import OpenInPanel from '@/components/dashboard/OpenInPanel'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/libs/cn'

/** Page-header button that opens `children` in the side panel; `opened` (from an old ?section= link) starts it open. */
export default function PanelButton({ id, label, opened, wide, children }) {
  return (
    <OpenInPanel
      title={label}
      summary={label}
      defaultOpen={opened === id}
      wide={wide}
      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-auto')}
    >
      {children}
    </OpenInPanel>
  )
}
