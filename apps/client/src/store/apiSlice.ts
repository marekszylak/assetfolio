import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: 'http://localhost:4000' }),
  endpoints: (builder) => ({
    getUsers: builder.query<any[], void>({
      query: () => '/users',
    }),
  }),
});

export const { useGetUsersQuery } = apiSlice;