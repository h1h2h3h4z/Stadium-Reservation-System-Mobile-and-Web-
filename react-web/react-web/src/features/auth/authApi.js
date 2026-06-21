import { createApi ,fetchBaseQuery} from '@reduxjs/toolkit/query/react'
import localStorageServices from '../../services/localStorageServices'
import { setCredentials ,showEndRefreshTokenFn} from './authSlice';
const rawBaseQuery = fetchBaseQuery({
    baseUrl : localStorageServices.getApiHost(),
    credentials : "include",
    prepareHeaders: (headers) => {
        const token = localStorageServices.getToken();
    
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }
    
        return headers;
      },
});
const baseQueryWithReauth = async (args, api, extraOptions) => {
    let result = await rawBaseQuery(args, api, extraOptions);
    
    if(result.error && result.error.status == 401){
        const refreshResult = await rawBaseQuery({
             url: "auth/getrefreshaccesstoken",
        method: "GET"
        },api,extraOptions);
        if(refreshResult.data){
            const newAccessToken = refreshResult.data.token;
            api.dispatch(setCredentials(newAccessToken));
            result = await rawBaseQuery(args, api, extraOptions);
        }
        else{
            
            api.dispatch(showEndRefreshTokenFn())
            
        }

    }
    return result;

}  
export const authApi = createApi({
    reducerPath : 'authApi',
    baseQuery : baseQueryWithReauth,
    endpoints: (builder)=>({
        login : builder.mutation({
            query : (userdata)=>({
                url : 'auth/login',
                method :"POST",
                body : userdata
            })
        }),
        loginwithgoogle : builder.mutation({
            query : (token)=>({
                url : 'auth/google-login',
                method :"POST",
                body : {token}
            })
        }),
        loginwithgoogleandphone : builder.mutation({
            query : (data)=>({
                url : 'auth/google-login-withphone',
                method :"POST",
                body : data
            })
        }),
        logoutApi : builder.mutation({
            query :()=>({
                url :'auth/logout',
                method : "POST"
            }),
        }),
        getNotifications : builder.query({
            query : (userid)=>({
                url : `auth/getnotifications/${userid}`,
                method : 'GET'
            }),
            providesTags:['notification']
        }),
        markTypeAsRead : builder.mutation({
            query : ({user_id,type})=>({
                url : `auth/marktypeasread`,
                method : 'POST',
                body : {user_id,type}

            }),
      invalidatesTags: ["notification"],
        }),
            markNotificationAsRead : builder.mutation({
            query : (notificationId)=>({
                url : `auth/markasread/${notificationId}`,
                method : 'PUT'
                
            }),
      invalidatesTags: ["notification"],

        }),
        getDashboardAdminData : builder.query({
            query : (adminId)=>({
                url : `auth/dashboardadmindata/${adminId}`,
                method : 'GET'
                
            }),
                providesTags : ['notification','Book']
        }),
        getAllUsers : builder.query({
            query : ()=>({
                url : `auth/getallusersadmin`,
                method : 'GET'
                
            }),
               
        }),
         getAllSettings : builder.query({
            query : ()=>({
                url : `auth/getsystemsettings`,
                method : 'GET'
                
            }),
            providesTags : ['settings']
        }),
        editSetting : builder.mutation({
            query : ({id,value})=>({
                url : `auth/updatesystemsettings`,
                method : 'PUT',
                body : {id,value}
                
            }),
            invalidatesTags : ['settings']
        }),
        
    })
})

export const {useLoginMutation,useLoginwithgoogleMutation,useLoginwithgoogleandphoneMutation,useLogoutApiMutation,useGetStadiumsQuery,useGetNotificationsQuery,useMarkTypeAsReadMutation,useMarkNotificationAsReadMutation,useGetDashboardAdminDataQuery,useGetAllUsersQuery,useGetAllSettingsQuery,useEditSettingMutation} = authApi;