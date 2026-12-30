type Token = { symbol: string; decimals: number; logo?: string };

const USDC = "/assets/tokens/usdc.svg";
const USDT = "/assets/tokens/usdt.svg";
const ETH = "/assets/tokens/eth.svg";
const t = (symbol: string, decimals: number, logo?: string): Token => ({ symbol, decimals, logo });

/**
 * Tokens Seraph can name, by chain and lowercase address. A chain without a page
 * here is listed by its EVM id, since transfers from it still arrive on others. Decimals were read
 * from each contract: they differ by chain (USDC has 18 on BNB Chain, 6 elsewhere),
 * so never assume them from the symbol.
 */
const TOKENS: Record<string, Record<string, Token> | undefined> = {
  ethereum: {
    "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2": t("WETH", 18, ETH),
    "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48": t("USDC", 6, USDC),
    "0xdac17f958d2ee523a2206206994597c13d831ec7": t("USDT", 6, USDT),
    "0x2260fac5e5542a773aa44fbcfedf7c193bc2c599": t("WBTC", 8),
    "0x6b175474e89094c44da98b954eedeac495271d0f": t("DAI", 18),
  },
  arbitrum: {
    "0x82af49447d8a07e3bd95bd0d56f35241523fbab1": t("WETH", 18, ETH),
    "0xaf88d065e77c8cc2239327c5edb3a432268e5831": t("USDC", 6, USDC),
    "0xff970a61a04b1ca14834a43f5de4533ebddb5cc8": t("USDC.e", 6, USDC),
    "0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9": t("USDT0", 6, USDT),
    "0x2f2a2543b76a4166549f7aab2e75bef0aefc5b0f": t("WBTC", 8),
    "0x004b506865409877c9fa29bfb1eba929984b9bbc": t("USDG", 6),
  },
  optimism: {
    "0x4200000000000000000000000000000000000006": t("WETH", 18, ETH),
    "0x0b2c639c533813f4aa9d7837caf62653d097ff85": t("USDC", 6, USDC),
    "0x94b008aa00579c1307b0ef2c499ad98a8ce58e58": t("USDT", 6, USDT),
  },
  base: {
    "0x4200000000000000000000000000000000000006": t("WETH", 18, ETH),
    "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913": t("USDC", 6, USDC),
    "0xfde4c96c8593536e31f229ea8f37b2ada2699bb2": t("USDT", 6, USDT),
  },
  polygon: {
    "0x7ceb23fd6bc0add59e62ac25578270cff1b9f619": t("WETH", 18, ETH),
    "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359": t("USDC", 6, USDC),
    "0x2791bca1f2de4661ed88a30c99a7a9449aa84174": t("USDC.e", 6, USDC),
    "0xc2132d05d31c914a87c6611c10748aeb04b58e8f": t("USDT0", 6, USDT),
    "0x1bfd67037b42cf73acf2047067bd4f2c47d9bfd6": t("WBTC", 8),
  },
  bsc: {
    "0x2170ed0880ac9a755fd29b2688956bd959f933f8": t("ETH", 18, ETH),
    "0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d": t("USDC", 18, USDC),
    "0x55d398326f99059ff775485246999027b3197955": t("USDT", 18, USDT),
  },
  avalanche: {
    "0x49d5c2bdffac6ce2bfdb6640f4f80f226bc10bab": t("WETH.e", 18, ETH),
    "0xb97ef9ef8734c71904d8002f8b6bc66dd9c48a6e": t("USDC", 6, USDC),
    "0x9702230a8ea53601f5cd2dc00fdbc13d4df4a8c7": t("USDT", 6, USDT),
  },
  linea: {
    "0xe5d7c2a44ffddf6b295a15c148167daaaf5cf34f": t("WETH", 18, ETH),
    "0x176211869ca2b568f2a7d4ee941e073a821ee1ff": t("USDC", 6, USDC),
    "0xa219439258ca9da29e9cc4ce5596924745e12b93": t("USDT", 6, USDT),
  },
  zksync: {
    "0x5aea5775959fbc2557cc8789bc1bf90a239d9a91": t("WETH", 18, ETH),
    "0x3355df6d4c9c3035724fd0e3914de96a5a83aaf4": t("USDC.e", 6, USDC),
  },
  130: {
    "0x4200000000000000000000000000000000000006": t("WETH", 18, ETH),
    "0x078d782b760474a361dda0af3839290b0ef57ad6": t("USDC", 6, USDC),
  },
  143: {
    "0x754704bc059f8c67012fed69bc8a327a5aafb603": t("USDC", 6, USDC),
    "0xe7cd86e13ac4309349f30b3435a9d337750fc82d": t("USDT0", 6, USDT),
  },
  480: { "0x79a02482a880bce3f13e09da970dc34db4cd24d1": t("USDC", 6, USDC) },
  hyperevm: {
    "0xb88339cb7199b77e23db6e890353e22632ba630f": t("USDC", 6, USDC),
    "0xb8ce59fc3717ada4c02eadf9682a9e934f625ebb": t("USDT0", 6, USDT),
  },
  robinhood: {
    "0x3884564ba51b349e7661c7e28ad947dee327fedf": t("USDC", 6, USDC),
    "0x0bd7d308f8e1639fab988df18a8011f41eacad73": t("WETH", 18, ETH),
    "0x5fc5360d0400a0fd4f2af552add042d716f1d168": t("USDG", 6),
  },
  4326: { "0x4200000000000000000000000000000000000006": t("WETH", 18, ETH) },
  5042: { "0x3600000000000000000000000000000000000000": t("USDC", 6, USDC) },
  9745: { "0xb8ce59fc3717ada4c02eadf9682a9e934f625ebb": t("USDT0", 6, USDT) },
  57073: {
    "0x4200000000000000000000000000000000000006": t("WETH", 18, ETH),
    "0x2d270e6886d130d724215a266106e6832161eaed": t("USDC", 6, USDC),
    "0x0200c29006150606b650577bbe7b6248f58470c1": t("USDT0", 6, USDT),
  },
  728126428: { "0xa614f803b6fd780986a42c78ec9c7f77e6ded13c": t("USDT", 6, USDT) },
};

/** Circle's own USDC, which has 6 decimals on every chain CCTP moves it between. */
export const CIRCLE_USDC = t("USDC", 6, USDC);

export const tokenAt = (chain: string | undefined, address: string | null | undefined): Token | undefined =>
  chain && address ? TOKENS[chain]?.[address.toLowerCase()] : undefined;

/** Dollar tokens read like money: always 2 decimal places. */
const isDollar = (symbol: string) => /^(USD|DAI)/.test(symbol);

/**
 * "1,234.50 USDC" from a raw integer string, without passing through a float.
 * Cut, never rounded up: 2 decimal places for dollar tokens, up to 4 for others.
 */
export function units(raw: string, decimals: number, symbol: string): string {
  const digits = raw.padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals).replace(/\B(?=(\d{3})+$)/g, ",");
  const rest = decimals ? digits.slice(-decimals) : "";
  if (!/[1-9]/.test(digits)) return `0 ${symbol}`;
  const dollar = isDollar(symbol);
  const cut = rest.slice(0, dollar ? 2 : 4);
  if (whole === "0" && !/[1-9]/.test(cut)) return `<${dollar ? "0.01" : "0.0001"} ${symbol}`;
  const shown = dollar ? cut.padEnd(2, "0") : cut.replace(/0+$/, "");
  return `${shown ? `${whole}.${shown}` : whole} ${symbol}`;
}
