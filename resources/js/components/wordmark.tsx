import AppLogoIcon from '@/components/app-logo-icon';
import { cn } from '@/lib/utils';

// El dibujo de la A es la inicial: juntos se lee "Amis". El tamaño sale del texto (text-*).
export default function Wordmark({ className }: { className?: string }) {
    return (
        <span
            role="img"
            aria-label="Amis"
            className={cn(
                'inline-flex items-end font-brand leading-none font-bold',
                className,
            )}
        >
            <AppLogoIcon
                aria-hidden="true"
                className="h-[1.15em] w-auto fill-current text-primary"
            />
            <span aria-hidden="true" className="-ml-[0.12em]">
                mis
            </span>
        </span>
    );
}
