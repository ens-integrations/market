import { LoggerInstance } from '@oceanprotocol/lib'
import { InfuraProvider } from 'ethers-v6'

// ENSv2 names are only resolved correctly through the ENS Universal Resolver,
// which ethers supports since v6.17. The rest of the app stays on ethers v5.
const provider = new InfuraProvider(
  'mainnet',
  process.env.NEXT_PUBLIC_INFURA_PROJECT_ID || undefined
)

const linkKeys = [
  'url',
  'com.twitter',
  'com.github',
  'org.telegram',
  'com.discord',
  'com.reddit'
]

export async function getEnsName(accountId: string): Promise<string> {
  if (!accountId || accountId === '') return

  try {
    return await provider.lookupAddress(accountId)
  } catch (error) {
    LoggerInstance.error(`[ens] No name for ${accountId}:`, error.message)
  }
}

export async function getEnsAddress(accountId: string): Promise<string> {
  if (!accountId || accountId === '' || !accountId.includes('.')) return

  try {
    return await provider.resolveName(accountId)
  } catch (error) {
    LoggerInstance.error(`[ens] No address for ${accountId}:`, error.message)
  }
}

export async function getEnsProfile(accountId: string): Promise<Profile> {
  const name = await getEnsName(accountId)
  if (!name) return

  try {
    const resolver = await provider.getResolver(name)
    const [avatar, ...values] = await Promise.all(
      ['avatar', ...linkKeys].map((key) => resolver.getText(key))
    )
    const links = linkKeys
      .map((key, index) => ({ key, value: values[index] }))
      .filter(({ value }) => value)

    return {
      name,
      ...(avatar && {
        avatar: `https://metadata.ens.domains/mainnet/avatar/${name}`
      }),
      ...(links.length > 0 && { links })
    }
  } catch (error) {
    LoggerInstance.error(`[ens] No profile for ${name}:`, error.message)
    return { name }
  }
}
