// Product copy is taken from each repository's README, NOTICE and progress notes.
// Do not add a claim here that the product's own documentation does not make.
import { repos, type ProductId } from '@/config/site'
import type { LogoName } from '@/components/brand/paths'

export interface Product {
  id: ProductId
  name: string
  mark: LogoName
  wordmark: LogoName
  glow: string
  /** Shown as a label on cards, so the catalogue can grow past a handful of tools. */
  category: string
  /** One line: what it is. */
  tagline: string
  summary: string
  features: { title: string; body: string }[]
  promises: string[]
  requirements: { label: string; value: string }[]
  limits: string[]
  credit: string
}

export const products: Product[] = [
  {
    id: 'relay',
    name: 'RELAY',
    mark: 'relayMark',
    wordmark: 'relayWordmark',
    glow: '#dfe4ea',
    category: 'iPhone and iPad',
    tagline: 'Your iPhone and iPad, at home on Windows.',
    summary:
      'RELAY connects an iPhone or iPad to a Windows PC. Today it copies photos, videos, songs and app documents over a cable, and adds your own songs and videos to Music and TV through iTunes. It is in pre-release and still growing.',
    features: [
      { title: 'Photos and videos', body: 'Browse with the device’s own thumbnails, filter, preview and copy originals. Live Photos stay in pairs.' },
      { title: 'Music', body: 'Save songs that have no copy protection, named by artist and title.' },
      { title: 'App documents', body: 'Browse apps that share files. Copy them out, or send new files in.' },
      { title: 'Add to Music and TV', body: 'Adds your files to the iTunes library and starts a device sync with one click.' },
      { title: 'Transfer queue', body: 'Pause, resume, cancel and retry. A copy resumes after a restart.' },
      { title: 'Checked copies', body: 'A copy counts as done only after its size, and the device’s SHA-1 where offered, match.' },
    ],
    promises: [
      'Browsing only reads. RELAY has no delete function.',
      'Nothing on your PC is overwritten.',
      'No jailbreak, and no passcode or trust bypass.',
    ],
    requirements: [
      { label: 'System', value: 'Windows 10 or 11, 64-bit' },
      { label: 'From Apple', value: 'Apple Devices or iTunes, left open while you use RELAY' },
      { label: 'Adding to Music and TV', value: 'iTunes, with Sync Music or Sync Movies turned on once' },
      { label: 'Cable', value: 'A USB cable that carries data' },
    ],
    limits: [
      'Cannot copy or add Apple Music downloads or other protected media.',
      'Cannot add anything to the Photos app or the camera roll.',
      'Cannot fetch items that exist only in iCloud.',
      'Version 0.1.0 was tested with one iPhone 15 Pro on one Windows 11 PC. First-time pairing has not been tried on hardware.',
    ],
    credit: `Based on RELAY by Taqi (KRNELL), ${repos.relay.url}`,
  },
  {
    id: 'atlas',
    name: 'ATLAS',
    mark: 'atlasMark',
    wordmark: 'atlasWordmark',
    glow: '#dfe4ea',
    category: 'Storage',
    tagline: 'See what fills your drives, then tidy it without guessing.',
    summary:
      'A storage map, previewed moves with undo, rule-based cleanup and photo libraries sorted into events. It runs on your PC and works offline.',
    features: [
      { title: 'Storage map', body: 'Rectangles sized by the space they take, plus rings, list and grid views.' },
      { title: 'Organise', body: 'Guided, manual or automatic. Preview every move before it runs.' },
      { title: 'Clean up', body: 'Clear rules, identical duplicates, large and old files, empty folders and broken shortcuts.' },
      { title: 'Libraries', body: 'A timeline, event collections and similar pictures.' },
      { title: 'Activity and undo', body: 'Every change is journalled before it happens and can be undone while the files are unchanged.' },
      { title: 'Optional local AI', body: 'Off by default, runs on your processor, and can never move or delete anything. Experimental.' },
    ],
    promises: [
      'Scanning only reads.',
      'Nothing moves without a preview, and nothing is overwritten.',
      'Windows, installed programs and app data are never reorganised.',
    ],
    requirements: [
      { label: 'System', value: 'Windows 10 or 11, 64-bit' },
      { label: 'Runtime', value: 'Microsoft Edge WebView2, included in Windows 11' },
      { label: 'Rights', value: 'No administrator rights needed' },
    ],
    limits: [
      'Tested on Windows 11 on a fast PC. Not tested on Windows 10, low memory or battery.',
      'Network and removable drives have not been tested.',
      'Permanent deletion of temporary files, if you switch it on, cannot be undone.',
      'The local AI is experimental and its explanations can be wrong.',
    ],
    credit: `Based on ATLAS by Taqi (KRNELL), ${repos.atlas.url}`,
  },
  {
    id: 'inlet',
    name: 'INLET',
    mark: 'inletMark',
    wordmark: 'inletWordmark',
    glow: '#dfe4ea',
    category: 'Video and audio',
    tagline: 'Download video and audio from a search or a link.',
    summary:
      'Search or paste a link, choose a quality, and keep the file with its title, creator and artwork. Built for YouTube first. No account, advertising or tracking.',
    features: [
      { title: 'Discover', body: 'Search YouTube or SoundCloud, or paste a link and see the real formats on offer.' },
      { title: 'Download', body: 'Best video or audio by default. Resolution, codec, container, subtitles and artwork when you want them.' },
      { title: 'Playlists and channels', body: 'Pick items and download them together.' },
      { title: 'Queue', body: 'Several at once, with pause, resume, retry and recovery after a crash.' },
      { title: 'Follow channels', body: 'New YouTube uploads in a feed. Automatic download only if you switch it on.' },
      { title: 'No setup chores', body: 'No Python or FFmpeg to install. INLET fetches verified tools on first use, about 300 MB.' },
    ],
    promises: [
      'Files are never overwritten.',
      'History and settings stay on your computer.',
      'Downloaded tools are verified before use.',
    ],
    requirements: [
      { label: 'System', value: 'Windows 10 or 11, 64-bit' },
      { label: 'First run', value: 'An internet connection to fetch yt-dlp and FFmpeg' },
      { label: 'Rights', value: 'No administrator rights needed' },
    ],
    limits: [
      'YouTube is the main focus. Private, members-only and restricted videos are refused.',
      'Instagram is best effort for public posts and often asks for sign-in.',
      'Other sites are handled by yt-dlp and mostly not verified.',
      'Netflix, Disney+, Prime Video, Spotify and other protected services are not supported.',
      'Download only what you have the right to download.',
    ],
    credit: `Based on INLET by Taqi (KRNELL), ${repos.inlet.url}`,
  },
]

export const productById = (id: string) => products.find((p) => p.id === id)

export const toolPath = (id: ProductId) => `/tools/${id}`

/** "RELAY, ATLAS and INLET", however many tools there are. */
export const toolNames = new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(products.map((p) => p.name))
