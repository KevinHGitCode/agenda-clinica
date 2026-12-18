import AppLogoIcon from '@/components/app-logo-icon';
import Wordmark from '@/components/wordmark';

export default function AppLogo() {
    return (
        <>
            {/* Menú plegado: solo la A. */}
            <AppLogoIcon className="hidden size-7! shrink-0 fill-current text-sidebar-primary group-data-[collapsible=icon]:block" />
            <Wordmark className="text-3xl group-data-[collapsible=icon]:hidden [&_svg]:text-sidebar-primary" />
        </>
    );
}
