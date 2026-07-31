import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMarket(symbol: string) {
  return symbol.replace("_", " / ");
}

export function marketParts(symbol: string) {
  const [base, quote] = symbol.split("_");
  return { base: base ?? symbol, quote: quote ?? "" };
}
