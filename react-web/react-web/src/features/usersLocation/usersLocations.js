import { createSlice } from "@reduxjs/toolkit";
const userLocations = createSlice({
    rename: "userlocations",
  initialState: {
    locations:[],

  },
  reducers : {
    addLocationUser :(state,action)=>{
        
    },
    setLocationUser :(action,state)=>{
      state.locations = action.payload
    }
  }
})