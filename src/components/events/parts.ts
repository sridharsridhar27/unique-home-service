/** The four steps of the story are our four event services, in this order */
export const PARTS = ["management", "decoration", "catering", "photography"] as const;
export type EventPart = (typeof PARTS)[number];
