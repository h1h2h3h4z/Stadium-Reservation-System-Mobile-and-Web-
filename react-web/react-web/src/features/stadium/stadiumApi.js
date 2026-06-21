import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { setCredentials, showEndRefreshTokenFn } from "../auth/authSlice";
import localStorageServices from "@/services/localStorageServices";
const rawBaseQuery = fetchBaseQuery({
  baseUrl: localStorageServices.getApiHost(),
  credentials: "include",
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
export const stadiumApi = createApi({
  reducerPath: "stadiumApi",
  baseQuery: baseQueryWithReauth,
  endpoints: (builder) => ({
    getAdminStadium: builder.query({
      query: (adminId) => ({
        url: `stadium/getadminstadium/${adminId}`,
        method: "GET",
      }),
      providesTags: ["Stadium"],
    }),
    editAdminStadiumTime: builder.mutation({
      query: ({ dataTimes, stadiumID }) => ({
        url: `stadium/editstadiumtimes/${stadiumID}`,
        method: "POST",
        body: dataTimes,
      }),
      invalidatesTags: ["Stadium"],
    }),
    getFeaturs: builder.query({
      query: () => ({
        url: "stadium/getfeatures",
        method: "GET",
      }),
      providesTags: ["Stadium"],
    }),
    editFeatures: builder.mutation({
      query: ({ newFeatures, stadiumId }) => ({
        url: `stadium/editfeatures/${stadiumId}`,
        method: "POST",
        body: newFeatures,
      }),
      invalidatesTags: ["Stadium"],
    }),
    editStadium: builder.mutation({
      query: ({ stadiumData, stadiumId }) => ({
        url: `stadium/editstadium/${stadiumId}`,
        method: "POST",
        body: stadiumData,
      }),
      invalidatesTags: ["Stadium"],
    }),
    activeDeactiveStadium: builder.mutation({
      query: ({ isActive, stadiumId }) => ({
        url: `stadium/activedeactivestadium/${stadiumId}`,
        method: "POST",
        body: { isActive },
      }),
      invalidatesTags: ["Stadium"],
    }),
    getUsersLocation: builder.query({
      query: () => ({
        url: "stadium/getuserslivelocation",
        method: "GET",
      }),
    }),
    getUsersDetailsStadium: builder.query({
      query: (stadiumId) => ({
        url: `reserve/getsuersdetailsstadium/${stadiumId}`,
        method: "GET",
      }),
    }),
    getStadiumReports: builder.query({
      query: (adminId) => ({
        url: `stadium/getreports/${adminId}`,
        method: "GET",
      }),
    }),
    getSuperAdminStadiums: builder.query({
      query: () => ({
        url: `stadium/getsuperadminstadiums`,
        method: "GET",
      }),
    }),
    getAllReports: builder.query({
      query: () => ({
        url: `stadium/getallreports`,
        method: "GET",
      }),
    }),
    deleteDiscount: builder.mutation({
      query: (discountId) => ({
        url: `stadium/deletediscount/${discountId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Stadium"],
    }),
    addDiscount: builder.mutation({
      query: ({ data, stadiumId }) => ({
        url: `stadium/adddiscount/${stadiumId}`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Stadium"],
    }),
    addStadium: builder.mutation({
      query: (data) => ({
        url: "stadium/addstadium",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Stadium"],
    }),
  }),
});
export const {
  useGetAdminStadiumQuery,
  useEditAdminStadiumTimeMutation,
  useGetFeatursQuery,
  useEditFeaturesMutation,
  useEditStadiumMutation,
  useActiveDeactiveStadiumMutation,
  useGetUsersLocationQuery,
  useGetUsersDetailsStadiumQuery,
  useGetStadiumReportsQuery,
  useGetSuperAdminStadiumsQuery,
  useGetAllReportsQuery,
  useDeleteDiscountMutation,
  useAddDiscountMutation,
  useAddStadiumMutation
} = stadiumApi;
