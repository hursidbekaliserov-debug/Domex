import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import HomeQuickCalc from "@/components/HomeQuickCalc";
import LeadForm from "@/components/LeadForm";
import PipelineChart from "@/components/PipelineChart";
import ProjectCard from "@/components/ProjectCard";
import { CardGridSkeleton, Container, SectionTitle } from "@/components/ui";
import { getProjects } from "@/lib/data";
import { NEW_DESIGN } from "@/lib/experiment";
import { CLASS_KEYS, QUALITY_KEYS, QUALITY_STYLE } from "@/lib/format";
import { getI18n } from "@/lib/i18n";
import { developerList, districtCounts, initials, pipeline, regionCounts, summarize } from "@/lib/stats";

const selectClass =
  "h-12 w-full rounded-xl border border-line bg-white px-3 text-[15px] font-medium text-ink focus:border-navy-900";

const TAB_KEYS = ["soon", "offer", "finance"];

function pickTab(projects, tab) {
  const building = projects.filter((p) => p.status === "building" && p.layouts.length > 0);
  const byDate = (a, b) => (a.completionKey ?? 1e9) - (b.completionKey ?? 1e9);
  if (tab === "offer") return building.filter((p) => p.specialOffer).sort(byDate).slice(0, 4);
  if (tab === "finance") {
    return building
      .filter((p) => p.mortgageRate != null || p.installment)
      .sort((a, b) => (b.mortgageRate != null) - (a.mortgageRate != null) || byDate(a, b))
      .slice(0, 4);
  }
  return building.sort(byDate).slice(0, 4);
}

async function HomeProjects({ searchParams, projects }) {
  const t = await getI18n();
  const { tab: raw } = await searchParams;
  const tab = TAB_KEYS.includes(raw) ? raw : "soon";
  const cards = pickTab(projects, tab);
  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label={t.d.home.tabsAria}>
        {TAB_KEYS.map((key) => (
          <Link
            key={key}
            href={key === "soon" ? t.href("/") : `${t.href("/")}?tab=${key}`}
            scroll={false}
            role="tab"
            aria-selected={key === tab}
            className="flex min-h-11 items-center rounded-xl border border-line bg-white px-4 text-sm font-semibold transition-colors hover:border-navy-900 aria-selected:border-navy-900 aria-selected:bg-navy-900 aria-selected:text-white"
          >
            {t.d.home.tabs[key]}
          </Link>
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((p) => (
          <ProjectCard key={p.slug} project={p} t={t} />
        ))}
      </div>
    </>
  );
}

export default async function HomePage({ searchParams }) {
  const t = await getI18n();
  const { d } = t;
  const h = d.home;
  const projects = await getProjects();
  const s = summarize(projects);
  const regions = regionCounts(projects);
  const allDistricts = districtCounts(projects);
  const tashkentDistricts = districtCounts(projects, "tashkent");
  const { bars, noYear } = pipeline(projects);
  const devs = developerList(projects).slice(0, 6);
  const megas = projects
    .filter((p) => p.kind === "megaproject" && p.status !== "completed" && p.apartments)
    .sort((a, b) => b.apartments - a.apartments)
    .slice(0, 3);
  const maxDistrict = tashkentDistricts[0]?.count ?? 1;
  const catalog = (query) => t.href(`/novostroyki?${query}`);

  const classStats = CLASS_KEYS.map((key) => {
    const items = projects.filter((p) => p.housingClass === key);
    const prices = items.map((p) => p.priceFrom).filter((v) => v != null && v > 0);
    const minPrice = prices.length ? Math.min(...prices) : null;
    return { key, count: items.length, minPrice };
  }).filter((c) => c.count > 0);

  const tiles = [
    { n: s.building, label: h.tiles.building, href: catalog("status=building"), accent: "text-amber-300" },
    { n: s.planned, label: h.tiles.planned, href: catalog("status=planned"), accent: "text-sky-300" },
    { n: s.completed, label: h.tiles.completed, href: catalog("status=completed"), accent: "text-emerald-300" },
    { n: s.installment, label: h.tiles.installment, href: catalog("status=building&installment=1"), accent: "text-white" },
    { n: s.mortgage, label: h.tiles.mortgage, href: catalog("status=building&mortgage=1"), accent: "text-white" },
    { n: s.offer, label: h.tiles.offer, href: catalog("status=building&offer=1"), accent: "text-amber-200" },
  ];

  const statuses = [
    ["building", d.status.building],
    ["planned", d.status.planned],
    ["completed", d.status.completed],
    ["", h.statusAll],
  ];

  return (
    <>
      {/* 1. Split Asymmetric Hero + Live Market Bento */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        {NEW_DESIGN ? (
          <>
            <Image
              src="/hero/home.webp"
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-[70%_center]"
            />
            <div className="absolute inset-0 bg-linear-to-r from-navy-950/95 via-navy-950/85 to-navy-950/65" aria-hidden="true" />
          </>
        ) : (
          <div className="absolute inset-0 bg-linear-to-br from-navy-950 via-navy-900 to-navy-800" aria-hidden="true" />
        )}

        <Container className="relative grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.25fr_0.75fr] lg:items-center lg:gap-10 lg:py-20">
          <div className="flex flex-col gap-5">
            <span className="self-start rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[13px] font-semibold backdrop-blur-sm">
              {h.badge(t.count(s.total, d.forms.project))}
            </span>
            <h1 className="font-display text-3xl font-semibold leading-tight sm:text-5xl sm:leading-[1.12]">
              {h.title}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-navy-200 sm:text-lg">{h.lead}</p>

            <form action={t.href("/novostroyki")} className="flex flex-col gap-4 rounded-2xl bg-white p-4 text-ink shadow-xl sm:p-5">
              <fieldset className="flex flex-wrap gap-2">
                <legend className="sr-only">{h.statusLegend}</legend>
                {statuses.map(([value, label]) => (
                  <label key={label} className="cursor-pointer">
                    <input type="radio" name="status" value={value} defaultChecked={value === "building"} className="peer sr-only" />
                    <span className="flex min-h-10 items-center rounded-xl border border-line px-3.5 text-sm font-semibold transition-colors peer-checked:border-navy-900 peer-checked:bg-navy-900 peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-cta">
                      {label}
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.75fr_0.8fr_auto] lg:items-end">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="hero-region" className="text-xs font-semibold text-muted">{h.region}</label>
                  <select id="hero-region" name="region" className={selectClass} defaultValue="">
                    <option value="">{h.allRegions}</option>
                    {regions.map((r) => (
                      <option key={r.slug} value={r.slug}>
                        {t.place(r)} · {r.count}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="hero-district" className="text-xs font-semibold text-muted">{h.district}</label>
                  <select id="hero-district" name="district" className={selectClass} defaultValue="">
                    <option value="">{h.anyDistrict}</option>
                    {regions.map((r) => (
                      <optgroup key={r.slug} label={t.place(r)}>
                        {allDistricts
                          .filter((x) => x.region === r.slug)
                          .map((x) => (
                            <option key={x.slug} value={x.slug}>
                              {t.place(x)} · {x.count}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="hero-rooms" className="text-xs font-semibold text-muted">{h.rooms}</label>
                  <select id="hero-rooms" name="rooms" className={selectClass} defaultValue="">
                    <option value="">{d.rooms.any}</option>
                    <option value="0">{d.rooms.studio}</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4+</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="hero-year" className="text-xs font-semibold text-muted">{h.year}</label>
                  <select id="hero-year" name="year" className={selectClass} defaultValue="">
                    <option value="">{h.anyYear}</option>
                    {bars.map((b) => (
                      <option key={b.label} value={b.label}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="h-12 rounded-xl bg-cta px-7 font-bold text-white transition-colors hover:bg-cta-hover">
                  {h.find}
                </button>
              </div>
              <Link href={t.href("/novostroyki")} className="self-start text-sm font-semibold text-navy-900 hover:underline">
                {h.allFilters}
              </Link>
            </form>
          </div>

          {/* Right Bento: Live Market Snapshot */}
          <aside className="flex flex-col gap-3 rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-navy-200">{h.marketPulse}</span>
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
            </div>
            <ul className="grid grid-cols-2 gap-2.5">
              {tiles.map((tile) => (
                <li key={tile.label}>
                  <Link
                    href={tile.href}
                    className="flex h-full flex-col justify-between gap-1 rounded-2xl border border-white/10 bg-navy-950/45 p-3.5 transition-colors hover:border-white/30 hover:bg-navy-950/70"
                  >
                    <span className={`font-display text-2xl font-semibold ${tile.accent}`}>{t.num(tile.n)}</span>
                    <span className="text-xs leading-snug text-navy-200">{tile.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </Container>
      </section>

      {/* 2. Housing Class Quick Explorer */}
      <Container className="pt-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <SectionTitle className="text-xl!">{h.classesTitle}</SectionTitle>
            <p className="mt-1 text-sm text-muted">{h.classesSub}</p>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {classStats.map((c) => (
            <li key={c.key}>
              <Link
                href={catalog(`cls=${c.key}`)}
                className="flex h-full flex-col justify-between gap-2 rounded-2xl border border-line bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-navy-900 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-base text-ink">{d.housingClass[c.key]}</strong>
                  <span className="rounded-lg bg-navy-100 px-2 py-0.5 text-xs font-bold text-navy-900">
                    {t.num(c.count)}
                  </span>
                </div>
                <span className="text-xs font-medium text-muted">
                  {c.minPrice ? `${h.fromPrice(t.mln(c.minPrice))} ${d.units.perM2}` : t.count(c.count, d.forms.project)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>

      {/* 3. Featured New Buildings */}
      <Container className="pt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <SectionTitle>{h.newBuildings}</SectionTitle>
          <Link href={catalog("status=building")} className="font-semibold text-navy-900 hover:underline">
            {h.seeAll(s.building)}
          </Link>
        </div>
        <Suspense fallback={<CardGridSkeleton />}>
          <HomeProjects searchParams={searchParams} projects={projects} />
        </Suspense>
      </Container>

      {/* 4. Interactive Split: Quick Mortgage Estimator + Tashkent District Prices */}
      <Container id="ceny" className="grid scroll-mt-24 gap-6 pt-14 lg:grid-cols-2">
        <HomeQuickCalc
          labels={{
            calcKicker: h.calcKicker,
            calcTitle: h.calcTitle,
            calcSub: h.calcSub,
            calcPrice: h.calcPrice,
            calcDown: h.calcDown,
            calcYears: h.calcYears,
            calcRate: h.calcRate,
            calcMonthly: h.calcMonthly,
            calcLoan: h.calcLoan,
            calcPerMonth: h.calcPerMonth,
            calcFullBtn: h.calcFullBtn,
            yearsLabels: {
              5: h.calcYearsUnit(5),
              10: h.calcYearsUnit(10),
              15: h.calcYearsUnit(15),
              20: h.calcYearsUnit(20),
            },
          }}
          locale={t.locale}
          ipotekaHref={t.href("/ipoteka")}
          mlnUnit={d.units.mln}
          currencyUnit={d.units.currency}
        />

        <div className="flex flex-col justify-between rounded-3xl border border-line bg-white p-6 sm:p-8">
          <div className="mb-4">
            <SectionTitle className="text-2xl!">{h.pricesTitle}</SectionTitle>
            <p className="mt-1 text-sm text-muted">{h.pricesSub}</p>
          </div>
          <ul className="divide-y divide-line">
            {tashkentDistricts.slice(0, 8).map((x) => (
              <li key={x.slug}>
                <Link
                  href={catalog(`region=tashkent&district=${x.slug}`)}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5 text-sm hover:text-navy-700"
                >
                  <span className="w-36 font-semibold sm:w-40">{t.place(x)}</span>
                  <span className="h-2 min-w-16 flex-1 rounded-full bg-canvas">
                    <span className="block h-2 rounded-full bg-navy-900" style={{ width: `${Math.round((x.count / maxDistrict) * 100)}%` }} />
                  </span>
                  <span className="w-20 text-right font-semibold">{t.num(x.count)}</span>
                  <span className="w-32 text-right text-xs text-muted">
                    {x.avgPrice ? `${t.mln(x.avgPrice)} ${d.units.perM2}` : d.noData}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={catalog("region=tashkent")} className="mt-4 self-start text-sm font-semibold text-navy-900 hover:underline">
            {h.seeAll(regions.find((r) => r.slug === "tashkent")?.count ?? s.total)}
          </Link>
        </div>
      </Container>

      {/* 5. Asymmetric Developers (2/3) + Big Announcements (1/3) */}
      <Container className="grid gap-6 pt-14 lg:grid-cols-[1.35fr_1fr]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SectionTitle>{h.developers}</SectionTitle>
            <Link href={t.href("/zastroyshchiki")} className="font-semibold text-navy-900 hover:underline">
              {h.allDevelopers(s.developers)}
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {devs.map((dev) => (
              <li key={dev.slug}>
                <Link
                  href={t.href(`/zastroyshchiki/${dev.slug}`)}
                  className="flex h-full items-center gap-3 rounded-2xl border border-line bg-white p-4 transition-shadow hover:shadow-md"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-100 text-sm font-bold text-navy-900">
                    {initials(dev.name)}
                  </span>
                  <span className="min-w-0">
                    <strong className="block truncate">{dev.name}</strong>
                    <span className="text-[13px] text-muted">
                      {t.count(dev.total, d.forms.project)} · {h.devBuilding(dev.building)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <SectionTitle className="text-xl!">{h.bigAnnouncements}</SectionTitle>
          {megas.map((m) => (
            <Link
              key={m.slug}
              href={t.href(`/zhk/${m.slug}`)}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 transition-shadow hover:shadow-md"
            >
              <span className="min-w-0 flex-1 basis-44">
                <strong className="block">{t.name(m)}</strong>
                <span className="text-[13px] text-muted">
                  {[m.floorsMax && d.upToFloors(m.floorsMax), t.usd(m.investmentUsd), m.landAreaHa && `${t.dec(m.landAreaHa)} ${d.units.ha}`]
                    .filter(Boolean)
                    .join(" · ") || t.place(m.region)}
                </span>
              </span>
              <span className="font-display text-base font-semibold text-planned-text">
                {t.num(m.apartments)} {d.units.apts}
              </span>
            </Link>
          ))}
          {noYear > 0 && <p className="text-sm text-muted">{h.noYear(t.count(noYear, d.forms.project))}</p>}
        </div>
      </Container>

      {/* 6. Full-width Market Forecast Banner */}
      <Container className="pt-14">
        <div className="grid items-center gap-6 rounded-3xl bg-navy-900 p-6 text-white sm:p-8 lg:grid-cols-[1.2fr_0.8fr]">
          <PipelineChart bars={bars} dark height={190} />
          <div className="flex flex-col gap-4">
            <p className="text-[13px] font-semibold uppercase tracking-wider text-navy-200">{h.forecastKicker}</p>
            <h2 className="font-display text-2xl font-semibold leading-tight">{h.forecastTitle}</h2>
            {noYear > 0 && <p className="text-sm text-navy-200">{h.noYear(t.count(noYear, d.forms.project))}</p>}
            <Link href={t.href("/budushchee")} className="flex min-h-11 items-center self-start rounded-xl bg-white px-5 text-sm font-bold text-navy-900 transition-colors hover:bg-navy-100">
              {h.forecastLink}
            </Link>
          </div>
        </div>
      </Container>

      {/* 7. Lead Form */}
      <Container id="podbor" className="scroll-mt-24 py-14">
        <div className="grid gap-6 rounded-3xl border border-line bg-white p-6 sm:p-10 md:grid-cols-2 md:items-center">
          <div className="flex flex-col gap-3">
            <SectionTitle className="text-2xl!">{h.pickTitle}</SectionTitle>
            <p className="max-w-lg leading-relaxed text-muted">{h.pickText}</p>
          </div>
          <LeadForm labels={d.lead} policyHref={t.href("/politika")} idPrefix="home-lead" />
        </div>
      </Container>

      {/* 8. Data Trust Section */}
      <section className="bg-navy-950 text-white">
        <Container className="flex flex-col gap-7 py-14">
          <div>
            <SectionTitle>{h.trustTitle}</SectionTitle>
            <p className="mt-3 max-w-3xl leading-relaxed text-navy-200">{h.trustText}</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {QUALITY_KEYS.map((key) => (
              <li key={key} className="flex flex-col gap-2.5 rounded-2xl border border-white/15 p-5">
                <span className={`self-start rounded-full px-3 py-1 text-[13px] font-bold ${QUALITY_STYLE[key]}`}>
                  {d.quality[key].label}
                </span>
                <span className="text-sm leading-relaxed text-navy-200">{d.quality[key].text}</span>
                <span className="mt-auto text-sm font-semibold">
                  {h.inDb(t.num(projects.filter((p) => p.quality === key).length))}
                </span>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
