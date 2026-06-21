import localStorageServices from "@/services/localStorageServices";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { setCredentials, showEndRefreshTokenFn } from "../auth/authSlice";
const rawBaseQuery = fetchBaseQuery({
  baseUrl: localStorageServices.getApiHost(),
  prepareHeaders: (headers) => {
    const token = localStorageServices.getToken();
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }
    return headers;
  },
});
const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);
  if (result.error && result.error.status === 401) {
    const refreshResult = await rawBaseQuery(
      {
        url: "auth/getrefreshaccesstoken",
        method: "GET",
      },
      api,
      extraOptions,
    );
    if (refreshResult.data) {
      const newAccessToken = refreshResult.data.token;
      api.dispatch(setCredentials(newAccessToken));
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(showEndRefreshTokenFn());
    }
  }
  return result;
};
export const reserveApi = createApi({
  reducerPath: "reserveApi",
  baseQuery: baseQueryWithReauth,
  endpoints: (builder) => ({
    getAdminBookings: builder.query({
      query: (adminId) => ({
        url: `stadium/getadminbookings/${adminId}`,
        method: "GET",
      }),
      providesTags: ["Book"],
    }),
    approveBook: builder.mutation({
      query: (bookId) => ({
        url: `stadium/approvebook/${bookId}`,
        method: "POST",
      }),
      invalidatesTags: ["Book"],
    }),
    rejectBook: builder.mutation({
      query: ({ rejection_reason, bookId }) => ({
        url: `stadium/rejectbook/${bookId}`,
        method: "POST",
        body: { rejection_reason },
      }),
      invalidatesTags: ["Book"],
    }),

    getUsersBookings: builder.query({
      query: (stadiumId) => ({
        url: `reserve/getusersstadium/${stadiumId}`,
        method: "GET",
      }),
    }),
    editBookTime: builder.mutation({
      query: ({ bookId, newStartTime, newEndTime, bookDate ,userid}) => ({
        url: `reserve/editbook/${bookId}`,
        method: "POST",
        body: {
          newStartTime,
          newEndTime,
          bookDate,
          userid
        },
      }),
      invalidatesTags: ["Book"],
    }),
    editBookTimeWithPrice: builder.mutation({
      query: ({ bookId, newStartTime, newEndTime,userid}) => ({
        url: `reserve/editbookwithtime/${bookId}`,
        method: "POST",
        body: {
          newStartTime,
          newEndTime,
          userid
        },
      }),
      invalidatesTags: ["Book"],
    }),
    getPaymentsAdmin: builder.query({
      query: (adminId) => ({
        url: `stadium/getpaymentsadmin/${adminId}`,
        method: "GET",
      }),
      invalidatesTags: ["Book"],
    }),
      getReviewsAdmin: builder.query({
      query: (adminId) => ({
        url: `stadium/getadminreviews/${adminId}`,
        method: "GET",
      }),
    }),
     getAllReservations: builder.query({
      query: () => ({
        url: `reserve/getallreservations`,
        method: "GET",
      }),
    }),

     getAllBookings: builder.query({
      query: () => ({
        url: `stadium/getallbookings`,
        method: "GET",
      }),
    }),
  }),
});
export const {
  useGetAdminBookingsQuery,
  useApproveBookMutation,
  useRejectBookMutation,
  useGetUsersBookingsQuery,
  useEditBookTimeMutation,
  useEditBookTimeWithPriceMutation,
  useGetPaymentsAdminQuery,
  useGetReviewsAdminQuery,
  useGetAllReservationsQuery,
  useGetAllBookingsQuery,
  
} = reserveApi;
