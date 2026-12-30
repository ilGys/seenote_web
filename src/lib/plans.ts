export type PlanId = "starter" | "popular" | "best";

export interface PlanItem {
  id: PlanId;
  tabLabel: string;
  badge: string;
  title: string;
  credits: number;
  price: string;
  period: string;
  subtitle: string;
  features: string[];
}

export const PLANS: PlanItem[] = [
  {
    id: "starter",
    tabLabel: "Starter",
    badge: "Starter Pack",
    title: "+25 videos",
    credits: 25,
    price: "$5.99",
    period: "/ one-time purchase",
    subtitle: "Quick boost for visual study sessions",
    features: [
      "Generate 25 study videos",
      "Access to core visual templates",
      "High quality video rendering",
      "No expiration, use anytime",
    ],
  },
  {
    id: "popular",
    tabLabel: "Popular",
    badge: "Most Popular",
    title: "+50 videos",
    credits: 50,
    price: "$9.99",
    period: "/ one-time purchase",
    subtitle: "Perfect for active students & learners",
    features: [
      "Generate 50 study videos",
      "Priority rendering queue",
      "Access to all visual templates",
      "No expiration, use anytime",
    ],
  },
  {
    id: "best",
    tabLabel: "Best",
    badge: "Best Value",
    title: "+100 videos",
    credits: 100,
    price: "$16.99",
    period: "/ one-time purchase",
    subtitle: "Full video generation package",
    features: [
      "Generate 100 study videos",
      "Ultra HD resolution & instant processing",
      "Premium templates & custom visual styles",
      "No expiration, use anytime",
    ],
  },
];

export function getPlanById(id: string | null | undefined): PlanItem | undefined {
  return PLANS.find((plan) => plan.id === id);
}
