"use client";

import { createContext, useContext } from "react";

const NavigationContext = createContext<(path: string) => void>((path) => {
  if (typeof window !== "undefined") {
    window.location.assign(path);
  }
});

export const NavigationProvider = NavigationContext.Provider;

export function useAppNavigate() {
  return useContext(NavigationContext);
}
