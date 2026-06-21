import { createSlice } from "@reduxjs/toolkit";

const notificationSlice = createSlice({
  name: "notifications",
  initialState: {
    notifications:[],
  unreadCount :0,

  },
  reducers: {
    addNotification: (state, action) => {
      state.notifications.unshift(action.payload);
      state.unreadCount +=1;
    },
    setNotifications : (state,action) =>{
        state.notifications = action.payload;
        state.unreadCount = action.payload.filter(n => !n.is_read).length
    },
    // markAllAsRead : (state,action)=>{
    //   state.notifications = 
    // }
  },
});

export const { addNotification,setNotifications } = notificationSlice.actions;
export default notificationSlice.reducer;