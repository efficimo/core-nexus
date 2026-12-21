import { lockPayfit } from "@core-nexus/integrations/payfit";
import { lockYouTrack } from "@core-nexus/integrations/youtrack";
import { LocalStorage, SessionStorage } from "@efficimo/storage";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

/** Signs out of Core Nexus: data key, caches, session; back to the login page. */
export function useSignOut(): () => void {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return () => {
    queryClient.clear();
    SessionStorage.clear();
    LocalStorage.remove("#core-nexus/data-key");
    LocalStorage.remove("#core-nexus/user-email");
    // Forgets the YouTrack and worker keys; the encrypted connections stay
    // for the next sign-in.
    lockYouTrack();
    lockPayfit();
    navigate({ to: "/login" });
  };
}
