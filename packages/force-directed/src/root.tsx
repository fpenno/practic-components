import { Demo } from '@/components/demo'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

const elem = document.getElementById('root')!
const root = (
  <StrictMode>
    <Demo />
  </StrictMode>
)

createRoot(elem).render(root)
