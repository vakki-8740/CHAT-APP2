import { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { LogOut, RefreshCw } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { LoadingScreen } from "./LoadingScreen";
import { BottomNav } from "./BottomNav";
import { ErrorState } from "./ErrorState";
import { StatusHistoryTracker } from "./StatusHistoryTracker";
import { PresenceTracker } from "./PresenceTracker";
import { NotificationSounds } from "./NotificationSounds";
import { getAppFont } from "../config/fonts";
import { getSavedFont } from "../utils/fontPreference";

export function ProtectedLayout() {
    const { firebaseUser, profile, loading, profileError, refreshProfile, logout } = useAuth();
    const appFont = getAppFont(getSavedFont(firebaseUser?.uid));

    useEffect(() => {
        document.documentElement.style.setProperty("--app-font-family", appFont.family);
        return () => document.documentElement.style.removeProperty("--app-font-family");
    }, [appFont]);

    if (loading) return <LoadingScreen label="Signing you in…" />;
    if (!firebaseUser) return <Navigate to="/login" replace />;

    if (profileError) {
        return (
            <div className="app-frame">
                <div className="mx-auto max-w-md">
                    <ErrorState
                        title="Profile unavailable"
                        message={profileError}
                        onRetry={refreshProfile}
                        retryLabel="Reload profile"
                    />
                    <div className="flex justify-center">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
                            <LogOut className="size-4" /> Sign out
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (profile?.accountState && profile.accountState !== "active") {
        return <div className="app-frame flex min-h-[100dvh] items-center justify-center px-5"><div className="panel w-full max-w-sm p-6 text-center"><h1 className="text-xl font-bold">Account unavailable</h1><p className="mt-3 text-sm text-muted">This account has been blocked or removed by the admin. Please contact the admin.</p><button type="button" className="btn btn-outline mt-5" onClick={logout}>Sign out</button></div></div>;
    }

    if (profile?.approvalStatus === "pending" || profile?.approvalStatus === "rejected") {
        const rejected = profile.approvalStatus === "rejected";
        return <div className="app-frame flex min-h-[100dvh] items-center justify-center px-5"><div className="panel w-full max-w-sm p-6 text-center"><h1 className="text-xl font-bold">{rejected ? "Request not approved" : "Waiting for admin approval"}</h1><p className="mt-3 text-sm text-muted">{rejected ? "Your account request was rejected. Please contact the admin." : "Your account request has been sent. You can use the app once the admin approves it."}</p><button type="button" className="btn btn-outline mt-5" onClick={logout}>Sign out</button></div></div>;
    }

    return (
        <>
            <PresenceTracker uid={firebaseUser.uid} />
            <StatusHistoryTracker uid={firebaseUser.uid} />
            <NotificationSounds uid={firebaseUser.uid} />
            <Outlet />
        </>
    );
}

export function TabLayout() {
    return (
        <div className="app-frame pb-24">
            <Outlet />
            <BottomNav />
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
