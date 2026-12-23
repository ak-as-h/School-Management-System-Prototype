import { AccessDenied } from "@/components/auth/access-denied";

export default function UnauthorizedPage() {
  return <AccessDenied attemptedPath="Restricted resource" />;
}
