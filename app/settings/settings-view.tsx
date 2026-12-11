"use client";

import { KeyRound, Sparkles, TriangleAlert, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AccountNav } from "@/components/account-nav";
import { FormAlert } from "@/components/auth-shell";
import { PageHeader } from "@/components/page-header";
import { isStrongPassword, PasswordChecklist, PasswordInput } from "@/components/password-input";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { FREE_POST_LIMIT, LIMITS } from "@/lib/constants";
import { getSupabase } from "@/lib/supabase";
import { formatDate, friendlyError } from "@/lib/utils";

export function SettingsView() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
      <PageHeader eyebrow="Account" title="Settings" description="Manage your profile, password and plan." className="mb-10" />
      <AccountNav />
      <div className="mx-auto grid max-w-3xl gap-8">
        <ProfileCard />
        <PasswordCard />
        <PlanCard />
        <DangerCard />
      </div>
    </div>
  );
}

function ProfileCard() {
  const { profile } = useAuth();
  // Remount the form whenever the saved profile changes so its fields reset.
  return <ProfileForm key={profile?.updated_at ?? "none"} />;
}

function ProfileForm() {
  const { user, profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.display_name ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [saving, setSaving] = useState(false);

  const dirty = name !== (profile?.display_name ?? "") || bio !== (profile?.bio ?? "");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanName = name.trim();
    if (!cleanName) return toast.error("Your pen name can’t be empty.");
    setSaving(true);
    const { error } = await getSupabase()
      .from("profiles")
      .update({ display_name: cleanName.slice(0, LIMITS.displayName), bio: bio.trim().slice(0, LIMITS.bio) || null })
      .eq("id", user.id);
    setSaving(false);
    if (error) return toast.error(friendlyError(error, "Couldn’t update your profile."));
    await refreshProfile();
    toast.success("Profile updated");
  };

  return (
    <Card>
      <form onSubmit={save}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRound className="size-5 text-accent" /> Profile
          </CardTitle>
          <CardDescription>This is how readers see you. Your e-mail is never shown publicly.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div className="grid gap-2">
            <Label htmlFor="display-name">Pen name</Label>
            <Input id="display-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={LIMITS.displayName} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="bio">Short bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={LIMITS.bio}
              placeholder="A sentence or two about you and what you write."
            />
            <p className="text-right text-xs text-muted-foreground">
              {bio.length}/{LIMITS.bio}
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" value={user?.email ?? ""} disabled readOnly />
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={!dirty || saving}>
            {saving ? "Saving…" : "Save profile"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

function PasswordCard() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStrongPassword(password)) return setError("Choose a stronger password (see the checklist).");
    setSaving(true);
    setError("");
    const { error } = await getSupabase().auth.updateUser({ password });
    setSaving(false);
    if (error) {
      setError(
        error.code === "reauthentication_needed"
          ? "For your security, sign out and sign in again (or use “Forgot password”) before changing your password."
          : error.code === "same_password"
            ? "Your new password must be different from the current one."
            : error.message,
      );
      return;
    }
    setPassword("");
    toast.success("Password changed");
  };

  return (
    <Card>
      <form onSubmit={save}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-accent" /> Password
          </CardTitle>
          <CardDescription>Use at least 8 characters with upper- and lowercase letters and a number.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {error && <FormAlert>{error}</FormAlert>}
          <Label htmlFor="new-password">New password</Label>
          <PasswordInput
            id="new-password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {password && <PasswordChecklist password={password} />}
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" variant="outline" disabled={!password || saving}>
            {saving ? "Updating…" : "Change password"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

function PlanCard() {
  const { profile } = useAuth();
  const premium = !!profile?.is_premium;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-5 text-accent" /> Plan
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="flex items-center gap-2 font-medium">
            {premium ? "Premium" : "Free"} {premium && <Badge variant="accent">Active</Badge>}
          </p>
          <p className="text-sm text-muted-foreground">
            {premium
              ? `Unlimited posts${profile?.premium_since ? ` · member since ${formatDate(profile.premium_since)}` : ""}`
              : `Up to ${FREE_POST_LIMIT} posts`}
          </p>
        </div>
        <Button asChild variant={premium ? "outline" : "accent"}>
          <Link href={premium ? "/billing/" : "/upgrade/"}>{premium ? "View billing" : "Upgrade"}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function DangerCard() {
  const router = useRouter();
  const { signOut } = useAuth();
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const deleteAccount = async () => {
    setDeleting(true);
    const { error } = await getSupabase().rpc("delete_own_account");
    if (error) {
      setDeleting(false);
      return toast.error(friendlyError(error, "Couldn’t delete your account."));
    }
    await signOut().catch(() => undefined);
    toast.success("Your account and posts have been deleted.");
    router.replace("/");
  };

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <TriangleAlert className="size-5" /> Danger zone
        </CardTitle>
        <CardDescription>Permanently delete your account, profile and every post you’ve written.</CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog onOpenChange={() => setConfirmText("")}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">Delete account</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This immediately and permanently deletes your profile and all of your posts. Type{" "}
                <strong className="text-foreground">DELETE</strong> to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              aria-label="Type DELETE to confirm"
              autoComplete="off"
            />
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <Button variant="destructive" disabled={confirmText !== "DELETE" || deleting} onClick={deleteAccount}>
                {deleting ? "Deleting…" : "Delete forever"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
