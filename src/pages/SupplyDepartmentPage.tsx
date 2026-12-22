import { Link } from 'react-router-dom';
import { ChevronRight, Phone, Mail, Clock, MessageSquare, Package, Users, ArrowRight } from 'lucide-react';
import { LinkButton } from '../components/ui/Button';
import RequestForm from '../components/RequestForm';
import { useSiteData } from '../context/SiteDataContext';

export default function SupplyDepartmentPage() {
  const { supply: s, loading } = useSiteData();

  if (loading && !s) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex items-center justify-center text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }
  if (!s) return null;

  const hasHero =
    s.heroBadge.trim() || s.heroTitleFirst.trim() || s.heroTitleAccent.trim() ||
    s.heroText1.trim() || s.heroText2.trim();

  const hasContacts =
    s.phone.trim() || s.email1.trim() || s.email2.trim() || s.skype1.trim() || s.skype2.trim() || s.contactsTitle.trim();
  const hasSchedule =
    s.schedule.some((x) => x.days.trim() || x.time.trim()) ||
    s.helpTitle.trim() || s.helpText.trim() ||
    s.scheduleStats.some((x) => x.value.trim() || x.label.trim());
  const hasCta =
    s.ctaTitle.trim() || s.ctaText.trim() || s.ctaBadge.trim() ||
    s.ctaStats.some((x) => x.value.trim() || x.label.trim());

  const scheduleItems = s.schedule.filter((x) => x.days.trim() || x.time.trim());
  const scheduleStats = s.scheduleStats.filter((x) => x.value.trim() || x.label.trim());
  const ctaStats = s.ctaStats.filter((x) => x.value.trim() || x.label.trim());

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
            <span className="text-white font-medium">Отдел снабжения</span>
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
              {s.heroBadge.trim() && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
                  <Package size={14} />
                  {s.heroBadge}
                </div>
              )}
              {(s.heroTitleFirst.trim() || s.heroTitleAccent.trim()) && (
                <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
                  {s.heroTitleFirst}{' '}
                  {s.heroTitleAccent && <span className="text-brand-500">{s.heroTitleAccent}</span>}
                </h1>
              )}
              {s.heroText1.trim() && <p className="text-gray-300 mb-4 leading-relaxed text-lg whitespace-pre-line">{s.heroText1}</p>}
              {s.heroText2.trim() && <p className="text-gray-400 leading-relaxed whitespace-pre-line">{s.heroText2}</p>}
            </div>
          </div>
        </section>
      )}

      {/* Contacts + Form */}
      <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Contact Info */}
            {hasContacts && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-8 hover:border-brand-500/30 transition-all duration-300">
                <h2 className="text-2xl font-bold text-white mb-8">{s.contactsTitle || 'Контактная информация'}</h2>
                <div className="space-y-6">
                  {s.phone.trim() && (
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-brand-500/10 rounded-xl flex items-center justify-center shrink-0">
                        <Phone size={20} className="text-brand-400" />
                      </div>
                      <div className="flex-1">
                        <div className="text-sm text-gray-400 mb-1">{s.phoneLabel || 'Телефон'}</div>
                        <a href={`tel:${s.phone.replace(/[^+\d]/g, '')}`} className="text-white font-medium hover:text-brand-400 transition-colors text-lg block mb-2">
                          {s.phone}
                        </a>
                        <div className="flex flex-wrap gap-2">
                          <span className="px-2 py-1 bg-green-500/10 text-green-400 text-xs rounded-full border border-green-500/20">Viber</span>
                          <span className="px-2 py-1 bg-green-500/10 text-green-400 text-xs rounded-full border border-green-500/20">WhatsApp</span>
                          <span className="px-2 py-1 bg-blue-500/10 text-blue-400 text-xs rounded-full border border-blue-500/20">Telegram</span>
                        </div>
                      </div>
                    </div>
                  )}
                  {(s.email1.trim() || s.email2.trim()) && (
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center shrink-0">
                        <Mail size={20} className="text-blue-400" />
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-1">Email</div>
                        {s.email1.trim() && (
                          <a href={`mailto:${s.email1}`} className="text-white font-medium hover:text-brand-400 transition-colors text-lg block">{s.email1}</a>
                        )}
                        {s.email2.trim() && (
                          <a href={`mailto:${s.email2}`} className="text-white font-medium hover:text-brand-400 transition-colors text-lg block">{s.email2}</a>
                        )}
                      </div>
                    </div>
                  )}
                  {(s.skype1.trim() || s.skype2.trim()) && (
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center shrink-0">
                        <MessageSquare size={20} className="text-blue-400" />
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-1">Skype</div>
                        {s.skype1.trim() && <div className="text-white font-medium text-lg">{s.skype1}</div>}
                        {s.skype2.trim() && <div className="text-white font-medium text-lg">{s.skype2}</div>}
                      </div>
                    </div>
                  )}
                  {(s.hoursTitle.trim() || s.hoursText.trim()) && (
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center shrink-0">
                        <Clock size={20} className="text-green-400" />
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-1">{s.hoursTitle || 'Режим работы'}</div>
                        {s.hoursText.split('\n').map((line, i) => (
                          <div key={i} className={i === 0 ? 'text-white font-medium' : 'text-gray-300'}>{line}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {(s.quickPhoneText.trim() || s.quickEmailText.trim()) && (
                  <div className="mt-8 pt-8 border-t border-white/10">
                    {s.quickTitle.trim() && <h3 className="text-lg font-semibold text-white mb-4">{s.quickTitle}</h3>}
                    <div className="flex flex-col sm:flex-row gap-3">
                      {s.quickPhoneText.trim() && s.phone.trim() && (
                        <a href={`tel:${s.phone.replace(/[^+\d]/g, '')}`} className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-lg transition-colors">
                          <Phone size={18} />
                          {s.quickPhoneText}
                        </a>
                      )}
                     
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Form */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 hover:border-brand-500/30 transition-all duration-300">
              <h2 className="text-2xl font-bold text-white mb-2">Ваше сообщение</h2>
              <p className="text-gray-400 mb-6">Заполните форму, и мы свяжемся с вами в ближайшее время</p>
              <RequestForm mode="contact" />
            </div>
          </div>
        </div>
      </section>

      {/* Schedule + Help */}
      {hasSchedule && (
        <section className="relative bg-gray-900 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-3 gap-8">
              {scheduleItems.length > 0 && (
                <div className="bg-white/5 border border-white/10 rounded-2xl p-8 hover:border-brand-500/30 transition-all duration-300">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-brand-500/10 rounded-xl flex items-center justify-center">
                      <Clock size={24} className="text-brand-400" />
                    </div>
                    <h3 className="text-xl font-bold text-white">{s.scheduleTitle || 'Режим работы'}</h3>
                  </div>
                  <div className="space-y-4">
                    {scheduleItems.map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                        <div>
                          <div className="text-sm text-gray-400">{item.days}</div>
                          <div className={`font-semibold text-lg ${item.active ? 'text-white' : 'text-gray-500'}`}>{item.time}</div>
                        </div>
                        <div className={`w-2 h-2 rounded-full ${item.active ? 'bg-green-400 animate-pulse' : 'bg-gray-600'}`} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {(s.helpTitle.trim() || s.helpText.trim() || scheduleStats.length > 0) && (
                <div className={`${scheduleItems.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'} bg-gradient-to-br from-brand-600/10 to-brand-600/5 border border-brand-500/20 rounded-2xl p-8`}>
                  {(s.helpTitle.trim() || s.helpText.trim()) && (
                    <div className="flex items-start gap-4 mb-6">
                      <div className="w-14 h-14 bg-brand-500/20 rounded-xl flex items-center justify-center shrink-0">
                        <Users size={28} className="text-brand-400" />
                      </div>
                      <div>
                        {s.helpTitle.trim() && <h3 className="text-2xl font-bold text-white mb-2">{s.helpTitle}</h3>}
                        {s.helpText.trim() && <p className="text-gray-300 leading-relaxed whitespace-pre-line">{s.helpText}</p>}
                      </div>
                    </div>
                  )}
                  {scheduleStats.length > 0 && (
                    <div className="grid sm:grid-cols-3 gap-4 mt-6">
                      {scheduleStats.map((st, i) => (
                        <div key={i} className="bg-white/5 rounded-xl p-4 text-center">
                          <div className="text-3xl font-bold text-brand-400 mb-1">{st.value}</div>
                          <div className="text-sm text-gray-400">{st.label}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* CTA / снабжение */}
      {hasCta && (
        <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-1/3 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 lg:p-12">
              <div className="grid lg:grid-cols-2 gap-8 items-center">
                <div>
                  {s.ctaBadge.trim() && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
                      <Package size={14} />
                      {s.ctaBadge}
                    </div>
                  )}
                  {s.ctaTitle.trim() && <h2 className="text-3xl font-bold text-white mb-4">{s.ctaTitle}</h2>}
                  {s.ctaText.trim() && <p className="text-gray-400 mb-6 leading-relaxed whitespace-pre-line">{s.ctaText}</p>}
                  {s.ctaButtonText.trim() && (
                    <LinkButton to={s.ctaButtonLink.trim() || '/products'} variant="primary" size="lg" iconRight={<ArrowRight size={18} />}>
                      {s.ctaButtonText}
                    </LinkButton>
                  )}
                </div>
                {ctaStats.length > 0 && (
                  <div className="grid grid-cols-2 gap-4">
                    {ctaStats.map((st, i) => (
                      <div key={i} className="bg-white/5 rounded-xl p-6 text-center">
                        <div className="text-4xl font-bold text-white mb-2">{st.value}</div>
                        <div className="text-sm text-gray-400">{st.label}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}