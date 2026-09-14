import LeadIntelligence from "./lead-intelligence";
import LoginForm from "./login-form";
import { authConfigured, isAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ access?: string }> }) {
  const { access } = await searchParams;
  const configured = authConfigured();
  const authenticated = configured && access === "granted" && await isAuthenticated();
  return authenticated ? <LeadIntelligence /> : <LoginForm configured={configured} />;
}
