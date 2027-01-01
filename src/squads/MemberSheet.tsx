import { LinkButton } from "@core-nexus/components/layout/LinkButton";
import { Panel } from "@core-nexus/ds";
import { type ReactElement, useEffect, useRef } from "react";
import { ArchitectCard } from "./ArchitectCard";
import type { Member, Squad } from "./types";

function List({ items }: { items: readonly string[] }): ReactElement {
  return (
    <ul className="flex flex-col gap-2 text-[18px] leading-snug">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-2 size-2 shrink-0 bg-paper" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** The sheet of a member: the large card, and what the lore says of them. */
export function MemberSheet({ squad, member }: { squad: Squad; member: Member }): ReactElement {
  const title = useRef<HTMLHeadingElement>(null);
  // Another sheet: read from its top, the focus on its title.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs for each member
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [member.id]);

  const { members } = squad;
  const at = members.indexOf(member);
  const previous = members[(at - 1 + members.length) % members.length];
  const next = members[(at + 1) % members.length];

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Fiches" className="flex flex-wrap items-center gap-3">
        <LinkButton href={`#${squad.id}`}>Toute l'équipe</LinkButton>
        {members.length > 1 && previous && next && (
          <span className="flex flex-wrap gap-3 sm:ml-auto">
            <LinkButton href={`#${previous.id}`}>&lt; {previous.name}</LinkButton>
            <LinkButton href={`#${next.id}`}>{next.name} &gt;</LinkButton>
          </span>
        )}
      </nav>

      <div className="grid gap-6 items-start lg:grid-cols-[minmax(0,632px)_minmax(0,1fr)]">
        <ArchitectCard key={member.id} member={member} />

        <div className="flex flex-col gap-6">
          <Panel>
            <h2
              ref={title}
              tabIndex={-1}
              className="font-display font-bold text-[24px] leading-tight uppercase outline-none"
            >
              {member.title}
            </h2>
            <p className="mt-1 text-[18px] leading-snug">
              {member.role}, {squad.name}
            </p>
            <p className="mt-5 text-[20px] leading-snug">{member.summary}</p>
            <blockquote className="mt-5 border-l-4 border-paper pl-4 text-[22px] leading-snug">
              «&nbsp;{member.quote}&nbsp;»
            </blockquote>
          </Panel>
          <div className="grid gap-6 sm:grid-cols-2">
            <Panel title="Rôle">
              <List items={member.duties} />
            </Panel>
            <Panel title="Scènes connues">
              <List items={member.scenes} />
            </Panel>
          </div>
          <Panel title={`Lien avec ${member.bond.with}`}>
            <p className="text-[18px] leading-snug">{member.bond.text}</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
