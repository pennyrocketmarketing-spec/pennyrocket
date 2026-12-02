import { DashboardShell } from "@/components/dashboard/Shell";
import { WorkspaceProvider } from "@/components/dashboard/workspace";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <DashboardShell>{children}</DashboardShell>
    </WorkspaceProvider>
  );
}
