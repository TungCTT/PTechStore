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

export const loginWithPassword = createAsyncThunk(
  "auth/loginWithPassword",
  async ({ email, password }, { dispatch, rejectWithValue }) => {
    try {
      const { token } = await authService.login(email.trim(), password);
      setToken(token);
      await dispatch(fetchCurrentUser()).unwrap();
      return token;
    } catch (error) {
      removeToken();
      return rejectWithValue(error);
    }
  }
);

export const loginWithGoogle = createAsyncThunk(
  "auth/loginWithGoogle",
  async (authCode, { dispatch, rejectWithValue }) => {
    try {
      const { token } = await authService.loginWithGoogle(authCode);
      setToken(token);
      await dispatch(fetchCurrentUser()).unwrap();
      return token;
    } catch (error) {
      removeToken();
      return rejectWithValue(error);
    }
  }
);

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async ({ fullName, email, phone, password }, { dispatch, rejectWithValue }) => {
    try {
      await userService.register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });
    } catch (error) {
      return rejectWithValue(error);
    }

    try {
      await dispatch(loginWithPassword({ email, password })).unwrap();
      return { autoLogin: true };
    } catch (error) {
      // The account exists at this point, so the user can still sign in manually.
      return { autoLogin: false };
    }
  }
);

export const createPassword = createAsyncThunk(
  "auth/createPassword",
  async (password, { dispatch, rejectWithValue }) => {
    try {
      const response = await userService.createPassword(password);
      await dispatch(fetchCurrentUser()).unwrap();
      return response.message;
    } catch (error) {
      return rejectWithValue(error);
    }
  }
);

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (payload, { rejectWithValue }) => {
    try {
      return await userService.updateMyInfo(payload);
    } catch (error) {
      return rejectWithValue(error);
    }
  }
);

const initialState = {
  user: null,
  // true until the first fetchCurrentUser settles, so route guards don't redirect too early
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
      .addCase(fetchCurrentUser.rejected, (state) => {
        removeToken();
        state.user = null;
        state.initializing = false;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        if (action.payload) {
          state.user = action.payload;
        }
      })
      .addMatcher(
        isAnyOf(loginWithPassword.pending, loginWithGoogle.pending, registerUser.pending),
        (state) => {
          state.loading = true;
        }
      )
      .addMatcher(
        isAnyOf(
          loginWithPassword.fulfilled,
          loginWithPassword.rejected,
          loginWithGoogle.fulfilled,
          loginWithGoogle.rejected,
          registerUser.fulfilled,
          registerUser.rejected
        ),
        (state) => {
          state.loading = false;
        }
      );
  },
});

export const { logout } = authSlice.actions;

// Invalidates the token on the server (best effort) before clearing the local session.
export const logoutUser = () => async (dispatch) => {
  const token = getToken();

  try {
    if (token) await authService.logout(token);
  } catch (error) {
    // The local session is cleared regardless of what the server answers.
  }

  dispatch(logout());
};

export default authSlice.reducer;
