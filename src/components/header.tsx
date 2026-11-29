import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MobileNav } from "@/components/mobile-nav";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { navLinks, siteConfig } from "@/lib/site-config";

export async function Header() {
  const t = await getTranslations("nav");
  const [clientLoginLink, blogLink, academyLink] = navLinks;

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/92 backdrop-blur-sm">
      <div className="mx-auto flex h-[76px] max-w-[1080px] items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/athenable-logo.png"
              alt={siteConfig.name}
              width={30}
              height={30}
              priority
            />
            <span className="font-display text-[17px] font-bold tracking-wide text-navy">
              {siteConfig.name.toUpperCase()}
            </span>
          </Link>

          <Link
            href={clientLoginLink.href}
            className="hidden text-[14px] font-semibold text-navy hover:text-blue md:block"
          >
            {t(clientLoginLink.key)}
          </Link>

          <div className="hidden md:block">
            <LocaleSwitcher />
          </div>
        </div>

        <nav className="hidden items-center gap-8 md:flex">
          <Link href={blogLink.href} className="text-[15px] font-medium text-ink hover:text-blue">
            {t(blogLink.key)}
          </Link>
          <Link
            href={academyLink.href}
            className="text-[15px] font-medium text-ink hover:text-blue"
          >
            {t(academyLink.key)}
          </Link>
        </nav>

        <div className="md:hidden">
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
