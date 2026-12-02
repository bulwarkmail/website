"use client";

import { createContext, useContext } from "react";

// The webmail repo's star count, fetched once in the root layout for the nav's
// GitHub button. Null when GitHub couldn't be reached.
const StarsContext = createContext<number | null>(null);

export function StarsProvider({ stars, children }: { stars: number | null; children: React.ReactNode }) {
  return <StarsContext.Provider value={stars}>{children}</StarsContext.Provider>;
}

export function useStars() {
  return useContext(StarsContext);
}
