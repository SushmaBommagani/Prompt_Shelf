// Sample accounts from server/db/seed.ts. Passwords come from the environment settings the seed reads.
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} in the app settings to run the tests.`);
  return value;
}

export const CURATOR = {
  email: "maya.chen@promptshelf.example",
  password: requireEnv("SEED_CURATOR_PASSWORD"),
};

export const MEMBER = {
  email: "jordan.reyes@promptshelf.example",
  password: requireEnv("SEED_MEMBER_PASSWORD"),
};

export const OTHER_MEMBER = {
  email: "sam.okafor@promptshelf.example",
  password: requireEnv("SEED_MEMBER_PASSWORD"),
};
