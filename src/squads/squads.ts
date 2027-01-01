import {
  EMBLEM_BASTION,
  EMBLEM_COMPASS,
  EMBLEM_PIXO,
  EMBLEM_PLAN,
} from "@core-nexus/components/icons/emblems";
import nicolas from "./portraits/nicolas-couet.png";
import nicolasShape from "./portraits/nicolas-couet-shape.png";
import paul from "./portraits/paul-mulin.png";
import paulShape from "./portraits/paul-mulin-shape.png";
import pixo from "./portraits/pixo.png";
import pixoShape from "./portraits/pixo-shape.png";
import samuel from "./portraits/samuel-joly.png";
import samuelShape from "./portraits/samuel-joly-shape.png";
import type { Squad } from "./types";

/**
 * The squads of the public page, one section each. Unlike public/data, this
 * file is not encrypted: what is written here is readable by anyone. The
 * texts are the canon of the lore (Project Helix), nothing else about the
 * people.
 */
export const SQUADS: readonly Squad[] = [
  {
    id: "ligne-zero",
    name: "Escouade Ligne Zéro",
    motto: "Aucun recul. Aucun rollback.",
    mission:
      "Le dernier rempart du Core Nexus\u00a0: trois Architects et un canard, pour concevoir, corriger et protéger.",
    members: [
      {
        id: "nicolas-couet",
        name: "Nicolas Couet",
        title: "L'Architecte",
        role: "Lead Architect / Stratège",
        quote:
          "Le système ne s'effondre jamais au hasard. Il prévient. Il faut simplement savoir regarder.",
        summary:
          "Le concepteur stratégique du trio. Calme, méthodique, tourné vers la vision d'ensemble, il transforme les problèmes complexes en architectures compréhensibles.",
        duties: [
          "Conception des plans",
          "Coordination de l'escouade",
          "Arbitrage des risques",
          "Supervision du Core Nexus",
        ],
        bond: {
          with: "Pixo",
          text: "Pixo passe son temps à modifier ses plans holographiques. Nicolas prétend que cela l'agace. Personne ne le croit.",
        },
        scenes: [
          "Réunion devant la table holographique",
          "Lessive des armures",
          "Café du lundi",
          "Observatoire",
        ],
        motto: ["Code.", "Build.", "Optimize.", "Elevate."],
        icon: EMBLEM_PLAN,
        portrait: { lit: nicolas, shape: nicolasShape },
      },
      {
        id: "samuel-joly",
        name: "Samuel Joly",
        title: "Le Gardien",
        role: "Guardian / Protecteur du Core",
        quote: "Tant que je suis là, rien ne passe.",
        summary:
          "La présence stable du groupe. Il tient la ligne lorsque les plans deviennent fragiles et protège les systèmes critiques.",
        duties: [
          "Défense de première ligne",
          "Protection du noyau",
          "Sécurisation des opérations",
          "Cohésion en situation critique",
        ],
        bond: {
          with: "Pixo",
          text: "Pixo le respecte comme un vétéran. Les deux communiquent souvent sans parler. Personne ne sait comment.",
        },
        scenes: [
          "Défense du Core",
          "Combat contre le crabe informatique",
          "Duel au jeu de plateau holographique",
          "Couverture Matrix avec Pixo",
        ],
        motto: ["Code.", "Build.", "Defend."],
        icon: EMBLEM_BASTION,
        portrait: { lit: samuel, shape: samuelShape },
      },
      {
        id: "paul-mulin",
        name: "Paul Mulin",
        title: "L'Éclaireur",
        role: "Senior Debugger / Éclaireur",
        quote: "On corrigera proprement plus tard. Là, il faut tenir.",
        summary:
          "Le membre le plus instinctif et expérimental de l'équipe. Il explore, improvise et transforme les situations impossibles en prototypes fonctionnels.",
        duties: [
          "Débogage de terrain",
          "Exploration",
          "Prototypage rapide",
          "Infiltration des réseaux instables",
        ],
        bond: {
          with: "Pixo",
          text: "Paul est le seul capable de suivre Pixo lorsqu'il disparaît dans les réseaux. Ils auraient exploré ensemble des serveurs datant de l'Ancien Framework.",
        },
        scenes: [
          "Pêche aux Byte Fish",
          "Chasse au Bug",
          "Déploiement improvisé",
          "Courses de drones",
        ],
        motto: ["Code.", "Build.", "Optimize.", "Elevate."],
        icon: EMBLEM_COMPASS,
        portrait: { lit: paul, shape: paulShape },
      },
      {
        id: "pixo",
        name: "Pixo",
        title: "Le Débogueur Originel",
        role: "Canard Debugger Augmenté",
        quote: "Coin.",
        summary:
          "Né de la fusion accidentelle d'un programme de test, d'un analyseur de bugs quantiques, d'une intelligence adaptative et d'un canard de démonstration. Personne n'a jamais réussi à le reproduire.",
        duties: [
          "Détection précoce des anomalies",
          "Projection holographique",
          "Surveillance des déploiements",
          "Soutien moral des équipes",
        ],
        bond: {
          with: "la Secte du Saint Code",
          text: "Elle voit en lui une hérésie. À chaque tentative de capture, on l'a retrouvé flottant tranquillement dans une fontaine de refroidissement.",
        },
        scenes: [
          "Attente devant une mise à jour bloquée à 99\u00a0%",
          "Séance photo officielle détournée",
          "Coin de validation",
        ],
        motto: ["Coin.", "Coin.", "Coin."],
        icon: EMBLEM_PIXO,
        portrait: { lit: pixo, shape: pixoShape },
      },
    ],
  },
];
