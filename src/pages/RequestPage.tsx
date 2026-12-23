import { Link } from 'react-router-dom';
import { ChevronRight, CheckCircle2, Clock, FileText, Headphones, Phone, Mail, Zap } from 'lucide-react';
import RequestForm from '../components/RequestForm';
import { useSiteData } from '../context/SiteDataContext';
import { resolveApiUrl } from '../lib/api';

export default function RequestPage() {
  const { request: r, loading } = useSiteData();

  if (loading && !r) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex items-center justify-center text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }
  if (!r) return null;

  const hasHero =
    r.heroBadge.trim() || r.heroTitleFirst.trim() || r.heroTitleAccent.trim() || r.heroText.trim();

  const benefits = r.benefits.filter((b) => b.text.trim() || b.iconUrl.trim());
  const hasBenefits = r.benefitsTitle.trim() || benefits.length > 0;

  const hasContact =
    r.contactTitle.trim() || r.contactPhone.trim() || r.contactEmail.trim() || r.contactText.trim();
  const hasFaq = r.faqTitle.trim() || r.faq.some((f) => f.question.trim() || f.answer.trim());
  const faqItems = r.faq.filter((f) => f.question.trim() || f.answer.trim());

  const hasCta =
    r.ctaTitleFirst.trim() || r.ctaTitleAccent.trim() || r.ctaText.trim() ||
    r.ctaPrimaryButtonText.trim() || r.ctaSecondaryButtonText.trim();

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="bg-gray-900 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-brand-400 transition-colors">Главная</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Запрос расчёта</span>
          </nav>
        </div>
      </div>

      {/* Hero */}
      {hasHero && (
        <section className="relative bg-gray-900 py-12 sm:py-16 lg:py-20 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              {r.heroBadge.trim() && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs sm:text-sm font-medium rounded-full mb-4">
                  <Zap size={14} />
                  {r.heroBadge}
                </div>
              )}
              {(r.heroTitleFirst.trim() || r.heroTitleAccent.trim()) && (
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4 sm:mb-6 leading-tight">
                  {r.heroTitleFirst}{' '}
                  {r.heroTitleAccent && <span className="text-brand-500">{r.heroTitleAccent}</span>}
                </h1>
              )}
              {r.heroText.trim() && (
                <p className="text-sm sm:text-base lg:text-lg text-gray-400 whitespace-pre-line">{r.heroText}</p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Main Content */}
      <section className="relative bg-gray-800 py-12 sm:py-16 lg:py-20 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-3 gap-6 sm:gap-8 lg:gap-12">
            {/* Form */}
            <div className="lg:col-span-2">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 lg:p-8 hover:border-brand-500/30 transition-all duration-300">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-brand-500/10 rounded-xl flex items-center justify-center">
                    <FileText size={20} className="text-brand-400" />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">Форма заявки</h2>
                </div>
                <RequestForm />
              </div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-28 space-y-4 sm:space-y-6">
                {/* Benefits */}
                {hasBenefits && (
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 hover:border-brand-500/30 transition-all duration-300">
                    {r.benefitsTitle.trim() && (
                      <h3 className="text-lg sm:text-xl font-bold text-white mb-4 sm:mb-5">{r.benefitsTitle}</h3>
                    )}
                    <div className="space-y-3 sm:space-y-4">
                      {benefits.map((b, i) => (
                        <div key={i} className="flex items-start gap-3 group">
                          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-brand-500/10 border border-brand-500/20 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300 overflow-hidden">
                            {b.iconUrl ? (
                              <img src={resolveApiUrl(b.iconUrl)} alt="" className="w-5 h-5 object-contain" />
                            ) : (
                              <CheckCircle2 size={18} className="text-brand-400" />
                            )}
                          </div>
                          <div className="flex-1 pt-1.5">
                            <span className="text-xs sm:text-sm text-gray-300">{b.text}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Contact */}
                {hasContact && (
                  <div className="bg-gradient-to-br from-brand-600/10 to-brand-600/5 border border-brand-500/20 rounded-2xl p-5 sm:p-6">
                    <div className="flex items-center gap-2 mb-3 sm:mb-4">
                      <Phone size={18} className="text-brand-400" />
                      <h3 className="text-lg sm:text-xl font-bold text-white">{r.contactTitle || 'Или позвоните'}</h3>
                    </div>
                    {r.contactText.trim() && (
                      <p className="text-xs sm:text-sm text-gray-400 mb-3 sm:mb-4 whitespace-pre-line">{r.contactText}</p>
                    )}
                    {r.contactPhone.trim() && (
                      <a href={`tel:${r.contactPhone.replace(/[^+\d]/g, '')}`} className="inline-flex items-center gap-2 text-brand-400 font-semibold text-lg sm:text-xl hover:text-brand-300 transition-colors mb-2">
                        <Phone size={18} />
                        {r.contactPhone}
                      </a>
                    )}
                    {r.contactEmail.trim() && (
                      <p className="text-xs text-gray-400 mt-3">
                        или напишите на{' '}
                        <a href={`mailto:${r.contactEmail}`} className="text-brand-400 hover:text-brand-300 transition-colors">
                          {r.contactEmail}
                        </a>
                      </p>
                    )}
                    {r.contactHours.trim() && (
                      <p className="text-xs text-gray-500 mt-2">{r.contactHours}</p>
                    )}
                  </div>
                )}

                {/* FAQ */}
                {hasFaq && (
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 hover:border-brand-500/30 transition-all duration-300">
                    {r.faqTitle.trim() && (
                      <h3 className="text-lg sm:text-xl font-bold text-white mb-4 sm:mb-5">{r.faqTitle}</h3>
                    )}
                    <div className="space-y-4 sm:space-y-5">
                      {faqItems.map((f, i) => (
                        <div key={i} className={i > 0 ? 'border-t border-white/5 pt-4 sm:pt-5 group' : 'group'}>
                          {f.question.trim() && (
                            <h4 className="text-sm sm:text-base font-semibold text-white mb-1.5 sm:mb-2 group-hover:text-brand-400 transition-colors">
                              {f.question}
                            </h4>
                          )}
                          {f.answer.trim() && (
                            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">{f.answer}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      {hasCta && (
        <section className="relative bg-gray-900 py-12 sm:py-16 lg:py-20 overflow-hidden border-t border-white/5">
          <div className="absolute inset-0">
            <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            {(r.ctaTitleFirst.trim() || r.ctaTitleAccent.trim()) && (
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
                {r.ctaTitleFirst}{' '}
                {r.ctaTitleAccent && <span className="text-brand-500">{r.ctaTitleAccent}</span>}
              </h2>
            )}
            {r.ctaText.trim() && (
              <p className="text-sm sm:text-base text-gray-400 mb-6 sm:mb-8 max-w-2xl mx-auto whitespace-pre-line">{r.ctaText}</p>
            )}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
              {r.ctaPrimaryButtonText.trim() && (
                <a
                  href={r.ctaPrimaryButtonLink.trim() || '#'}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-lg transition-colors"
                >
                  <Phone size={18} />
                  {r.ctaPrimaryButtonText}
                </a>
              )}
             
            </div>
          </div>
        </section>
      )}
    </div>
  );
}