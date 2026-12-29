function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} in the app settings to create the sample accounts.`);
  return value;
}

const curatorPassword = () => requireEnv("SEED_CURATOR_PASSWORD");
const memberPassword = () => requireEnv("SEED_MEMBER_PASSWORD");

export const SEED_USERS = [
  {
    name: "Maya Chen",
    email: "maya.chen@promptshelf.example",
    password: curatorPassword(),
    role: "curator" as const,
  },
  {
    name: "Jordan Reyes",
    email: "jordan.reyes@promptshelf.example",
    password: memberPassword(),
    role: "member" as const,
  },
  {
    name: "Sam Okafor",
    email: "sam.okafor@promptshelf.example",
    password: memberPassword(),
    role: "member" as const,
  },
  {
    name: "Lena Berg",
    email: "lena.berg@promptshelf.example",
    password: memberPassword(),
    role: "member" as const,
  },
  {
    name: "Tom Hughes",
    email: "tom.hughes@promptshelf.example",
    password: memberPassword(),
    role: "member" as const,
  },
];

const MAYA = "maya.chen@promptshelf.example";
const JORDAN = "jordan.reyes@promptshelf.example";
const SAM = "sam.okafor@promptshelf.example";
const LENA = "lena.berg@promptshelf.example";
const TOM = "tom.hughes@promptshelf.example";

export const SEED_PROMPTS = [
  {
    title: "Customer follow-up email",
    model: "GPT-4o",
    body: "Write a warm follow-up email to {customer_name} about {product_name}. Mention that {next_step} is scheduled for {date}. Keep it under 120 words.",
    tags: ["sales", "email"],
    authorEmail: JORDAN,
    ratings: [
      { email: SAM, stars: 5 },
      { email: LENA, stars: 4 },
    ],
    comments: [{ email: SAM, body: "Used this for three renewals this week. Works well as is." }],
  },
  {
    title: "Meeting notes summary",
    model: "Claude 3.5 Sonnet",
    body: "Summarise these notes from {meeting_title} held on {date}. List the decisions, the owner of each action and any open questions.\n\n{notes}",
    tags: ["meetings", "summary"],
    authorEmail: SAM,
    ratings: [{ email: JORDAN, stars: 4 }],
    comments: [],
  },
  {
    title: "Bug report triage",
    model: "GPT-4o",
    body: "Triage this bug report for {product_name}. Rate its severity from 1 to 5, say which of the {team_name} team should own it and list what to ask the reporter.\n\nReport: {report_text}",
    tags: ["engineering", "support"],
    authorEmail: LENA,
    ratings: [
      { email: JORDAN, stars: 4 },
      { email: TOM, stars: 3 },
    ],
    comments: [{ email: JORDAN, body: "Asking the reporter questions first saved a lot of back and forth." }],
  },
  {
    title: "Weekly status update",
    model: "Claude 3.5 Sonnet",
    body: "Write a weekly status update for {project_name}. Progress this week: {progress}. Blockers: {blockers}. Plan for next week: {next_steps}.",
    tags: ["management", "summary"],
    authorEmail: MAYA,
    isRecommended: true,
    ratings: [
      { email: JORDAN, stars: 5 },
      { email: SAM, stars: 5 },
      { email: LENA, stars: 4 },
      { email: TOM, stars: 5 },
    ],
    comments: [{ email: LENA, body: "The blockers section keeps the leadership call short." }],
  },
  {
    title: "Job description draft",
    model: "GPT-4o",
    body: "Draft a job description for a {role_title} on the {team_name} team in {location}. Include three must-have skills and a salary band of {salary_range}.",
    tags: ["hiring"],
    authorEmail: TOM,
    ratings: [{ email: MAYA, stars: 4 }],
    comments: [],
  },
  {
    title: "Renewal negotiation plan",
    model: "Gemini 1.5 Pro",
    body: "Plan the renewal call with {account_name}. Current price {current_price}, target price {target_price}, walk-away point {walk_away}. List three concessions we can offer.",
    tags: ["sales", "private"],
    authorEmail: JORDAN,
    isPrivate: true,
    ratings: [],
    comments: [],
  },
  {
    title: "Support reply in plain English",
    model: "GPT-4o",
    body: "Reply to {customer_name} about ticket {ticket_id}. Apologise once, explain {fix_summary} in two sentences and say when {next_update} will happen.",
    tags: ["support", "email"],
    authorEmail: SAM,
    ratings: [
      { email: LENA, stars: 3 },
      { email: JORDAN, stars: 4 },
    ],
    comments: [{ email: LENA, body: "Clear and calm. Customers reply with thanks." }],
  },
  {
    title: "Blog post outline",
    model: "Claude 3.5 Sonnet",
    body: "Outline a blog post for a general business audience on a topic of your choice. Give five headings and one example under each heading.",
    tags: ["marketing", "writing"],
    authorEmail: LENA,
    ratings: [{ email: TOM, stars: 4 }],
    comments: [],
  },
];
