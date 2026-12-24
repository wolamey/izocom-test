import { Link } from 'react-router-dom';
import { ChevronRight, Phone, Mail, Globe, MapPin, ExternalLink } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { resolveApiUrl } from '../lib/api';

export default function DealersPage() {
  const { dealers, dealersPage: d, loading } = useSiteData();

  if (loading && (!d || dealers.length === 0)) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex items-center justify-center text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }
  if (!d) return null;

  const hasHero =
    d.heroBadge.trim() || d.heroTitleFirst.trim() || d.heroTitleAccent.trim() ||
    d.heroText1.trim() || d.heroText2.trim();
  const stats = d.stats.filter((s) => s.value.trim() || s.label.trim());
  const hasCta =
    d.ctaTitleFirst.trim() || d.ctaTitleAccent.trim() || d.ctaText.trim() ||
    d.ctaPrimaryButtonText.trim() || d.ctaSecondaryButtonText.trim();

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="bg-gray-900 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-brand-400 transition-colors">Главная</Link>
            <ChevronRight size={14} />
            <Link to="/contacts" className="hover:text-brand-400 transition-colors">Контакты</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Наши дилеры</span>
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
            <div className="max-w-3xl">
              {d.heroBadge.trim() && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
                  <Globe size={14} />
                  {d.heroBadge}
                </div>
              )}
              {(d.heroTitleFirst.trim() || d.heroTitleAccent.trim()) && (
                <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
                  {d.heroTitleFirst}{' '}
                  {d.heroTitleAccent && <span className="text-brand-500">{d.heroTitleAccent}</span>}
                </h1>
              )}
              {d.heroText1.trim() && <p className="text-gray-300 mb-4 leading-relaxed text-lg whitespace-pre-line">{d.heroText1}</p>}
              {d.heroText2.trim() && <p className="text-gray-400 leading-relaxed whitespace-pre-line">{d.heroText2}</p>}
            </div>

            {stats.length > 0 && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-12">
                {stats.map((s, i) => (
                  <div key={i} className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 text-center hover:border-brand-500/30 transition-all duration-300">
                    <div className="text-4xl font-bold text-white mb-2">{s.value}</div>
                    <div className="text-sm text-gray-400">{s.label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Dealers Grid */}
      <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-6">
            {dealers.map((dealer) => {
              const contacts = (dealer.contacts ?? {}) as Record<string, unknown>;
              const phone = typeof contacts.phone === 'string' ? contacts.phone : '';
              const phone2 = typeof contacts.phone2 === 'string' ? contacts.phone2 : '';
              const mobile = typeof contacts.mobile === 'string' ? contacts.mobile : '';
              const email = typeof contacts.email === 'string' ? contacts.email : '';
              const logoUrl = dealer.logo_url || '';
              return (
                <div key={dealer.id} className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-brand-500/30 transition-all duration-300">
                  <div className="flex items-start gap-4 mb-4">
                    {logoUrl && (
                      <div className="w-20 h-20 bg-white rounded-xl p-2 flex items-center justify-center shrink-0">
                        <img src={resolveApiUrl(logoUrl)} alt={dealer.name} className="max-w-full max-h-full object-contain" loading="lazy" />
                      </div>
                    )}
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-white mb-2">{dealer.name}</h3>
                      {dealer.description && <p className="text-sm text-gray-400">{dealer.description}</p>}
                    </div>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-white/10">
                    {phone && (
                      <div className="flex items-center gap-3">
                        <Phone size={16} className="text-brand-400 shrink-0" />
                        <a href={`tel:${phone.replace(/\s/g, '')}`} className="text-gray-300 hover:text-brand-400 transition-colors">{phone}</a>
                      </div>
                    )}
                    {phone2 && (
                      <div className="flex items-center gap-3">
                        <Phone size={16} className="text-brand-400 shrink-0" />
                        <a href={`tel:${phone2.replace(/\s/g, '')}`} className="text-gray-300 hover:text-brand-400 transition-colors">{phone2}</a>
                      </div>
                    )}
                    {mobile && (
                      <div className="flex items-center gap-3">
                        <Phone size={16} className="text-brand-400 shrink-0" />
                        <span className="text-gray-300">{mobile}</span>
                      </div>
                    )}
                    {email && (
                      <div className="flex items-center gap-3">
                        <Mail size={16} className="text-brand-400 shrink-0" />
                        <a href={`mailto:${email}`} className="text-gray-300 hover:text-brand-400 transition-colors">{email}</a>
                      </div>
                    )}
                    {dealer.website && (
                      <div className="flex items-center gap-3">
                        <Globe size={16} className="text-brand-400 shrink-0" />
                        <a href={dealer.website} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-brand-400 transition-colors flex items-center gap-1">
                          {dealer.website.replace(/^https?:\/\//, '')}
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    )}
                    {dealer.address && (
                      <div className="flex items-start gap-3">
                        <MapPin size={16} className="text-brand-400 shrink-0 mt-0.5" />
                        <span className="text-sm text-gray-400">{dealer.address}</span>
                      </div>
                    )}
                  </div>

                  {dealer.website && (
                    <a href={dealer.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors">
                      Перейти на сайт
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      {hasCta && (
        <section className="relative bg-gray-900 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 right-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            {(d.ctaTitleFirst.trim() || d.ctaTitleAccent.trim()) && (
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
                {d.ctaTitleFirst}{' '}
                {d.ctaTitleAccent && <span className="text-brand-500">{d.ctaTitleAccent}</span>}
              </h2>
            )}
            {d.ctaText.trim() && <p className="text-gray-400 text-lg mb-8 max-w-2xl mx-auto whitespace-pre-line">{d.ctaText}</p>}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {d.ctaPrimaryButtonText.trim() && (
                <Link
                  to={d.ctaPrimaryButtonLink.trim() || '/contacts/sales'}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-lg transition-colors"
                >
                  {d.ctaPrimaryButtonText}
                </Link>
              )}
              {d.ctaSecondaryButtonText.trim() && (
                <Link
                  to={d.ctaSecondaryButtonLink.trim() || '/products'}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white/5 border border-white/10 hover:bg-white/10 hover:border-brand-500/30 text-white font-medium rounded-lg transition-all duration-300"
                >
                  {d.ctaSecondaryButtonText}
                </Link>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}