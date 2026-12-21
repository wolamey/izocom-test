import { Link } from 'react-router-dom';
import { ChevronRight, FileText, Download, Phone, MapPin, Clock, Mail, ArrowRight, BookOpen, Shield, Wrench } from 'lucide-react';
import { LinkButton } from '../components/ui/Button';
import { useSiteData } from '../context/SiteDataContext';
import { resolveApiUrl } from '../lib/api';

const ICON_MAP: Record<string, typeof FileText> = {
  'file-text': FileText,
  'wrench': Wrench,
  'book-open': BookOpen,
  'shield': Shield,
};

function DocIcon({ url }: { url: string }) {
  if (url) {
    return <img src={resolveApiUrl(url)} alt="" className="w-6 h-6 object-contain" />;
  }
  return <FileText size={24} className="text-red-400" />;
}

function GroupIcon({ url }: { url: string }) {
  if (url) {
    return <img src={resolveApiUrl(url)} alt="" className="w-5 h-5 object-contain" />;
  }
  return <Shield size={20} className="text-brand-400" />;
}

export default function StandardsPage() {
  const { standards: s, loading } = useSiteData();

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

  const documents = s.documents.filter((d) => d.title.trim() || d.url.trim());
  const hasDocs = s.docsTitle.trim() || s.docsSubtitle.trim() || documents.length > 0;

  const groups = s.groups.filter((g) => g.category.trim() || g.items.some((i) => i.trim()));
  const hasGroups = s.groupsTitle.trim() || s.groupsSubtitle.trim() || groups.length > 0;

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="bg-gray-900 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-brand-400 transition-colors">Главная</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Нормативные документы</span>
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
                  <Shield size={14} />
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

      {/* Documents */}
      {hasDocs && (
        <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {(s.docsTitle.trim() || s.docsSubtitle.trim()) && (
              <div className="text-center mb-12">
                {s.docsTitle.trim() && <h2 className="text-3xl lg:text-4xl font-bold text-white mb-3">{s.docsTitle}</h2>}
                {s.docsSubtitle.trim() && <p className="text-gray-400 max-w-2xl mx-auto">{s.docsSubtitle}</p>}
              </div>
            )}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {documents.map((doc, i) => (
                <a
          key={i}
  href={resolveApiUrl(doc.url) || '#'}
  download={doc.title || undefined}
                  className="group bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-brand-500/30 hover:bg-white/10 transition-all duration-300"
                >
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
                      <DocIcon url={doc.iconUrl} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-white group-hover:text-brand-400 transition-colors mb-2 line-clamp-3">
                        {doc.title}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        {doc.format.trim() && <span className="px-2 py-0.5 bg-brand-500/10 text-brand-400 rounded-full">{doc.format}</span>}
                        {doc.size.trim() && <span>{doc.size}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-brand-400 font-medium group-hover:gap-3 transition-all">
                    <Download size={16} />
                    Скачать
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Standards groups */}
      {hasGroups && (
        <section className="relative bg-gray-900 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {(s.groupsTitle.trim() || s.groupsSubtitle.trim()) && (
              <div className="text-center mb-12">
                {s.groupsTitle.trim() && <h2 className="text-3xl lg:text-4xl font-bold text-white mb-3">{s.groupsTitle}</h2>}
                {s.groupsSubtitle.trim() && <p className="text-gray-400 max-w-2xl mx-auto">{s.groupsSubtitle}</p>}
              </div>
            )}
            <div className="grid lg:grid-cols-3 gap-6">
              {groups.map((group, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-brand-500/30 transition-all duration-300">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center shrink-0">
                      <GroupIcon url={group.iconUrl} />
                    </div>
                    <h3 className="text-xl font-bold text-white">{group.category}</h3>
                  </div>
                  <ul className="space-y-3">
                    {group.items.filter((item) => item.trim()).map((item, j) => (
                      <li key={j} className="flex items-start gap-3">
                        <div className="w-1.5 h-1.5 bg-brand-500 rounded-full shrink-0 mt-2" />
                        <span className="text-sm text-gray-300 leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Contact Section — статический (не из API) */}
      <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/3 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 lg:p-12 border border-white/10">
            <div className="grid lg:grid-cols-2 gap-8">
              <div>
                <h2 className="text-3xl font-bold text-white mb-6">Контактная информация</h2>
                <p className="text-gray-400 mb-8">
                  Свяжитесь с нами для получения консультаций по нормативным документам и технической поддержке
                </p>
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-brand-500/10 rounded-xl flex items-center justify-center shrink-0">
                      <Phone size={20} className="text-brand-400" />
                    </div>
                    <div>
                      <div className="text-sm text-gray-400 mb-1">Телефоны отдела продаж</div>
                      <div className="text-white font-medium">+375 (17) 3978701(02), 2639444, 2639555</div>
                      <div className="text-white font-medium">+375 (29) 3090964, 3527126, 3090559</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center shrink-0">
                      <MapPin size={20} className="text-blue-400" />
                    </div>
                    <div>
                      <div className="text-sm text-gray-400 mb-1">Адрес</div>
                      <div className="text-white font-medium">г. Минск</div>
                      <div className="text-gray-300">пр-т. Газеты "Правда", д. 9, оф 5Н</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center shrink-0">
                      <Mail size={20} className="text-green-400" />
                    </div>
                    <div>
                      <div className="text-sm text-gray-400 mb-1">Email</div>
                      <a href="mailto:minsk@izocom.by" className="text-white font-medium hover:text-brand-400 transition-colors">
                        minsk@izocom.by
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-amber-500/10 rounded-xl flex items-center justify-center shrink-0">
                      <Clock size={20} className="text-amber-400" />
                    </div>
                    <div>
                      <div className="text-sm text-gray-400 mb-1">Время работы</div>
                      <div className="text-white font-medium">Мы на связи!</div>
                      <div className="text-gray-300">По будням с 8:30 до 17:30</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center">
                <div className="w-full">
                  <h3 className="text-2xl font-bold text-white mb-4">Нужна помощь?</h3>
                  <p className="text-gray-400 mb-6">
                    Наши специалисты помогут подобрать необходимую документацию и ответят на все вопросы по нормативным требованиям
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <LinkButton to="/request" variant="primary" size="lg" iconRight={<ArrowRight size={18} />}>
                      Запросить консультацию
                    </LinkButton>
                    <LinkButton to="/contacts" variant="outline" size="lg" className="border-white/20 bg-transparent! text-white hover:bg-white/5 hover:border-brand-500/50">
                      Все контакты
                    </LinkButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}