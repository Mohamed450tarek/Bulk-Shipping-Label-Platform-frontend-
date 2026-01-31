 import { Package, LayoutDashboard, FileText, Settings, HelpCircle, History, CreditCard, Users } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';

const mainNavItems = [
  { title: 'Dashboard', url: '/', icon: LayoutDashboard, disabled:  false },
  { title: 'Create Labels', url: '/create', icon: Package, disabled: false },
  { title: 'Order History', url: '/history', icon: History, disabled: false },
  { title: 'Saved Addresses', url: '/addresses', icon: FileText, disabled: false },
];

 
export function AppSidebar() {
  const { state } = useSidebar();
  const isCollapsed = state === 'collapsed';

  return (
    <Sidebar className="border-r border-sidebar-border bg-sidebar">
      <SidebarContent className="pt-6">
        <SidebarGroup>
          <SidebarGroupLabel className="px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {!isCollapsed && 'Main'}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    disabled={item.disabled}
                    className={item.disabled ? 'opacity-50 cursor-not-allowed' : ''}
                  >
                    {item.disabled ? (
                      <div className="flex items-center gap-3 px-4 py-2.5 text-sidebar-foreground">
                        <item.icon className="h-5 w-5" />
                        {!isCollapsed && <span>{item.title}</span>}
                      </div>
                    ) : (
                      <NavLink
                        to={item.url}
                        className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sidebar-foreground hover:bg-green-900 transition-colors"
                        activeClassName="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary"
                      >
                        <item.icon className="h-5 w-5" />
                        {!isCollapsed && <span>{item.title}</span>}
                      </NavLink>
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

      </SidebarContent>
    </Sidebar>
  );
}