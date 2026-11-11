import { createAsyncThunk, createSlice, isAnyOf } from "@reduxjs/toolkit";
import authService from "../../services/authService";
import userService from "../../services/userService";
import { getToken, removeToken, setToken } from "../../services/localStorageService";

export const fetchCurrentUser = createAsyncThunk(
  "auth/fetchCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      return await userService.getMyInfo();
    } catch (error) {
      return rejectWithValue(error);
    }
  }
);

export const initializeAuth = () => (dispatch) => {
  if (getToken()) {
    dispatch(fetchCurrentUser());
  }
};

export const loginWithPassword = createAsyncThunk(
  "auth/loginWithPassword",
  async ({ username, email, password }, { dispatch, rejectWithValue }) => {
    try {
      const loginIdentifier = (email || username || "").trim();
      const { token } = await authService.login(loginIdentifier, password);
      setToken(token);
      const user = await dispatch(fetchCurrentUser()).unwrap();
      return { token, user };
    } catch (error) {
      removeToken();
      return rejectWithValue(error);
    }
  }
);

const initialState = {
  user: null,
  initializing: Boolean(getToken()),
  loading: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout(state) {
      removeToken();
      state.user = null;
      state.initializing = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.initializing = false;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        if (!action.payload?.isOffline) {
          removeToken();
          state.user = null;
        }
        state.initializing = false;
      })
      .addMatcher(isAnyOf(loginWithPassword.pending), (state) => {
        state.loading = true;
      })
      .addMatcher(isAnyOf(loginWithPassword.fulfilled, loginWithPassword.rejected), (state) => {
        state.loading = false;
      });
  },
});

export const { logout } = authSlice.actions;

export const logoutUser = () => async (dispatch) => {
  const token = getToken();
  try {
    if (token) await authService.logout(token);
  } catch (error) {
    // ignore
  }
  dispatch(logout());
};

export default authSlice.reducer;
