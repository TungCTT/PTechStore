import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import notificationReducer from "./slices/notificationSlice";
import adminDataReducer from "./slices/adminDataSlice";

const store = configureStore({
  reducer: {
    auth: authReducer,
    notification: notificationReducer,
    adminData: adminDataReducer,
  },
});

export default store;
