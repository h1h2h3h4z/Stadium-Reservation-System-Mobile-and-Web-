import { createSlice } from "@reduxjs/toolkit";
import localStorageServices from "../../services/localStorageServices";
import { jwtDecode } from "jwt-decode";
const initialState = {
  token:null,
  isAuthenticated : false,
  showEndRefreshToken : false,
  user :null
}
const authSlice = createSlice({
  name : 'authSlice',
  initialState,
  reducers : {
    setCredentials : (state,action)=>{
      
      state.token = action.payload;      
      const decode = jwtDecode(action.payload);

      localStorageServices.setToken(action.payload)
      state.user = decode;
      
      state.isAuthenticated=true;
    },
    showEndRefreshTokenFn : (state,action)=>{
      state.showEndRefreshToken = true;
       },
       hideEndRefreshTokenFn : (state,action)=>{
        state.showEndRefreshToken = false;
         },
    logout : (state)=>{
      state.token = null;
      state.isAuthenticated=false;
      state.user=null;
      localStorageServices.removeToken()
    }
  }
})
export const {setCredentials,logout,showEndRefreshTokenFn,hideEndRefreshTokenFn} = authSlice.actions;
export default authSlice.reducer;