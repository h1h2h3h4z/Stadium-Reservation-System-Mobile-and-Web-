import { configureStore } from '@reduxjs/toolkit'
import authReducer from '../features/auth/authSlice'
import { authApi } from '../features/auth/authApi'
import { stadiumApi } from '../features/stadium/stadiumApi'
import { reserveApi } from '@/features/reservation-booking/reservationApi'
import notificationsReducer from '../services/notifications/notificationSlice'
export const store = configureStore({
  reducer: {
    auth: authReducer,
    notifications : notificationsReducer,
    [authApi.reducerPath]: authApi.reducer,
    [stadiumApi.reducerPath]: stadiumApi.reducer,
    [reserveApi.reducerPath] : reserveApi.reducer
  },

  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      authApi.middleware,
      stadiumApi.middleware,
      reserveApi.middleware
    ),
})