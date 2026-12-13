import { Logo, NavLinks } from "./nav";

// Masaüstü sol menü. Telefonda gizlenir; orada üst bardaki menü düğmesi çekmeceyi açar.
export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground md:flex">
      <div className="flex h-14 items-center border-b px-4">
        <Logo />
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <NavLinks />
      </div>
    </aside>
  );
}
