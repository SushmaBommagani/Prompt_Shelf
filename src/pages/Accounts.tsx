import { useState } from "react";
import type { FormEvent } from "react";
import { Loader2, UserPlus } from "lucide-react";

import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";

const Accounts = () => {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user?.role !== "curator") {
    return (
      <PageContainer>
        <PageHeader title="Accounts" description="Only curators can create accounts." />
      </PageContainer>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setCreated(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      if (res.status === 409) throw new Error("An account with this email already exists.");
      if (res.status === 400) {
        throw new Error("Enter a name, an email and a temporary password of at least 8 characters.");
      }
      if (!res.ok) throw new Error("Could not create the account. Try again.");
      const account = (await res.json()) as { name: string; email: string };
      setCreated(`Account created for ${account.name} (${account.email}). Share the temporary password with them.`);
      setName("");
      setEmail("");
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the account. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageContainer className="max-w-xl">
      <PageHeader
        title="Create an account"
        description="Give a team member a temporary password. They can sign in with it straight away."
      />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="size-5 text-primary" />
            New member
          </CardTitle>
          <CardDescription>All fields are required.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="account-name">Name</Label>
              <Input
                id="account-name"
                autoComplete="off"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-email">Email</Label>
              <Input
                id="account-email"
                type="email"
                autoComplete="off"
                placeholder="name@company.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-password">Temporary password</Label>
              <Input
                id="account-password"
                type="text"
                autoComplete="off"
                placeholder="At least 8 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            {error ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            ) : null}
            {created ? (
              <p role="status" className="text-sm font-medium text-primary">
                {created}
              </p>
            ) : null}

            <Button type="submit" disabled={submitting}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
              Create account
            </Button>
          </form>
        </CardContent>
      </Card>
    </PageContainer>
  );
};

export default Accounts;
