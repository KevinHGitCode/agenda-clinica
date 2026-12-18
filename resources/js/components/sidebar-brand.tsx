import { Link } from '@inertiajs/react';
import { PanelLeftOpen } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import AppLogoIcon from '@/components/app-logo-icon';
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
    useSidebar,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';

const trigger =
    'shrink-0 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground';

// Abierta: nombre y botón de ocultar. Reducida: la A es el botón de abrir.
export function SidebarBrand() {
    const { state, isMobile, toggleSidebar } = useSidebar();

    if (!isMobile && state === 'collapsed') {
        return (
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton
                        onClick={toggleSidebar}
                        aria-label="Abrir menú"
                        tooltip={{ children: 'Abrir menú' }}
                        className="group/brand justify-center"
                    >
                        <AppLogoIcon
                            aria-hidden="true"
                            className="size-7! shrink-0 fill-current text-sidebar-primary group-hover/brand:hidden group-focus-visible/brand:hidden"
                        />
                        <PanelLeftOpen
                            aria-hidden="true"
                            className="hidden group-hover/brand:block group-focus-visible/brand:block"
                        />
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        );
    }

    return (
        <div className="flex items-center gap-2">
            <SidebarMenu className="min-w-0 flex-1">
                <SidebarMenuItem>
                    <SidebarMenuButton size="lg" asChild>
                        <Link href={dashboard()} prefetch>
                            <AppLogo />
                        </Link>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
            <SidebarTrigger className={trigger} />
        </div>
    );
}
