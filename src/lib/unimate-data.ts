export type Subject = {
  slug: string;
  name: string;
  accent: "blue" | "violet" | "green" | "amber" | "rose" | "cyan" | "indigo" | "orange";
};

export const subjects: Subject[] = [
  {
    slug: "communication-skills",
    name: "Communication Skills",
    accent: "blue",
  },
  {
    slug: "electronics",
    name: "Electronics",
    accent: "violet",
  },
  {
    slug: "english",
    name: "English",
    accent: "green",
  },
  {
    slug: "fundamentals",
    name: "Fundamentals",
    accent: "amber",
  },
  {
    slug: "human-rights",
    name: "Human Rights",
    accent: "rose",
  },
  {
    slug: "math-1",
    name: "Math 1",
    accent: "cyan",
  },
  {
    slug: "scientific-thinking",
    name: "Scientific Thinking",
    accent: "indigo",
  },
  {
    slug: "math-0",
    name: "Math 0",
    accent: "orange",
  },
];
