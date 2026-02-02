import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { fetchAuthSession } from 'aws-amplify/auth';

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
  currency: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
    prepareHeaders: async (headers) => {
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
    getUsers: builder.query<any[], void>({
      query: () => '/users',
    }),
    getAuthMe: builder.query<{ sub: string; email?: string; userId: string }, void>({
      query: () => '/auth/me',
    }),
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
      invalidatesTags: ['Portfolios'],
    }),
    addAsset: builder.mutation<
      Asset,
      {
        portfolioId: string;
        type: AssetType;
        symbol: string;
        amount: number;
        currency?: string;
        description?: string;
      }
    >({
      query: ({ portfolioId, ...body }) => ({
        url: `/portfolios/${portfolioId}/assets`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_r, _e, { portfolioId }) => ['Portfolios', { type: 'Portfolio', id: portfolioId }],
    }),
    deleteAsset: builder.mutation<void, { portfolioId: string; assetId: string }>({
      query: ({ portfolioId, assetId }) => ({
        url: `/portfolios/${portfolioId}/assets/${assetId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { portfolioId }) => ['Portfolios', { type: 'Portfolio', id: portfolioId }],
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
  useDeleteAssetMutation,
} = apiSlice;