"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "@/lib/api/client";

const AuthContext = createContext(null);

function emptyWorkspaceState() {
  return { userId: "", workspaces: [], loading: false, error: "" };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState("loading");
  const [sessionError, setSessionError] = useState("");
  const [workspaceState, setWorkspaceState] = useState(emptyWorkspaceState);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(null);

  const requestSession = useCallback(async () => {
    try {
      return { profile: await api.auth.me(), error: null };
    } catch (error) {
      return { profile: null, error };
    }
  }, []);

  const applySessionResult = useCallback(({ profile, error }) => {
    if (profile) {
      setUser(profile);
      setSessionError("");
      setAuthStatus("authenticated");
    } else if (error.status === 401) {
      setUser(null);
      setWorkspaceState(emptyWorkspaceState());
      setActiveWorkspaceId(null);
      setAuthStatus("unauthenticated");
      setSessionError("");
    } else {
      setAuthStatus("error");
      setSessionError(error.message);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    applySessionResult(await requestSession());
  }, [applySessionResult, requestSession]);

  const retrySession = useCallback(() => {
    setAuthStatus("loading");
    setSessionError("");
    return refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    let active = true;
    requestSession().then((result) => {
      if (active) applySessionResult(result);
    });

    return () => {
      active = false;
    };
  }, [applySessionResult, requestSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setWorkspaceState(emptyWorkspaceState());
      setActiveWorkspaceId(null);
      setAuthStatus("unauthenticated");
      setSessionError("");
    };
    window.addEventListener("reproforge:unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener("reproforge:unauthorized", handleUnauthorized);
  }, []);

  useEffect(() => {
    if (authStatus !== "authenticated" || !user) return;
    const userId = user.id;
    let active = true;

    api.workspaces
      .list()
      .then((result) => {
        if (!active) return;
        setWorkspaceState({
          userId,
          workspaces: result,
          loading: false,
          error: "",
        });
        setActiveWorkspaceId((current) =>
          result.some((workspace) => workspace.id === current)
            ? current
            : result[0]?.id ?? null
        );
      })
      .catch((error) => {
        if (!active) return;
        setWorkspaceState({
          userId,
          workspaces: [],
          loading: false,
          error: error.message,
        });
      });

    return () => {
      active = false;
    };
  }, [authStatus, user]);

  const refreshWorkspaces = useCallback(async () => {
    if (!user) return;
    const userId = user.id;
    setWorkspaceState((current) => ({
      userId,
      workspaces: current.userId === userId ? current.workspaces : [],
      loading: true,
      error: "",
    }));
    try {
      const result = await api.workspaces.list();
      setWorkspaceState({
        userId,
        workspaces: result,
        loading: false,
        error: "",
      });
      setActiveWorkspaceId((current) =>
        result.some((workspace) => workspace.id === current)
          ? current
          : result[0]?.id ?? null
      );
    } catch (error) {
      setWorkspaceState({
        userId,
        workspaces: [],
        loading: false,
        error: error.message,
      });
    }
  }, [user]);

  const login = useCallback(async (email, password) => {
    const result = await api.auth.login(email, password);
    setUser(result.user);
    setSessionError("");
    setAuthStatus("authenticated");
    return result.user;
  }, []);

  const register = useCallback(
    (fullName, email, password) =>
      api.auth.register(fullName, email, password),
    []
  );

  const logout = useCallback(async () => {
    await api.auth.logout();
    setUser(null);
    setAuthStatus("unauthenticated");
    setWorkspaceState(emptyWorkspaceState());
    setActiveWorkspaceId(null);
  }, []);

  const createWorkspace = useCallback(
    async (name) => {
      if (!user) throw new Error("Sign in before creating a workspace.");
      const workspace = await api.workspaces.create(name);
      setWorkspaceState((current) => ({
        userId: user.id,
        workspaces: [
          ...(current.userId === user.id ? current.workspaces : []),
          workspace,
        ],
        loading: false,
        error: "",
      }));
      setActiveWorkspaceId(workspace.id);
      return workspace;
    },
    [user]
  );

  const updateWorkspace = useCallback(
    async (workspaceId, name) => {
      const updated = await api.workspaces.update(workspaceId, name);
      setWorkspaceState((current) => ({
        ...current,
        workspaces: current.workspaces.map((workspace) =>
          workspace.id === updated.id ? updated : workspace
        ),
      }));
      return updated;
    },
    []
  );

  const workspaceStateMatchesUser =
    Boolean(user) && workspaceState.userId === user.id;
  const workspaces =
    authStatus === "authenticated" && workspaceStateMatchesUser
      ? workspaceState.workspaces
      : [];
  const workspaceLoading =
    authStatus === "authenticated" &&
    (!workspaceStateMatchesUser || workspaceState.loading);
  const workspaceError = workspaceStateMatchesUser
    ? workspaceState.error
    : "";
  const activeWorkspace =
    workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        authStatus,
        sessionError,
        refreshSession,
        retrySession,
        login,
        register,
        logout,
        workspaces,
        activeWorkspace,
        selectWorkspace: setActiveWorkspaceId,
        workspaceLoading,
        workspaceError,
        refreshWorkspaces,
        createWorkspace,
        updateWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
