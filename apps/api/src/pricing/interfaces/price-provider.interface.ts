export interface SymbolInfo {
  symbol: string;
  name: string;
}

export interface QuoteResult {
  symbol: string;
  price: number;
  currency: string;
}

/**
 * Abstract contract for asset price providers.
 * Each asset type (STOCK, CRYPTO, CASH, METAL) has its own provider implementation.
 */
export interface PriceProvider {
  /** Search or list available symbols. */
  getSymbols(search?: string): Promise<SymbolInfo[]>;

  /** Get the current price for a single symbol. */
  getQuote(symbol: string): Promise<QuoteResult | null>;

  /** Get prices for multiple symbols at once. */
  getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>>;
}
