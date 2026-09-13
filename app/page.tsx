import LeadIntelligence from "./lead-intelligence";
import LoginForm from "./login-form";
import { authConfigured, isAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const configured = authConfigured();
  const authenticated = configured && await isAuthenticated();
  return authenticated ? <LeadIntelligence /> : <LoginForm configured={configured} />;
}
