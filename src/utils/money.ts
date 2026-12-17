export interface TenantCurrencyConfig {
  code: 'PKR' | 'USD' | 'GBP' | 'EUR' | 'AED'
  minorUnitName: string
  minorFactor: number
  symbol: string
}

export const TENANT_CURRENCIES: Record<
  TenantCurrencyConfig['code'],
  TenantCurrencyConfig
> = {
  PKR: { code: 'PKR', minorUnitName: 'paisa', minorFactor: 100, symbol: 'Rs.' },
  USD: { code: 'USD', minorUnitName: 'cents', minorFactor: 100, symbol: '$' },
  GBP: { code: 'GBP', minorUnitName: 'pence', minorFactor: 100, symbol: '£' },
  EUR: { code: 'EUR', minorUnitName: 'cents', minorFactor: 100, symbol: '€' },
  AED: { code: 'AED', minorUnitName: 'fils', minorFactor: 100, symbol: 'AED ' },
}

export function formatMinorMoney(
  amountMinor: number,
  currencyCode: TenantCurrencyConfig['code'] = 'PKR',
): string {
  const cfg = TENANT_CURRENCIES[currencyCode] ?? TENANT_CURRENCIES.PKR
  const negative = amountMinor < 0
  const absMinor = Math.abs(Math.round(amountMinor))
  const major = Math.floor(absMinor / cfg.minorFactor)
  const remainder = absMinor % cfg.minorFactor
  const majorFormatted = major.toLocaleString('en-US')
  const suffix =
    remainder === 0 ? '' : `.${String(remainder).padStart(2, '0')}`
  return `${negative ? '-' : ''}${cfg.symbol} ${majorFormatted}${suffix}`
}

export function parseMajorToMinor(
  input: string,
  minorFactor = 100,
): number | null {
  const cleaned = input.trim().replace(/,/g, '')
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null
  }
  const [wholePart, fracPart = ''] = cleaned.split('.')
  const whole = Number.parseInt(wholePart, 10)
  const paddedFrac = fracPart.padEnd(2, '0').slice(0, 2)
  const frac = Number.parseInt(paddedFrac, 10)
  return whole * minorFactor + frac
}
