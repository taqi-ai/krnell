/**
 * Every address the site links to or fetches from lives here.
 * All values were read from the product repositories and the maintainer's GitHub
 * account. Nothing is left as a placeholder.
 */

export const GITHUB_OWNER = 'taqi-ai'

export type ProductId = 'relay' | 'atlas' | 'inlet'

export const site = {
  name: 'KRNELL',
  maker: 'Taqi',
  githubProfile: `https://github.com/${GITHUB_OWNER}`,
  portfolio: 'https://taqi-ai.vercel.app',
  source: `https://github.com/${GITHUB_OWNER}/krnell`,
} as const

const repo = (name: string) => {
  const url = `https://github.com/${GITHUB_OWNER}/${name}`
  return {
    slug: `${GITHUB_OWNER}/${name}`,
    url,
    releases: `${url}/releases`,
    api: `https://api.github.com/repos/${GITHUB_OWNER}/${name}/releases?per_page=5`,
    license: `${url}/blob/HEAD/LICENSE`,
    notice: `${url}/blob/HEAD/NOTICE.md`,
    readme: `${url}#readme`,
  }
}

export const repos: Record<ProductId, ReturnType<typeof repo>> = {
  relay: repo('RELAY'),
  atlas: repo('ATLAS'),
  inlet: repo('INLET'),
}
