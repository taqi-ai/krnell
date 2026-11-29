import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { formatDate, type Release } from '@/lib/releases'

/**
 * Release notes straight from GitHub. Raw HTML in the Markdown is dropped, and
 * react-markdown discards unsafe link protocols.
 */
export default function Changelog({ release }: { release: Release }) {
  return (
    <div>
      <h3 className="wide text-xl">{release.name || release.tag_name}</h3>
      <p className="mt-1 mb-6 text-sm text-quiet">
        Published {formatDate(release.published_at)}.{' '}
        <a className="link text-foreground" href={release.html_url} target="_blank" rel="noreferrer">
          Read on GitHub
        </a>
      </p>
      <div className="notes">
        <Markdown
          remarkPlugins={[remarkGfm]}
          skipHtml
          components={{
            a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
            img: () => null,
            table: ({ node: _node, ...props }) => (
              <div className="table-scroll">
                <table {...props} />
              </div>
            ),
          }}
        >
          {release.body.trim() || 'This release has no notes.'}
        </Markdown>
      </div>
    </div>
  )
}
