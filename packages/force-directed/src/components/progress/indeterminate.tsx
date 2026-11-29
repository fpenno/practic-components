import { Progress } from '@practic/bui'

export function ProgressIndeterminate() {
  return (
    // null triggers indeterminate mode
    <Progress.Root
      value={null}
      aria-label='Loading'
      className='w-64'
    >
      <Progress.Track className='h-2 overflow-hidden rounded-full bg-white/20'>
        <Progress.Indicator className='h-full w-full animate-pulse rounded-full bg-white' />
      </Progress.Track>
    </Progress.Root>
  )
}
