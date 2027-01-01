import { PixelDuck } from "@core-nexus/components/brand/PixelDuck";
import { EMBLEM_NEXUS_PRIME } from "@core-nexus/components/icons/emblems";
import { LinkButton } from "@core-nexus/components/layout/LinkButton";
import { Panel, PixelIcon, Rule, SectionTitle } from "@core-nexus/ds";
import { type ReactElement, useEffect } from "react";
import { ArchitectCard } from "./ArchitectCard";
import { placeOf, useHash } from "./address";
import { MemberSheet } from "./MemberSheet";
import type { Squad } from "./types";

const LORE = [
  {
    title: "Le lieu",
    text: "Le Core Nexus, au cœur de Nexus Prime\u00a0: à la fois forteresse, centre de commandement, laboratoire et lieu de vie.",
  },
  {
    title: "La menace",
    text: "Les Bugs, des anomalies logicielles devenues des organismes. Ils corrompent, se répliquent, bloquent et saturent.",
  },
  {
    title: "La doctrine",
    text: "Construire, corriger et protéger. Aucun Architect ne reste seul face à une corruption critique.",
  },
];

function Intro(): ReactElement {
  return (
    <div className="flex flex-col gap-6">
      <Panel className="relative">
        <PixelIcon
          def={EMBLEM_NEXUS_PRIME}
          scale={5}
          className="absolute right-16 top-1/2 -translate-y-1/2 hidden xl:block"
        />
        <h1 className="max-w-[24ch] font-display font-bold text-[26px] sm:text-[36px] leading-[1.15] uppercase text-balance">
          Là où le code vacille, les Architects tiennent la ligne.
        </h1>
        <p className="mt-5 max-w-[68ch] text-[20px] leading-snug">
          Nexus Prime ne dort jamais. Sous ses tours de verre et de néon, des milliards de lignes
          s'exécutent en silence, jusqu'au jour où le système se fissure. Quand toutes les sécurités
          échouent, un dernier rempart subsiste&nbsp;: les Pixel Architects.
        </p>
      </Panel>
      <div className="grid gap-6 md:grid-cols-3">
        {LORE.map(({ title, text }) => (
          <Panel key={title} title={title}>
            <p className="text-[18px] leading-snug">{text}</p>
          </Panel>
        ))}
      </div>
    </div>
  );
}

function SquadSection({ squad }: { squad: Squad }): ReactElement {
  return (
    <section id={squad.id} aria-label={squad.name} className="flex flex-col gap-6 scroll-mt-6">
      <div className="bg-ink p-4">
        <SectionTitle>
          <h2>{squad.name}</h2>
        </SectionTitle>
        <p className="mt-3 max-w-[68ch] text-[20px] leading-snug">{squad.mission}</p>
        <p className="mt-1 text-[20px] leading-snug">«&nbsp;{squad.motto}&nbsp;»</p>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {squad.members.map((member) => (
          <li key={member.id}>
            <a href={`#${member.id}`} className="group block outline-none">
              <ArchitectCard member={member} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The public page of the squads: who they are, in the lore, next to the app. */
export function SquadsPage({ squads }: { squads: readonly Squad[] }): ReactElement {
  const place = placeOf(useHash(), squads);
  const shownSquad = place.kind === "roster" ? place.squad?.id : undefined;
  const title = place.kind === "member" ? place.member.name : "Pixel Architects";

  useEffect(() => {
    document.title = `${title} — Core Nexus`;
  }, [title]);

  // Back from a sheet, the section was not there when the browser looked for it.
  useEffect(() => {
    if (shownSquad) document.getElementById(shownSquad)?.scrollIntoView();
  }, [shownSquad]);

  return (
    <div id="accueil" className="min-h-full flex flex-col [font-variant-ligatures:none]">
      <header className="bg-ink">
        <div className="mx-auto max-w-[1320px] flex flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-2">
          <a href="#accueil" className="flex items-center gap-4">
            <PixelDuck className="shrink-0" />
            <span className="font-display font-bold text-[20px] leading-none tracking-wider uppercase">
              Core Nexus
              <small className="block mt-1 font-normal text-[10px] tracking-ultra">
                Pixel Architects
              </small>
            </span>
          </a>
          <LinkButton href={import.meta.env.BASE_URL}>Entrer dans le Nexus</LinkButton>
        </div>
      </header>
      <Rule variant="solid" semantic={false} />

      <main className="flex-1 w-full mx-auto max-w-[1320px] px-4 sm:px-6 py-8">
        {place.kind === "member" ? (
          <MemberSheet squad={place.squad} member={place.member} />
        ) : (
          <div className="flex flex-col gap-10">
            <Intro />
            {squads.length > 1 && (
              <nav aria-label="Escouades" className="flex flex-wrap gap-3">
                {squads.map((squad) => (
                  <LinkButton key={squad.id} href={`#${squad.id}`}>
                    {squad.name}
                  </LinkButton>
                ))}
              </nav>
            )}
            {squads.map((squad) => (
              <SquadSection key={squad.id} squad={squad} />
            ))}
          </div>
        )}
      </main>

      <Rule variant="solid" semantic={false} />
      <footer className="bg-ink">
        <p className="mx-auto max-w-[1320px] px-4 sm:px-6 py-4 text-[18px] leading-snug">
          «&nbsp;Le Monde est Code. Le Warp est Debug. L'Omnimessie compile la Réalité.&nbsp;»
        </p>
      </footer>
    </div>
  );
}
