import { Link } from 'react-router-dom';
import { ChevronRight, CheckCircle2, Award, Users, Factory, Calendar, ArrowRight } from 'lucide-react';
import { LinkButton } from '../components/ui/Button';
import { useSiteData } from '../context/SiteDataContext';
import { resolveApiUrl } from '../lib/api';

function IconOrFallback({
  iconUrl,
  Fallback,
  size = 32,
  className,
}: {
  iconUrl: string;
  Fallback: typeof Award;
  size?: number;
  className?: string;
}) {
  if (iconUrl) {
    return <img src={resolveApiUrl(iconUrl)} alt="" className={`${className ?? ''} object-contain`} style={{ width: size, height: size }} />;
  }
  return <Fallback size={size} className={className} />;
}

export default function AboutPage() {
  const { about: a, loading } = useSiteData();

  if (loading && !a) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex items-center justify-center text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!a) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex items-center justify-center text-gray-500 text-sm">
        Страница «О компании» пока не заполнена.
      </div>
    );
  }

  const hasHero =
    a.heroBadge.trim() ||
    a.heroTitleFirst.trim() ||
    a.heroTitleAccent.trim() ||
    a.heroText1.trim() ||
    a.heroText2.trim() ||
    a.heroText3.trim() ||
    a.heroStats.some((s) => s.value.trim() || s.label.trim());

  const values = a.values.filter((v) => v.title.trim());
  const hasValues = a.valuesTitle.trim() || a.valuesSubtitle.trim() || values.length > 0;

  const steps = a.steps.filter((s) => s.title.trim() || s.step.trim());
  const hasProcess = a.processTitle.trim() || a.processSubtitle.trim() || steps.length > 0;

  const certItems = a.certItems.filter((c) => c.trim());
  const hasCert = a.certTitle.trim() || a.certSubtitle.trim() || certItems.length > 0 || a.certButtonText.trim();

  // Слайды без imageUrl не рендерим — иначе получим 404 по /media/<uuid>.
  const slides = a.slides.filter((s) => s.imageUrl.trim());
  const hasPres = a.presTitle.trim() || a.presSubtitle.trim() || a.presBadge.trim() || slides.length > 0;

  const hasCta =
    a.ctaTitleFirst.trim() ||
    a.ctaTitleAccent.trim() ||
    a.ctaText.trim() ||
    a.ctaPrimaryButtonText.trim() ||
    a.ctaSecondaryButtonText.trim();

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="bg-gray-900 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-brand-400 transition-colors">Главная</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">{a.title || 'О компании'}</span>
          </nav>
        </div>
      </div>

      {/* Hero */}
      {hasHero && (
        <section className="relative bg-gray-900 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-12 items-start">
              <div>
                {a.heroBadge.trim() && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
                    <Factory size={14} />
                    {a.heroBadge}
                  </div>
                )}
                {(a.heroTitleFirst.trim() || a.heroTitleAccent.trim()) && (
                  <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
                    {a.heroTitleFirst}{' '}
                    {a.heroTitleAccent && <span className="text-brand-500">{a.heroTitleAccent}</span>}
                  </h1>
                )}
                {a.heroText1.trim() && <p className="text-gray-300 mb-4 leading-relaxed text-lg">{a.heroText1}</p>}
                {a.heroText2.trim() && <p className="text-gray-400 mb-4 leading-relaxed">{a.heroText2}</p>}
                {a.heroText3.trim() && <p className="text-gray-400 leading-relaxed">{a.heroText3}</p>}
              </div>

              {a.heroStats.some((s) => s.value.trim() || s.label.trim()) && (
                <div className="grid grid-cols-2 gap-4">
                  {a.heroStats
                    .filter((s) => s.value.trim() || s.label.trim())
                    .map((stat, i) => {
                      const Fallback = i === 0 ? Calendar : i === 1 ? Factory : i === 2 ? Users : Award;
                      const color = i === 0 ? 'text-brand-500' : i === 1 ? 'text-blue-400' : i === 2 ? 'text-green-400' : 'text-amber-400';
                      return (
                        <div key={i} className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 text-center hover:border-brand-500/30 transition-all duration-300">
                          <IconOrFallback iconUrl={stat.iconUrl} Fallback={Fallback} size={32} className={`mx-auto ${color} mb-3`} />
                          <div className="text-4xl font-bold text-white mb-1">{stat.value}</div>
                          <div className="text-sm text-gray-400">{stat.label}</div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Values */}
      {hasValues && (
        <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              {a.valuesTitle.trim() && <h2 className="text-3xl lg:text-4xl font-bold text-white mb-3">{a.valuesTitle}</h2>}
              {a.valuesSubtitle.trim() && <p className="text-gray-400 max-w-2xl mx-auto">{a.valuesSubtitle}</p>}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {values.map((v, i) => {
                const Fallback = i === 0 ? Award : i === 1 ? CheckCircle2 : i === 2 ? Users : Factory;
                const color = i === 0 ? 'text-brand-500' : i === 1 ? 'text-green-400' : i === 2 ? 'text-blue-400' : 'text-amber-400';
                return (
                  <div key={i} className="group bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-brand-500/30 hover:bg-white/10 transition-all duration-300">
                    <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                      <IconOrFallback iconUrl={v.iconUrl} Fallback={Fallback} size={32} className={color} />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">{v.title}</h3>
                    {v.desc.trim() && <p className="text-sm text-gray-400">{v.desc}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Production Process */}
      {hasProcess && (
        <section className="relative bg-gray-900 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              {a.processTitle.trim() && <h2 className="text-3xl lg:text-4xl font-bold text-white mb-3">{a.processTitle}</h2>}
              {a.processSubtitle.trim() && <p className="text-gray-400 max-w-2xl mx-auto">{a.processSubtitle}</p>}
            </div>
            <div className="space-y-4">
              {steps.map((item, i) => (
                <div key={i} className="group flex items-start gap-4 p-6 bg-white/5 border border-white/10 rounded-2xl hover:border-brand-500/30 hover:bg-white/10 transition-all duration-300">
                  <div className="w-14 h-14 bg-brand-500/10 border border-brand-500/20 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
                    <span className="text-brand-400 font-bold text-lg">{item.step}</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                    {item.desc.trim() && <p className="text-gray-400">{item.desc}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Certifications */}
      {hasCert && (
        <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-1/3 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              {a.certTitle.trim() && <h2 className="text-3xl lg:text-4xl font-bold text-white mb-3">{a.certTitle}</h2>}
              {a.certSubtitle.trim() && <p className="text-gray-400 max-w-2xl mx-auto">{a.certSubtitle}</p>}
            </div>
            {certItems.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {certItems.map((cert, i) => (
                  <div key={i} className="group flex items-center gap-3 p-5 bg-white/5 border border-white/10 rounded-2xl hover:border-green-500/30 hover:bg-white/10 transition-all duration-300">
                    <CheckCircle2 size={20} className="text-green-400 shrink-0 group-hover:scale-110 transition-transform duration-300" />
                    <span className="text-gray-300">{cert}</span>
                  </div>
                ))}
              </div>
            )}
            {a.certButtonText.trim() && (
              <div className="mt-8 text-center">
                <LinkButton
                  to={a.certButtonLink.trim() || '#'}
                  variant="outline"
                  size="md"
                  iconRight={<ArrowRight size={16} />}
                  className="border-white/20 text-white hover:bg-white/5 bg-transparent! hover:border-brand-500/50"
                >
                  {a.certButtonText}
                </LinkButton>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Corporate Presentation Gallery */}
      {hasPres && (
        <section className="relative bg-gray-900 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-1/4 left-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              {a.presBadge.trim() && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
                  <Award size={14} />
                  {a.presBadge}
                </div>
              )}
              {a.presTitle.trim() && <h2 className="text-3xl lg:text-4xl font-bold text-white mb-3">{a.presTitle}</h2>}
              {a.presSubtitle.trim() && <p className="text-gray-400 max-w-2xl mx-auto">{a.presSubtitle}</p>}
            </div>
            {slides.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {slides.map((image, i) => {
                  const src = resolveApiUrl(image.imageUrl);
                  return (
                    <a
                      key={i}
                      href={src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-brand-500/30 transition-all duration-300"
                    >
                      <div className="aspect-video bg-gray-800 overflow-hidden">
                        <img
                          src={src}
                          alt={image.alt || `Презентация компании - слайд ${i + 1}`}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                        <div className="text-white">
                          <div className="text-sm font-medium">Слайд {i + 1}</div>
                          <div className="text-xs text-gray-300">Нажмите для просмотра</div>
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* CTA */}
      {hasCta && (
        <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 right-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              {a.ctaTitleFirst}{' '}
              {a.ctaTitleAccent && <span className="text-brand-500">{a.ctaTitleAccent}</span>}
            </h2>
            {a.ctaText.trim() && <p className="text-gray-400 text-lg mb-8 max-w-2xl mx-auto">{a.ctaText}</p>}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {a.ctaPrimaryButtonText.trim() && (
                <LinkButton to={a.ctaPrimaryButtonLink.trim() || '/request'} variant="primary" size="lg" iconRight={<ArrowRight size={18} />}>
                  {a.ctaPrimaryButtonText}
                </LinkButton>
              )}
              {a.ctaSecondaryButtonText.trim() && (
                <LinkButton
                  to={a.ctaSecondaryButtonLink.trim() || '/contacts'}
                  variant="outline"
                  size="lg"
                  className="border-white/20 bg-transparent! text-white hover:bg-white/5 hover:border-brand-500/50"
                >
                  {a.ctaSecondaryButtonText}
                </LinkButton>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}