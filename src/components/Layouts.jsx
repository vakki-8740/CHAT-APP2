import { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { LogOut, RefreshCw } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { LoadingScreen } from "./LoadingScreen";
import { BottomNav } from "./BottomNav";
import { ErrorState } from "./ErrorState";
import { NotificationSounds } from "./NotificationSounds";
import { getAppFont } from "../config/fonts";
import { getSavedFont } from "../utils/fontPreference";

export function ProtectedLayout() {
    const { firebaseUser, loading, profileError, refreshProfile, logout } = useAuth();
    const appFont = getAppFont(getSavedFont(firebaseUser?.uid));

    useEffect(() => {
        document.documentElement.style.setProperty("--app-font-family", appFont.family);
        return () => document.documentElement.style.removeProperty("--app-font-family");
    }, [appFont]);

    if (loading) {
        return (
            <div className="app-shell">
                <div className="chat-card justify-center">
                    <LoadingScreen label="Signing you in…" />
                </div>
            </div>
        );
    }
    if (!firebaseUser) return <Navigate to="/login" replace />;

    if (profileError) {
        return (
            <div className="app-shell">
                <div className="chat-card justify-center px-4">
                    <div className="mx-auto w-full max-w-md">
                        <ErrorState
                            title="Profile unavailable"
                            message={profileError}
                            onRetry={refreshProfile}
                            retryLabel="Reload profile"
                        />
                        <div className="mt-2 flex justify-center">
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={logout}
                            >
                                <LogOut className="size-4" /> Sign out
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <>
            <NotificationSounds uid={firebaseUser.uid} />
            <Outlet />
        </>
    );
}

export function TabLayout() {
    return (
        <div className="app-shell-wrap">
            <div className="app-frame">
                <div className="tab-scroll">
                    <Outlet />
                </div>
                <BottomNav />
            </div>
        </div>
    );
}

export function RetryHint({ onRetry }) {
    return (
        <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
            <RefreshCw className="size-3.5" /> Retry
        </button>
    );
}
