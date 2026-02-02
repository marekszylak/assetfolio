import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { fetchAuthSession } from 'aws-amplify/auth';

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: 'http://localhost:4000',
    prepareHeaders: async (headers) => {
      try {
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();
        if (token) headers.set('Authorization', `Bearer ${token}`);
      } catch {}
      return headers;
    },
  }),
  endpoints: (builder) => ({
    getUsers: builder.query<any[], void>({
      query: () => '/users',
    }),
  }),
});

export const { useGetUsersQuery } = apiSlice;