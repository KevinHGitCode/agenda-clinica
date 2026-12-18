import { Link, usePage } from '@inertiajs/react';
import {
    Calendar,
    CalendarOff,
    ChartColumn,
    Clock,
    Contact,
    LayoutGrid,
    MapPin,
    Stethoscope,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavAdmin } from '@/components/nav-admin';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { index as agenda } from '@/routes/agenda';
import { index as consultations } from '@/routes/consultations';
import { index as doctors } from '@/routes/doctors';
import { index as patients } from '@/routes/patients';
import { index as reports } from '@/routes/reports';
import { index as services } from '@/routes/services';
import { index as sites } from '@/routes/sites';
import { index as blocks } from '@/routes/time-blocks';
import { index as users } from '@/routes/users';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Inicio',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'Agenda',
        href: agenda(),
        icon: Calendar,
    },
    {
        title: 'Pacientes',
        href: patients(),
        icon: Contact,
    },
];

// El médico no administra la agenda: atiende su fila.
const doctorNavItems: NavItem[] = [
    { title: 'Consulta externa', href: consultations(), icon: Stethoscope },
    { title: 'Pacientes', href: patients(), icon: Contact },
];

const reportsItem: NavItem = {
    title: 'Reportes',
    href: reports(),
    icon: ChartColumn,
};

const adminNavItems: NavItem[] = [
    reportsItem,
    { title: 'Médicos', href: doctors(), icon: Stethoscope },
    { title: 'Bloqueos', href: blocks(), icon: CalendarOff },
    { title: 'Servicios', href: services(), icon: Clock },
    { title: 'Sedes', href: sites(), icon: MapPin },
    { title: 'Usuarios', href: users(), icon: Users },
];

export function AppSidebar() {
    // Solo es comodidad: la protección real está en el middleware de las rutas.
    const { role } = usePage().props.auth.user;
    const isAdmin = role === 'admin';
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader className="flex-row items-center group-data-[collapsible=icon]:flex-col">
                <SidebarMenu className="min-w-0 flex-1">
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <SidebarTrigger className="shrink-0 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" />
            </SidebarHeader>

            <SidebarContent>
                <NavMain
                    label="Menú"
                    items={
                        role === 'doctor'
                            ? doctorNavItems
                            : role === 'reception'
                              ? [...mainNavItems, reportsItem]
                              : mainNavItems
                    }
                />
                {isAdmin && <NavAdmin items={adminNavItems} />}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
