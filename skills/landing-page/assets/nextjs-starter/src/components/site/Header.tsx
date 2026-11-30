import Image from 'next/image';
import Link from 'next/link';
import { site } from '@/content/site';

export default function Header() {
  return (
    <header data-section="header" className="border-b border-muted/20 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" aria-label={`${site.name} home`}>
          <Image src="/images/logo.svg" alt={site.name} width={160} height={40} priority />
        </Link>
        <a href={site.phoneHref} className="rounded-md bg-brand px-4 py-2 font-semibold text-brand-ink">
          Call {site.phone}
        </a>
      </div>
    </header>
  );
}
