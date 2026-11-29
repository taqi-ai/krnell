import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { repos } from '@/config/site'
import type { Product } from '@/data/products'
import { play } from '@/lib/sound'
import { CopyButton } from './CopyButton'

const formats = [
  { id: 'markdown', label: 'Markdown' },
  { id: 'html', label: 'HTML' },
  { id: 'text', label: 'Plain text' },
] as const

type Format = (typeof formats)[number]['id']

/** The credit line from NOTICE.md, with the wording unchanged in every format. */
function snippet(product: Product, format: Format) {
  const url = repos[product.id].url
  const lead = `Based on ${product.name} by Taqi (KRNELL), `
  if (format === 'markdown') return `> ${lead}<${url}>`
  if (format === 'html') return `<p>${lead}<a href="${url}">${url}</a></p>`
  return product.credit
}

export function CreditSnippet({ product }: { product: Product }) {
  const [format, setFormat] = useState<Format>('markdown')
  return (
    <Tabs
      value={format}
      onValueChange={(v) => {
        play('whoosh')
        setFormat(v as Format)
      }}
      className="gap-3"
    >
      <TabsList variant="line">
        {formats.map((f) => (
          <TabsTrigger key={f.id} value={f.id} className="px-3">
            {f.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {formats.map((f) => (
        <TabsContent key={f.id} value={f.id} className="flex flex-col items-start gap-3">
          <pre data-snippet={product.id} className="w-full bg-background p-4 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
            <code>{snippet(product, f.id)}</code>
          </pre>
          <CopyButton text={snippet(product, f.id)} label="Copy credit line" />
        </TabsContent>
      ))}
    </Tabs>
  )
}
