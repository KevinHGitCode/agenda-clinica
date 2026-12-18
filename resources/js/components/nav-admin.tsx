import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { NavMain } from '@/components/nav-main';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { useSidebar } from '@/components/ui/sidebar';
import type { NavItem } from '@/types';

const KEY = 'nav-admin-open';

// El grupo de administración se puede plegar; el navegador recuerda cómo quedó.
export function NavAdmin({ items }: { items: NavItem[] }) {
    const { state, isMobile } = useSidebar();
    const [open, setOpen] = useState(
        () =>
            typeof window === 'undefined' ||
            localStorage.getItem(KEY) !== 'false',
    );
    // Con la barra reducida a iconos no hay título donde pulsar: se muestran todos.
    const iconsOnly = !isMobile && state === 'collapsed';

    const toggle = (value: boolean) => {
        setOpen(value);
        localStorage.setItem(KEY, String(value));
    };

    return (
        <Collapsible
            open={open || iconsOnly}
            onOpenChange={toggle}
            className="mt-3 border-t border-sidebar-border pt-3 group-data-[collapsible=icon]:mt-1 group-data-[collapsible=icon]:pt-1"
        >
            <CollapsibleTrigger className="group/admin mx-2 flex h-8 w-[calc(100%-1rem)] items-center justify-between rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 outline-hidden group-data-[collapsible=icon]:hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring">
                Administración
                <ChevronDown
                    aria-hidden="true"
                    className="size-4 transition-transform group-data-[state=closed]/admin:-rotate-90"
                />
            </CollapsibleTrigger>
            <CollapsibleContent>
                <NavMain items={items} />
            </CollapsibleContent>
        </Collapsible>
    );
}
