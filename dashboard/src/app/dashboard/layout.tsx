import { Sidebar } from "@/components/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full">
      <Sidebar />
      <div className="flex-1 ml-[260px] flex flex-col min-h-screen">
        {children}
      </div>
    </div>
  );
}
