import Image from 'next/image';
import { site } from '@/content/site';

// The agency badge sits in the bottom bar on every site, from site.ts (hidden only on the client's recorded request).
export default function Footer() {
  const badge = site.agencyBadge;
  return (
    <footer data-section="footer" className="bg-ink text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm">
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
        {!badge.hide && (
          <a href={badge.href} rel="noopener" target="_blank">
            <Image src={badge.image} alt={badge.alt} width={120} height={24} />
          </a>
        )}
      </div>
    </footer>
  );
}
