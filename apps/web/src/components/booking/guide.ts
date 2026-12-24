// "Help me choose": three plain questions to one suggested service. The answers stay in the page's memory only; they
// never go into the URL, the analytics or the api.
export const sports = ["running", "cycling", "triathlon", "other"] as const;
export const goals = ["zones", "faster", "long", "baseline", "coach"] as const;
export const levels = ["new", "tested", "retest"] as const;

export type Answers = {
  sport?: (typeof sports)[number];
  goal?: (typeof goals)[number];
  level?: (typeof levels)[number];
};

// The level question doesn't matter for one-to-one training, so it isn't asked.
export const needsLevel = (a: Answers) => a.goal !== "coach";
export const complete = (a: Answers) => !!a.sport && !!a.goal && (!needsLevel(a) || !!a.level);

// The services that fit, best first; the first one the catalog offers is suggested.
function preferences({ sport, goal, level }: Answers): string[] {
  if (goal === "coach") return ["personal-training"];
  const tested = level !== "new";
  if (level === "retest" && (goal === "zones" || goal === "faster")) return ["lactate-retest"];
  if (goal === "long") return ["long-distance", "fat-carb"];
  if (goal === "baseline") return tested ? ["performance"] : ["vo2max"];
  if (goal === "faster" && tested && sport === "running") return ["runner", "vo2max-lactate"];
  if (tested) return ["vo2max-lactate"];
  return ["lactate-profile"];
}

// The best first test is the fallback for anything the catalog doesn't offer (any more).
export function recommend(answers: Answers, available: string[]): string | undefined {
  if (!complete(answers)) return undefined;
  return [...preferences(answers), "lactate-profile", ...available].find((id) => available.includes(id));
}

// The terms a service's texts use, each explained in a line under "What happens".
export const terms = ["vo2max", "lactate", "zones", "fatmax", "economy", "anthropometry"] as const;
const termsByService: Record<string, (typeof terms)[number][]> = {
  vo2max: ["vo2max"],
  "lactate-profile": ["lactate", "zones"],
  "vo2max-lactate": ["vo2max", "lactate", "zones"],
  "fat-carb": ["fatmax"],
  "running-economy": ["economy", "vo2max"],
  anthropometry: ["anthropometry"],
  performance: ["vo2max", "lactate", "zones", "fatmax", "anthropometry"],
  runner: ["lactate", "zones", "economy", "anthropometry"],
  "long-distance": ["lactate", "zones", "fatmax"],
  season: ["vo2max", "lactate", "zones"],
  "lactate-retest": ["lactate", "zones"],
};
export const termsFor = (id: string) => termsByService[id] ?? [];
