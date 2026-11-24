import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { fetchAuthSession } from 'aws-amplify/auth';
import { IS_LOCAL_AUTH, LOCAL_AUTH_TOKEN } from '@/lib/authMode';

export type AssetType = 'STOCK' | 'CRYPTO' | 'CASH' | 'METAL';

export interface Portfolio {
  id: string;
  name: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  assets: Asset[];
}

export interface Asset {
  id: string;
  portfolioId: string;
  type: AssetType;
  symbol: string;
  amount: string;
  purchaseDate: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SymbolInfo {
  symbol: string;
  name: string;
}

export interface QuoteResult {
  symbol: string;
  price: number;
  currency: string;
}

export interface PortfolioValueItem {
  id: string;
  type: AssetType;
  symbol: string;
  amount: number;
  price: number;
  value: number;
  currency: string;
}

export interface PortfolioValue {
  portfolioId: string;
  totalValue: number;
  currency: string;
  items: PortfolioValueItem[];
}

export interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
}

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
    prepareHeaders: async (headers) => {
      if (IS_LOCAL_AUTH) {
        headers.set('Authorization', `Bearer ${LOCAL_AUTH_TOKEN}`);
        return headers;
      }
      try {
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();
        if (token) headers.set('Authorization', `Bearer ${token}`);
      } catch {}
      return headers;
    },
  }),
  tagTypes: ['Portfolios', 'Portfolio'],
  endpoints: (builder) => ({
    getUsers: builder.query<{ id: string; email: string; createdAt: string; updatedAt: string }[], void>({
      query: () => '/users',
    }),
    getAuthMe: builder.query<{ sub: string; email?: string; userId: string }, void>({
      query: () => '/auth/me',
    }),

    // --- Portfolios ---
    getPortfolios: builder.query<Portfolio[], void>({
      query: () => '/portfolios',
      providesTags: ['Portfolios'],
    }),
    getPortfolio: builder.query<Portfolio, string>({
      query: (id) => `/portfolios/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Portfolio', id }],
    }),
    createPortfolio: builder.mutation<Portfolio, { name: string }>({
      query: (body) => ({
        url: '/portfolios',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data: newPortfolio } = await queryFulfilled;
          dispatch(
            apiSlice.util.updateQueryData('getPortfolios', undefined, (draft) => {
              draft.push(newPortfolio);
            }),
          );
        } catch {}
      },
      invalidatesTags: ['Portfolios'],
    }),
    updatePortfolio: builder.mutation<Portfolio, { id: string; name: string }>({
      query: ({ id, ...body }) => ({
        url: `/portfolios/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Portfolios', 'Portfolio'],
    }),
    deletePortfolio: builder.mutation<void, string>({
      query: (id) => ({
        url: `/portfolios/${id}`,
        method: 'DELETE',
      }),
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          apiSlice.util.updateQueryData('getPortfolios', undefined, (draft) => {
            const idx = draft.findIndex((p) => p.id === id);
            if (idx !== -1) draft.splice(idx, 1);
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: ['Portfolios'],
    }),

    // --- Assets ---
    addAsset: builder.mutation<
      Asset,
      {
        portfolioId: string;
        type: AssetType;
        symbol: string;
        amount: number;
        purchaseDate?: string;
        description?: string;
      }
    >({
      query: ({ portfolioId, ...body }) => ({
        url: `/portfolios/${portfolioId}/assets`,
        method: 'POST',
        body,
      }),
      async onQueryStarted({ portfolioId }, { dispatch, queryFulfilled }) {
        try {
          const { data: newAsset } = await queryFulfilled;
          dispatch(
            apiSlice.util.updateQueryData('getPortfolios', undefined, (draft) => {
              const portfolio = draft.find((p) => p.id === portfolioId);
              if (portfolio) portfolio.assets.push(newAsset);
            }),
          );
        } catch {}
      },
      invalidatesTags: (_r, _e, { portfolioId }) => [
        'Portfolios',
        { type: 'Portfolio', id: portfolioId },
      ],
    }),
    updateAsset: builder.mutation<
      Asset,
      {
        portfolioId: string;
        assetId: string;
        type?: AssetType;
        symbol?: string;
        amount?: number;
        purchaseDate?: string;
        description?: string;
      }
    >({
      query: ({ portfolioId, assetId, ...body }) => ({
        url: `/portfolios/${portfolioId}/assets/${assetId}`,
        method: 'PATCH',
        body,
      }),
      async onQueryStarted({ portfolioId, assetId, ...body }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          apiSlice.util.updateQueryData('getPortfolios', undefined, (draft) => {
            const portfolio = draft.find((p) => p.id === portfolioId);
            if (portfolio) {
              const asset = portfolio.assets.find((a) => a.id === assetId);
              if (asset) Object.assign(asset, body, { amount: String(body.amount) });
            }
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: (_r, _e, { portfolioId }) => [
        'Portfolios',
        { type: 'Portfolio', id: portfolioId },
      ],
    }),
    deleteAsset: builder.mutation<void, { portfolioId: string; assetId: string }>({
      query: ({ portfolioId, assetId }) => ({
        url: `/portfolios/${portfolioId}/assets/${assetId}`,
        method: 'DELETE',
      }),
      async onQueryStarted({ portfolioId, assetId }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          apiSlice.util.updateQueryData('getPortfolios', undefined, (draft) => {
            const portfolio = draft.find((p) => p.id === portfolioId);
            if (portfolio) {
              const idx = portfolio.assets.findIndex((a) => a.id === assetId);
              if (idx !== -1) portfolio.assets.splice(idx, 1);
            }
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: (_r, _e, { portfolioId }) => [
        'Portfolios',
        { type: 'Portfolio', id: portfolioId },
      ],
    }),

    // --- Auth ---
    deleteAccount: builder.mutation<{ deleted: boolean }, void>({
      query: () => ({
        url: '/auth/account',
        method: 'DELETE',
      }),
    }),

    // --- Pricing ---
    searchSymbols: builder.query<SymbolInfo[], { type: AssetType; search: string }>({
      query: ({ type, search }) =>
        `/pricing/symbols?type=${type}&search=${encodeURIComponent(search)}`,
    }),
    getBatchQuotes: builder.mutation<
      Record<string, QuoteResult>,
      { assets: { type: AssetType; symbol: string }[] }
    >({
      query: (body) => ({
        url: '/pricing/quotes',
        method: 'POST',
        body,
      }),
    }),
    getPortfolioValue: builder.query<PortfolioValue, string>({
      query: (portfolioId) => `/pricing/portfolio-value/${portfolioId}`,
    }),
    getExchangeRate: builder.query<ExchangeRate, { from: string; to: string }>({
      query: ({ from, to }) => `/pricing/exchange-rate?from=${from}&to=${to}`,
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetAuthMeQuery,
  useGetPortfoliosQuery,
  useGetPortfolioQuery,
  useCreatePortfolioMutation,
  useUpdatePortfolioMutation,
  useDeletePortfolioMutation,
  useAddAssetMutation,
  useUpdateAssetMutation,
  useDeleteAssetMutation,
  useDeleteAccountMutation,
  useSearchSymbolsQuery,
  useGetBatchQuotesMutation,
  useGetPortfolioValueQuery,
  useGetExchangeRateQuery,
} = apiSlice;
