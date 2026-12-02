import { en } from "./en";
import { ta } from "./ta";

export const dictionaries = { en, ta };
export type Lang = keyof typeof dictionaries;