/**
 * Client-side GitHub Releases reader. Binaries are never hosted here: every download
 * link points at GitHub's own `browser_download_url`.
 *
 * Order of preference: fresh cache, live API, stale cache, build-time snapshot.
 * The list endpoint is used instead of `/releases/latest`, because `/latest` hides
 * pre-releases and answers 404 for a project whose only release is one.
 */
import { useEffect, useSyncExternalStore } from 'react'
import { repos, type ProductId } from '@/config/site'
import snapshotJson from '@/data/release-snapshot.json'

export interface Asset {
  name: string
  size: number
  digest: string | null
  browser_download_url: string
}

export interface Release {
  tag_name: string
  name: string | null
  prerelease: boolean
  published_at: string
  html_url: string
  body: string
  assets: Asset[]
}

export type Source = 'live' | 'cache' | 'snapshot'

export interface ReleaseState {
  release: Release
  source: Source
  loading: boolean
  /** Set when GitHub could not be reached and an older copy is shown. */
  problem: 'rate-limit' | 'offline' | null
}

const snapshot = snapshotJson as Record<ProductId, Release>
const TTL = 10 * 60 * 1000
const key = (id: ProductId) => `krnell.release.v1.${id}`

type Cached = { at: number; release: Release }

function readCache(id: ProductId): Cached | null {
  try {
    const raw = localStorage.getItem(key(id))
    if (!raw) return null
    const value = JSON.parse(raw) as Cached
    return isRelease(value.release) && typeof value.at === 'number' ? value : null
  } catch {
    return null
  }
}

function writeCache(id: ProductId, release: Release) {
  try {
    localStorage.setItem(key(id), JSON.stringify({ at: Date.now(), release } satisfies Cached))
  } catch {
    // Storage can be blocked. The page works without it.
  }
}

/** Only links that stay on this project's own GitHub releases are trusted. */
function isRelease(r: unknown): r is Release {
  const x = r as Release | null
  return !!x && typeof x.tag_name === 'string' && Array.isArray(x.assets)
}

function sanitise(id: ProductId, r: Release): Release {
  const prefix = `${repos[id].url}/releases/download/`.toLowerCase()
  return {
    tag_name: r.tag_name,
    name: r.name,
    prerelease: !!r.prerelease,
    published_at: r.published_at,
    html_url: r.html_url,
    body: r.body ?? '',
    assets: r.assets
      .filter((a) => a.browser_download_url.toLowerCase().startsWith(prefix))
      .map((a) => ({
        name: a.name,
        size: a.size,
        digest: a.digest ?? null,
        browser_download_url: a.browser_download_url,
      })),
  }
}

function initial(id: ProductId): ReleaseState {
  const cached = readCache(id)
  return cached
    ? { release: sanitise(id, cached.release), source: 'cache', loading: false, problem: null }
    : { release: snapshot[id], source: 'snapshot', loading: false, problem: null }
}

const store = new Map<ProductId, ReleaseState>()
const listeners = new Set<() => void>()
const inFlight = new Set<ProductId>()
const attempted = new Map<ProductId, number>()

function get(id: ProductId) {
  let state = store.get(id)
  if (!state) {
    state = initial(id)
    store.set(id, state)
  }
  return state
}

function set(id: ProductId, patch: Partial<ReleaseState>) {
  store.set(id, { ...get(id), ...patch })
  listeners.forEach((l) => l())
}

export async function refreshRelease(id: ProductId) {
  const cached = readCache(id)
  if (cached && Date.now() - cached.at < TTL) return
  if (inFlight.has(id) || Date.now() - (attempted.get(id) ?? 0) < 60_000) return
  inFlight.add(id)
  attempted.set(id, Date.now())
  set(id, { loading: true })
  try {
    const res = await fetch(repos[id].api, {
      headers: { accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      set(id, { loading: false, problem: res.status === 403 || res.status === 429 ? 'rate-limit' : 'offline' })
      return
    }
    const list = ((await res.json()) as (Release & { draft?: boolean })[]).filter((r) => !r.draft)
    const found = list.find((r) => !r.prerelease) ?? list[0]
    if (!isRelease(found)) {
      set(id, { loading: false, problem: 'offline' })
      return
    }
    const release = sanitise(id, found)
    writeCache(id, release)
    set(id, { release, source: 'live', loading: false, problem: null })
  } catch {
    set(id, { loading: false, problem: 'offline' })
  } finally {
    inFlight.delete(id)
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useRelease(id: ProductId): ReleaseState {
  const state = useSyncExternalStore(subscribe, () => get(id))
  useEffect(() => {
    void refreshRelease(id)
  }, [id])
  return state
}

export const installerOf = (r: Release) => r.assets.find((a) => /setup.*\.exe$/i.test(a.name))
export const portableOf = (r: Release) => r.assets.find((a) => /portable.*\.zip$/i.test(a.name))
export const checksumsOf = (r: Release) => r.assets.find((a) => /sha256sums/i.test(a.name))

export const formatSize = (bytes: number) => `${(bytes / 1_048_576).toFixed(1)} MB`

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export const formatShortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const versionOf =(r: Release) => r.tag_name.replace(/^v/i, '')
