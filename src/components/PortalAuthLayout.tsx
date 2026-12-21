import Image from "next/image";
import Link from "next/link";
import { useImperativeHandle, useRef, type ReactNode, type Ref } from "react";

type Props = {
  heading: string;
  description: string;
  children: ReactNode;
  flightRef?: Ref<() => Promise<void>>;
};

export default function PortalAuthLayout({ heading, description, children, flightRef }: Props) {
  const graduate = useRef<HTMLImageElement>(null);
  const card = useRef<HTMLElement>(null);

  useImperativeHandle(flightRef, () => async () => {
    const image = graduate.current;
    const panel = card.current;
    if (!image?.animate || !image.naturalWidth || !panel || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const start = image.getBoundingClientRect();
    const target = panel.getBoundingClientRect();
    const x = start.left + start.width / 2;
    const y = start.top + start.height / 2;
    const dx = target.left + target.width / 2 - x;
    const dy = target.top + target.height * 0.42 - y;
    const exit = window.innerWidth - x + start.width / 2;
    const frame = (offset: number, left: number, top: number, angle: number, scale: number) => ({
      offset,
      transform: `translate3d(${left}px, ${top}px, 0) rotate(${angle}deg) scale(${scale})`,
    });

    // On narrow screens the plane starts above the card, so swoop down before climbing.
    const path = start.bottom <= target.top
      ? [frame(0, 0, 0, 0, 1), frame(0.32, dx * 1.3, dy * 0.55, 14, 1.3),
         frame(0.58, dx, dy, -4, 1.55), frame(0.76, dx * 0.4, dy * 0.85, -18, 1.3)]
      : [frame(0, 0, 0, 0, 1), frame(0.15, -14, 12, 5, 0.97),
         frame(0.38, dx * 0.4, dy * 0.24, -6, 0.88), frame(0.65, dx, dy, -12, 0.72)];
    path.push(frame(1, exit, -y - start.height * 0.25, -24, 0.4));

    const flight = image.animate(path, { duration: 1050, easing: "ease-in", fill: "forwards" });
    // Cancelling a decorative animation must never block a successful sign-in.
    await flight.finished.catch(() => {});
  }, []);

  return (
    <main className="font-primary text-black">
      <div className="relative isolate flex min-h-dvh overflow-hidden bg-white">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[54%] bg-brand" />
        <div className="mx-auto grid w-full max-w-7xl content-center items-center gap-5 px-4 py-7 sm:px-10 md:grid-cols-2 md:gap-8 md:py-14 lg:gap-16 lg:px-20">
          <div className="mx-auto w-full max-w-md md:max-w-none">
            <Link href="/" className="inline-block">
              <Image src="/assets/images/logo.png" alt="Maatram Foundation" width={916} height={443} className="w-28 md:w-36" />
            </Link>
            <div className="mt-3 flex items-center justify-between gap-2 md:mt-8 md:block">
              <div>
                <p className="font-heading text-2xl font-bold tracking-tight sm:text-4xl lg:text-5xl">{heading}</p>
                <p className="mt-2 max-w-sm text-sm leading-relaxed md:text-base">
                  {description}
                </p>
              </div>
              <Image
                ref={graduate}
                src="/assets/images/portal-graduate.png"
                alt=""
                width={1536}
                height={1024}
                sizes="(min-width: 768px) 40vw, 30vw"
                loading="eager"
                className="pointer-events-none relative z-10 w-[32%] shrink-0 drop-shadow-xl md:mx-auto md:mt-7 md:w-full md:max-w-[30rem]"
              />
            </div>
          </div>
          <section ref={card} aria-labelledby="auth-title" className="mx-auto w-full max-w-md rounded-3xl bg-white px-5 py-8 shadow-[0_14px_50px_rgba(0,0,0,0.10)] sm:p-10 lg:rounded-[2rem] lg:py-12">
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
