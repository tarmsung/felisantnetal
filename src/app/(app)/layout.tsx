import { requireUser } from "@/lib/auth/session";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { PageHeaderProvider } from "@/lib/contexts/page-header-context";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <PageHeaderProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar user={user} />
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <AppHeader role={user.role} />
          <main className="min-w-0 flex-1 p-4 md:p-7">{children}</main>
        </div>
      </div>
    </PageHeaderProvider>
  );
}
