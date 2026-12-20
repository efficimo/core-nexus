import { PixelDuck } from "@core-nexus/components/brand/PixelDuck";
import { SettingsButton } from "@core-nexus/components/layout/Settings";
import { Button, Tag } from "@core-nexus/ds";
import { LocalStorage, SessionStorage } from "@efficimo/storage";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { ComponentType, ReactElement, ReactNode, SVGProps } from "react";

export type TopBarTag = {
  label: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
};

type Props = {
  tags?: TopBarTag[];
  right?: ReactNode;
  /** Open the Settings drawer on mount (stories). */
  settingsOpen?: boolean;
};

function AppRight(): ReactElement {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const email = LocalStorage.get("#core-nexus/user-email") ?? "";

  const handleLogout = () => {
    queryClient.clear();
    SessionStorage.clear();
    LocalStorage.remove("#core-nexus/data-key");
    LocalStorage.remove("#core-nexus/user-email");
    navigate({ to: "/login" });
  };

  return (
    <>
      <Tag dot="blink">Online</Tag>
      {email && <span className="text-[16px] leading-none">{email}</span>}
      <Button size="sm" onClick={handleLogout}>
        Log out
      </Button>
    </>
  );
}

export function TopBar({ tags, right, settingsOpen }: Props): ReactElement {
  return (
    <header className="[grid-column:1/-1] [grid-row:1] z-10 flex items-center justify-between gap-4 px-4 bg-ink">
      <div className="flex items-center gap-4 min-w-0">
        {/* 46 px: one duck cell per screen pixel. */}
        <PixelDuck label="Core Nexus" className="shrink-0" />
        <div className="font-display font-bold text-[20px] leading-none tracking-wider uppercase">
          Core Nexus
          <small className="block mt-1 font-normal text-[10px] tracking-ultra">
            Pixel Architects
          </small>
        </div>
        {tags && tags.length > 0 && (
          <div className="flex items-center gap-2 ml-4">
            {tags.map(({ label, icon: Icon }) => (
              <Tag key={label}>
                {Icon && <Icon className="size-3 shrink-0" />}
                {label}
              </Tag>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center gap-4 shrink-0">
        {right ?? <AppRight />}
        <SettingsButton defaultOpen={settingsOpen} />
      </div>
    </header>
  );
}
