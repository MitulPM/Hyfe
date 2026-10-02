// Seed pools used by the generator in generate.ts — kept separate so the
// generator logic stays readable and the pools are easy to extend later.

export const FIRST_NAMES = [
  "Priya", "Aman", "Riya", "Karan", "Ananya", "Rohan", "Ishita", "Vivek",
  "Sneha", "Arjun", "Meera", "Devika", "Kabir", "Tanvi", "Yash", "Nikita",
  "Rahul", "Simran", "Aditya", "Pooja", "Farhan", "Zoya", "Manav", "Diya",
  "Siddharth", "Kavya", "Harsh", "Anjali", "Rishabh", "Neha",
]

export const LAST_NAMES = [
  "Sharma", "Verma", "Iyer", "Reddy", "Gupta", "Nair", "Chatterjee", "Singh",
  "Mehta", "Rao", "Kulkarni", "Bose", "Malhotra", "Pillai", "Joshi", "Khan",
  "Desai", "Bhatt", "Menon", "Agarwal",
]

// [city, tier] — mixing metro (tier 1-2) and underserved tier 3-5 cities on purpose,
// so the underserved-region filter in the Investor flow has real results.
export const CITIES: [string, 1 | 2 | 3 | 4 | 5][] = [
  ["Bengaluru", 1], ["Hyderabad", 1], ["Pune", 1], ["Delhi", 1],
  ["Jaipur", 2], ["Lucknow", 2], ["Indore", 2], ["Chandigarh", 2],
  ["Aligarh", 3], ["Bhagalpur", 3], ["Rourkela", 3], ["Kota", 3],
  ["Sitapur", 4], ["Deoria", 4], ["Bettiah", 4],
  ["Chhatarpur", 5], ["Pratapgarh", 5],
]

export const SKILLS = [
  "Frontend", "Backend", "Database", "ML/AI", "Design", "DevOps", "Mobile",
  "Product", "Data Science", "Blockchain", "AR/VR", "Embedded",
]

export const INTERESTS = [
  "Fintech", "Healthtech", "Climate", "EdTech", "Developer Tools", "Gaming",
  "Social Impact", "Web3", "Consumer Apps", "Robotics",
]

export const EVENT_THEMES = [
  "Fintech for Bharat", "AI for Good", "Climate Resilience Hack",
  "Campus Innovation Sprint", "Open Source Weekend", "HealthTech Build-a-thon",
  "EdTech for Tier-3 India", "Smart Mobility Challenge", "Web3 Builders Camp",
  "Accessibility Hack",
]

export const COMPANY_NAMES = [
  "Nimbus Labs", "Fractal Systems", "Aarambh Tech", "Vertex Dynamics",
  "Loop Analytics", "Sundial Robotics", "Northstar AI",
]

export const FIRM_NAMES = [
  "Banyan Capital", "Riverstone Ventures", "Kestrel Partners",
  "Sequoia Foothill", "Bluepeak Capital",
]
