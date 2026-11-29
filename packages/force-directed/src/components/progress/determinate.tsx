'use client'

import { Progress } from '@practic/bui'

export function ProgressDeterminate({ label, value = 0 }: { label: string; value: number }) {
  return (
    <Progress.Root
      className='grid max-w-full w-60 grid-cols-2 gap-y-2'
      value={value}
    >
      <Progress.Label className='text-sm font-normal text-neutral-950 dark:text-white'>{label}</Progress.Label>
      <Progress.Value className='text-right text-sm text-neutral-950 dark:text-white' />
      <Progress.Track className='col-span-2 h-1 overflow-hidden bg-neutral-200 dark:bg-neutral-800'>
        <Progress.Indicator className='bg-neutral-950 transition-[width] duration-500 dark:bg-white' />
      </Progress.Track>
    </Progress.Root>
  )
}
