import AppLogoIcon from '@/components/app-logo-icon';
import { SidebarTrigger } from '@/components/ui/sidebar';

// Solo en celular: ahí la barra está escondida y hace falta un botón para abrirla.
export function AppSidebarHeader() {
    return (
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4 md:hidden">
            <SidebarTrigger className="-ml-1" />
            <AppLogoIcon
                aria-hidden="true"
                className="h-7 w-auto fill-current text-primary"
            />
        </header>
    );
}
