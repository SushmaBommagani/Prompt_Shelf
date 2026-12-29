// Sample accounts from server/db/seed.ts. Passwords come from the same settings the seed reads.
export const CURATOR = {
  email: "maya.chen@promptshelf.example",
  password: process.env.SEED_CURATOR_PASSWORD ?? "change-me-curator",
};

export const MEMBER = {
  email: "jordan.reyes@promptshelf.example",
  password: process.env.SEED_MEMBER_PASSWORD ?? "change-me-member",
};

export const OTHER_MEMBER = {
  email: "sam.okafor@promptshelf.example",
  password: process.env.SEED_MEMBER_PASSWORD ?? "change-me-member",
};
