// Refreshes the fallback used when the GitHub API cannot be reached or is rate limited.
// Run with: npm run releases
import { writeFile } from 'node:fs/promises'

const OWNER = 'taqi-ai'
const REPOS = { relay: 'RELAY', atlas: 'ATLAS', inlet: 'INLET' }

const out = {}
for (const [id, name] of Object.entries(REPOS)) {
  const res = await fetch(`https://api.github.com/repos/${OWNER}/${name}/releases?per_page=5`, {
    headers: {
      accept: 'application/vnd.github+json',
      'user-agent': 'release-snapshot',
      ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
    },
  })
  if (!res.ok) throw new Error(`${name}: GitHub answered ${res.status}`)
  const list = (await res.json()).filter((r) => !r.draft)
  const r = list.find((x) => !x.prerelease) ?? list[0]
  if (!r) throw new Error(`${name}: no published release`)
  out[id] = {
    tag_name: r.tag_name,
    name: r.name,
    prerelease: r.prerelease,
    published_at: r.published_at,
    html_url: r.html_url,
    body: r.body ?? '',
    assets: r.assets.map((a) => ({
      name: a.name,
      size: a.size,
      digest: a.digest ?? null,
      browser_download_url: a.browser_download_url,
    })),
  }
  console.log(`${name} ${r.tag_name}${r.prerelease ? ' (pre-release)' : ''}`)
}

await writeFile(new URL('../src/data/release-snapshot.json', import.meta.url), JSON.stringify(out, null, 2) + '\n')
