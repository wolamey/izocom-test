import { Link } from 'react-router-dom';
import { useSiteData } from '../context/SiteDataContext';
import type { PublicDealer, PublicProductListItem } from '../lib/api';
import { resolveApiUrl } from '../lib/api';
import { ArrowRight, Shield, Clock, Truck, Award, Factory, Zap, ThermometerSun, CheckCircle2, Sparkles, Layers, ChevronDown, MapPin, Phone, Mail, Globe, Building2, FileText } from 'lucide-react';
import type { Dealer } from '../data/dealers';
import RequestForm from '../components/RequestForm';
import HeroSection from '../components/HeroSection';
// import HeroSearchSection from '../components/HeroSearchSection'; // Временно скрыт
import { LinkButton } from '../components/ui/Button';
import { useState } from 'react';

/** Публичный дилер из API → формат карточки страницы */
function dealerFromApi(d: PublicDealer): Dealer {
  const c = (d.contacts ?? {}) as Record<string, unknown>;
  const phone = String(c.phone ?? c.telephone ?? '');
  const mobile = String(c.mobile ?? '');
  const email = typeof c.email === 'string' ? c.email : Array.isArray(c.email) ? String(c.email[0] ?? '') : '';
  return {
    id: d.id,
    name: d.name,
    description: [d.region, d.city].filter(Boolean).join(', '),
    phone: phone || undefined,
    mobile: mobile || undefined,
    email: email || undefined,
    website: d.website || undefined,
    address: d.address || [d.country, d.region, d.city].filter(Boolean).join(', '),
  };
}

/** Товар из каталога API → формат карточки блока «Что производим» */
interface CatalogCard {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  icon: string;
  imageUrl: string;
  count: number;
}

function catalogCardFromProduct(p: PublicProductListItem): CatalogCard {
  return {
    id: p.id,
    categoryId: p.category?.id ?? '',
    name: p.title,
    description: p.summary ?? '',
    icon: 'pipe',
    imageUrl: resolveApiUrl(p.image?.url ?? ''),
    count: 1,
  };
}


/** Градиенты для карточек «Цифры» — циклически по индексу */
const STAT_COLORS: string[] = [
  'from-brand-500 to-red-600',
  'from-blue-500 to-cyan-500',
  'from-green-500 to-emerald-500',
  'from-amber-500 to-orange-500',
];
function RepCard({ rep }: { rep: { name: string; description: string; phone: string; phone2: string; email: string; website: string; address: string; hours: string } }) {
  return (
    <div className="bg-gray-900 rounded-xl p-4 sm:p-6 border border-white/10 hover:border-brand-500/30 hover:shadow-lg hover:shadow-brand-600/10 transition-all duration-300">
      <h3 className="text-base sm:text-lg font-bold text-white mb-2">{rep.name}</h3>
      {rep.description && <p className="text-xs sm:text-sm text-gray-400 mb-3 sm:mb-4">{rep.description}</p>}
      <div className="text-xs sm:text-sm flex flex-col gap-3">
        {rep.phone && (
          <div className="flex gap-2 text-gray-300">
            <Phone size={12} className="sm:hidden text-brand-400 shrink-0" />
            <Phone size={14} className="hidden sm:block text-brand-400 shrink-0" />
            <a href={`tel:${rep.phone.replace(/\s/g, '')}`} className="hover:text-brand-400 transition-colors break-all">{rep.phone}</a>
          </div>
        )}
        {rep.phone2 && (
          <div className="flex gap-2 text-gray-300">
            <Phone size={12} className="sm:hidden text-brand-400 shrink-0" />
            <Phone size={14} className="hidden sm:block text-brand-400 shrink-0" />
            <a href={`tel:${rep.phone2.replace(/\s/g, '')}`} className="hover:text-brand-400 transition-colors break-all">{rep.phone2}</a>
          </div>
        )}
        {rep.email && (
          <div className="flex gap-2 text-gray-300">
            <Mail size={12} className="sm:hidden text-brand-400 shrink-0" />
            <Mail size={14} className="hidden sm:block text-brand-400 shrink-0" />
            <a href={`mailto:${rep.email}`} className="hover:text-brand-400 transition-colors break-all">{rep.email}</a>
          </div>
        )}
        {rep.website && (
          <div className="flex gap-2 text-gray-300">
            <Globe size={12} className="sm:hidden text-brand-400 shrink-0" />
            <Globe size={14} className="hidden sm:block text-brand-400 shrink-0" />
            <a href={rep.website} target="_blank" rel="noopener noreferrer" className="hover:text-brand-400 transition-colors break-all">
              {rep.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </a>
          </div>
        )}
        {rep.address && (
          <div className="flex items-start gap-2 text-gray-400 pt-2">
            <MapPin size={12} className="sm:hidden text-brand-400 shrink-0 mt-0.5" />
            <MapPin size={14} className="hidden sm:block text-brand-400 shrink-0 mt-0.5" />
            <span className="text-[10px] sm:text-xs break-words">{rep.address}</span>
          </div>
        )}
        {rep.hours && <div className="text-[10px] sm:text-xs text-gray-500 pt-1">{rep.hours}</div>}
      </div>
      {rep.website && (
        <a href={rep.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-3 sm:mt-4 text-xs sm:text-sm text-brand-400 font-medium hover:gap-2 transition-all">
          Подробнее <ArrowRight size={12} className="sm:hidden" /><ArrowRight size={14} className="hidden sm:block" />
        </a>
      )}
    </div>
  );
}
export default function HomePage() {
  
  const [openAccordion, setOpenAccordion] = useState<number | null>(0);
  const [activeArea, setActiveArea] = useState<number | null>(null);
  const { home, dealers: apiDealers, products, loading } = useSiteData();

  // Все данные — только из API (моки в рендере не участвуют)
  const h = home;
  const catalogCategories = products.map(catalogCardFromProduct);
  const dealersList = apiDealers.map(dealerFromApi);
const reps = h?.dealers.items ?? [];
  return (
    <div>
      {/* Hero — слайды берутся из сохранённой главной страницы (API) */}
      <HeroSection slides={h?.slides} loading={loading && !home} />

      {/* Hero Search Section - скрыт */} 
      {/* <HeroSearchSection /> */}
 
      {/* Categories — чёрный фон */}
      <section className="relative bg-gray-900 py-12 sm:py-16 lg:py-28 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-brand-600/5 rounded-full blur-3xl" />
          <div className="absolute inset-0 opacity-5" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: '60px 60px'
          }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between mb-8 sm:mb-12 lg:mb-16 gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 text-white/70 text-xs sm:text-sm font-medium rounded-full mb-3 sm:mb-4">
                <Layers size={14} />
                {h?.catalog.badge || 'Каталог'}
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2 sm:mb-3">{h?.catalog.title || 'Что производим'}</h2>
              <p className="text-sm sm:text-base text-gray-400 max-w-lg">{h?.catalog.subtitle || 'Полный ассортимент продукции для строительства и модернизации тепловых сетей'}</p>
            </div>
            <LinkButton
              to={h?.catalog.buttonLink || '/products'}
              variant="ghost"
              size="md"
              iconRight={<ArrowRight size={16} />}
              className="text-white/70 hover:text-white hover:bg-white/10 border border-white/10 text-sm sm:text-base"
            >
              {h?.catalog.buttonText || 'Весь каталог'}
            </LinkButton>
          </div>

          {loading && !products.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-6 animate-pulse">
                  <div className="w-14 h-14 bg-white/10 rounded-2xl mb-5" />
                  <div className="h-5 w-3/4 bg-white/10 rounded mb-2" />
                  <div className="h-4 w-full bg-white/5 rounded mb-2" />
                  <div className="h-4 w-2/3 bg-white/5 rounded" />
                </div>
              ))}
            </div>
          ) : catalogCategories.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
            {catalogCategories.map((cat, i) => (
              <Link
                key={cat.id}
                to={`/products/${cat.categoryId}`}
                className="group relative bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500/50 rounded-2xl p-6 transition-all duration-500 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-brand-600/0 to-brand-600/0 group-hover:from-brand-600/10 group-hover:to-transparent transition-all duration-500" />

                <div className="relative">
                  <div className="w-14 h-14 bg-white/10 group-hover:bg-brand-500/30 rounded-2xl flex items-center justify-center mb-5 transition-all duration-500">
                    <div className="text-white/50 group-hover:text-brand-400 transition-colors duration-500">
                      <CategoryIcon type={cat.icon} />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-brand-400 transition-colors">{cat.name}</h3>
                  <p className="text-sm text-gray-400 mb-5 line-clamp-2">{cat.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-white font-medium flex items-center gap-1 group-hover:gap-2 group-hover:text-brand-400 transition-all">
                      {cat.count} {cat.count === 1 ? 'позиция' : cat.count >= 2 && cat.count <= 4 ? 'позиции' : 'позиций'}
                    </span>
                    <ArrowRight size={16} className="text-white/30 group-hover:text-brand-400 group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
          ) : (
            <div className="py-10 text-center text-sm text-gray-500">Каталог пока пуст</div>
          )}
        </div>
      </section>

      {/* Application areas — интерактивный список с SVG */}
      <section className="py-12 sm:py-16 lg:py-28 bg-gray-900 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/3 left-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-blue-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2 sm:mb-3">{h?.areas.title || 'Области применения'}</h2>
            <p className="text-sm sm:text-base text-gray-400 max-w-2xl mx-auto px-4">{h?.areas.subtitle || 'Наша продукция используется в различных отраслях промышленности и ЖКХ'}</p>
          </div>

          <div className="grid lg:grid-cols-2 gap-6 lg:gap-8 items-start">
            {/* Left — interactive list */}
            <div className="space-y-3">
              {(h?.areas.items.length ? h.areas.items : []).map((item, i) => (
                <div
                  key={i}
                  onMouseEnter={() => setActiveArea(i)}
                  onMouseLeave={() => setActiveArea(null)}
                  className={`group flex items-start gap-4 p-5 border rounded-xl transition-all duration-300 cursor-pointer ${
                    activeArea === i
                      ? 'bg-brand-600/20 border-brand-500/50 shadow-lg shadow-brand-600/20 scale-[1.02]'
                      : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                  }`}
                >
   <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 overflow-hidden ${
  activeArea === i ? 'bg-brand-500 scale-110' : 'bg-white/10 group-hover:bg-brand-500/30'
}`}>
  {item.iconUrl ? (
    <img src={resolveApiUrl(item.iconUrl)} alt={item.title} className="w-full h-full object-contain p-1.5" />
  ) : (
    <div className={`transition-colors duration-300 ${activeArea === i ? 'text-white' : 'text-brand-400'}`}>
      <Layers size={20} />
    </div>
  )}
</div>
                  <div className="flex-1">
                    <h3 className={`font-semibold transition-colors mb-1 ${
                      activeArea === i ? 'text-brand-400' : 'text-white group-hover:text-brand-400'
                    }`}>{item.title}</h3>
                    <p className="text-sm text-gray-400">{item.desc}</p>
                  </div>
                  <ArrowRight size={18} className={`transition-all shrink-0 mt-1 ${
                    activeArea === i ? 'text-brand-400 translate-x-1' : 'text-white/30 group-hover:text-brand-400 group-hover:translate-x-1'
                  }`} />
                </div>
              ))}
              {loading && !h ? (
                [0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex items-start gap-4 p-5 border border-white/10 rounded-xl bg-white/5 animate-pulse">
                    <div className="w-12 h-12 rounded-xl bg-white/10 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/2 bg-white/10 rounded" />
                      <div className="h-3 w-3/4 bg-white/5 rounded" />
                    </div>
                  </div>
                ))
              ) : !h?.areas.items.length ? (
                <div className="py-10 text-center text-sm text-gray-500">Нет данных</div>
              ) : null}
            </div>

            {/* Right — visual */}
            <div className="relative lg:sticky lg:top-32">
              <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-8 border border-white/10">
                <div className="aspect-square max-w-md mx-auto relative">
                  <svg viewBox="0 0 400 400" className="w-full h-full transition-transform duration-700" style={{
                    transform: activeArea !== null ? `rotate(${-activeArea * 60}deg)` : 'rotate(0deg)'
                  }}>
                    {/* Central circle */}
                    <circle cx="200" cy="200" r="60" fill="#dc2626" opacity="0.1" className="transition-all duration-500" />
                    <circle cx="200" cy="200" r="40" fill="#dc2626" opacity="0.2" className="transition-all duration-500" />
                    {/* Text with counter-rotation to stay readable */}
                    <g style={{
                      transform: activeArea !== null ? `rotate(${activeArea * 60}deg)` : 'rotate(0deg)',
                      transformOrigin: '200px 200px',
                      transition: 'transform 0.7s ease'
                    }}>
                      <text x="200" y="205" textAnchor="middle" fill="#dc2626" fontSize="14" fontWeight="600">ППУ</text>
                    </g>
                    
                    {/* Orbiting circles */}
                    {[0, 60, 120, 180, 240, 300].map((angle, i) => {
                      const rad = (angle * Math.PI) / 180;
                      const x = 200 + Math.cos(rad) * 140;
                      const y = 200 + Math.sin(rad) * 140;
                      const isActive = activeArea === i;
                      return (
                        <g key={i} className="transition-all duration-500">
                          {/* Dashed line - always dashed, but brighter when active */}
                          <line x1="200" y1="200" x2={x} y2={y} stroke="#dc2626" strokeWidth={isActive ? "2" : "1"} opacity={isActive ? "0.8" : "0.3"} strokeDasharray="6 4" className="transition-all duration-500" />
                          <circle cx={x} cy={y} r={isActive ? "35" : "25"} fill={isActive ? "#dc2626" : "#1f2937"} stroke="#dc2626" strokeWidth={isActive ? "3" : "2"} opacity={isActive ? "1" : "0.8"} className="transition-all duration-500" />
                          <circle cx={x} cy={y} r={isActive ? "20" : "15"} fill={isActive ? "#1f2937" : "#dc2626"} opacity={isActive ? "0.3" : "0.2"} className="transition-all duration-500" />
                        </g>
                      );
                    })}
                  </svg>
                  
                  {/* Info overlay when hovering */}
                  {activeArea !== null && h?.areas.items[activeArea]?.info && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="bg-gray-800/95 backdrop-blur-sm rounded-xl p-4 shadow-xl border border-brand-500/30 max-w-[200px] text-center animate-fade-in">
                        <p className="text-sm text-gray-300 leading-relaxed">
                          {h.areas.items[activeArea].info}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="text-center mt-6">
                  <p className="text-sm text-gray-400">{h?.areas.caption || '6 отраслей — одна технология'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Advantages — аккордеон */}
      <section className="relative bg-gray-900 py-12 sm:py-16 lg:py-28 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 text-white/70 text-xs sm:text-sm font-medium rounded-full mb-3 sm:mb-4">
              <Sparkles size={14} />
              {h?.advantages.badge || 'Преимущества'}
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2 sm:mb-3">{h?.advantages.title || 'Почему выбирают нас'}</h2>
            <p className="text-sm sm:text-base text-gray-400 max-w-lg mx-auto px-4">{h?.advantages.subtitle || 'Качество, надёжность и комплексный подход к каждому проекту'}</p>
          </div>

          <div className="max-w-3xl mx-auto space-y-2 sm:space-y-3">
            {(h?.advantages.items.length ? h.advantages.items : []).map((item, i) => {
              return (
              <div
                key={i}
                className={`bg-white/5 border rounded-xl overflow-hidden transition-all duration-300 ${
                  openAccordion === i ? 'border-brand-500/50' : 'border-white/10'
                }`}
              >
                <button
                  onClick={() => setOpenAccordion(openAccordion === i ? null : i)}
                  className="w-full flex items-center gap-2 sm:gap-4 p-3 sm:p-5 text-left hover:bg-white/5 transition-colors"
                >
        <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 overflow-hidden ${
  openAccordion === i ? 'bg-brand-500/30 scale-110' : 'bg-white/5'
}`}>
  {item.iconUrl ? (
    <img src={resolveApiUrl(item.iconUrl)} alt={item.title} className="w-full h-full object-contain p-1.5" />
  ) : (
    <Shield size={22} className={`transition-colors duration-300 ${openAccordion === i ? 'text-brand-400' : 'text-white/50'}`} />
  )}
</div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-white text-sm sm:text-base truncate">{item.title}</h3>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`text-xl sm:text-2xl font-bold transition-colors duration-300 ${openAccordion === i ? 'text-white' : 'text-white/70'}`}>{item.stat}</div>
                    <div className={`text-[10px] sm:text-xs transition-colors duration-300 ${openAccordion === i ? 'text-brand-400' : 'text-gray-500'}`}>{item.statLabel}</div>
                  </div>
                  <ChevronDown size={18} className={`sm:hidden text-white/30 transition-transform duration-300 shrink-0 ${openAccordion === i ? 'rotate-180' : ''}`} />
                  <ChevronDown size={20} className={`hidden sm:block text-white/30 transition-transform duration-300 shrink-0 ${openAccordion === i ? 'rotate-180' : ''}`} />
                </button>
                <div className={`overflow-hidden transition-all duration-300 ${openAccordion === i ? 'max-h-40' : 'max-h-0'}`}>
                  <div className="px-3 sm:px-5 pb-3 sm:pb-5 pl-14 sm:pl-20">
                    <p className="text-gray-400 text-xs sm:text-sm leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              </div>
            );
            })}
          </div>
        </div>
      </section>

      {/* Stats showcase — нестандартный черный блок */}
      <section className="relative bg-gray-900 py-12 sm:py-16 lg:py-28 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-brand-600/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-600/5 rounded-full blur-3xl" />
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12 lg:mb-16">
            <h2 className="text-2xl sm:text-3xl lg:text-5xl font-bold text-white mb-2 sm:mb-4 px-4">
              {h?.stats.titleFirst || 'Цифры говорят'} <span className="text-brand-500">{h?.stats.titleAccent || 'сами за себя'}</span>
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-gray-400 max-w-2xl mx-auto px-4">
              {h?.stats.subtitle || 'Более 18 лет мы создаём надёжные решения для тепловых сетей России'}
            </p>
          </div>

          {/* Animated stats grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 lg:gap-8">
            {(h?.stats.items.length ? h.stats.items : []).map((stat, i) => {
              const color = STAT_COLORS[i % STAT_COLORS.length];
              return (
              <div
                key={i}
                className="group relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 sm:p-6 lg:p-8 hover:border-white/20 transition-all duration-500 overflow-hidden"
              >
                {/* Gradient background on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />

                <div className="relative">
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className={`text-2xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r ${color} bg-clip-text text-transparent`}>
                      {stat.value}
                    </span>
                    {stat.unit && (
                      <span className="text-lg sm:text-2xl lg:text-3xl font-bold text-white/60">{stat.unit}</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-400 leading-relaxed">{stat.label}</p>
                </div>

                {/* Decorative corner */}
                <div className={`absolute -top-10 -right-10 w-20 h-20 bg-gradient-to-br ${color} rounded-full opacity-20 blur-2xl group-hover:opacity-40 transition-opacity duration-500`} />
              </div>
              );
            })}
            {loading && !h ? (
              [0, 1, 2, 3].map((i) => (
                <div key={`sk-${i}`} className="bg-white/5 border border-white/10 rounded-2xl p-4 sm:p-6 lg:p-8 animate-pulse">
                  <div className="h-8 w-2/3 bg-white/10 rounded mb-3" />
                  <div className="h-4 w-full bg-white/5 rounded" />
                </div>
              ))
            ) : !h?.stats.items.length ? (
              <div className="col-span-full py-6 text-center text-sm text-gray-500">Нет данных</div>
            ) : null}
          </div>

          {/* Bottom CTA */}
          <div className="mt-8 sm:mt-12 lg:mt-16 text-center px-4">
            <div className="inline-flex flex-col sm:flex-row items-center gap-3 sm:gap-4 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl sm:rounded-full px-4 sm:px-6 py-4 sm:py-3">
              <span className="text-gray-400 text-xs sm:text-sm text-center">{h?.stats.ctaText || 'Хотите стать частью нашей статистики?'}</span>
              <LinkButton
                to={h?.stats.ctaButtonLink || '/request'}
                variant="primary"
                size="sm"
                iconRight={<ArrowRight size={16} />}
                fullWidth
              >
                {h?.stats.ctaButtonText || 'Начать проект'}
              </LinkButton>
            </div>
          </div>
        </div>
      </section>

      {/* About us with YouTube */}
{(() => {
  const a = h?.about;
  const hasBadge = !!(a?.badge && a.badge.trim());
  const hasTitle = !!(a?.title && a.title.trim());
  const hasText1 = !!(a?.text1 && a.text1.trim());
  const hasText2 = !!(a?.text2 && a.text2.trim());
  const hasPrimary = !!(a?.primaryButtonText && a.primaryButtonText.trim());
  const hasSecondary = !!(a?.secondaryButtonText && a.secondaryButtonText.trim());
  const hasVideo = !!(a?.videoUrl && a.videoUrl.trim());

  // Если в админке ничего не заполнено — секцию не показываем
  if (!hasBadge && !hasTitle && !hasText1 && !hasText2 && !hasPrimary && !hasSecondary && !hasVideo) {
    return null;
  }

  return (
    <section className="relative py-12 sm:py-16 lg:py-28 bg-gray-900 overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute top-1/4 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
      </div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div>
            {hasBadge && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 text-brand-400 text-xs sm:text-sm font-medium rounded-full mb-3 sm:mb-4">
                <Building2 size={14} />
                {a!.badge}
              </div>
            )}
            {hasTitle && (
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-4 sm:mb-6">
                {a!.title}
              </h2>
            )}
            {hasText1 && (
              <p className="text-sm sm:text-base text-gray-400 mb-3 sm:mb-4 leading-relaxed">
                {a!.text1}
              </p>
            )}
            {hasText2 && (
              <p className="text-sm sm:text-base text-gray-400 mb-4 sm:mb-6 leading-relaxed">
                {a!.text2}
              </p>
            )}
            {(hasPrimary || hasSecondary) && (
              <div className="flex flex-col sm:flex-row gap-3">
                {hasPrimary && (
                  <LinkButton
                    to={a!.primaryButtonLink || '#'}
                    variant="primary"
                    size="md"
                    iconRight={<ArrowRight size={16} />}
                    fullWidth
                  >
                    {a!.primaryButtonText}
                  </LinkButton>
                )}
                {hasSecondary && (
                  <LinkButton
                    to={a!.secondaryButtonLink || '#'}
                    variant="outline"
                    size="md"
                    fullWidth
                  >
                    {a!.secondaryButtonText}
                  </LinkButton>
                )}
              </div>
            )}
          </div>
          {hasVideo && (
            <div className="relative">
              <div className="aspect-video bg-gray-900 rounded-2xl overflow-hidden shadow-2xl">
                <iframe
                  width="100%"
                  height="100%"
                  src={a!.videoUrl}
                  title={a!.videoTitle || undefined}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
})()}

      {/* Production */}
    <section className="relative py-12 sm:py-16 lg:py-28 bg-gray-800 overflow-hidden">
  <div className="absolute inset-0">
    <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
  </div>
  <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4 sm:mb-6">
          {h?.production.title || 'Собственное производство'}
        </h2>
        <p className="text-sm sm:text-base text-gray-400 mb-4 sm:mb-6 leading-relaxed">
          {h?.production.text || 'Производственная площадка оснащена современным оборудованием для изоляции труб диаметром от 57 до 1020 мм. Контроль качества на каждом этапе — от подготовки стальной трубы до нанесения защитной оболочки.'}
        </p>
        <div className="space-y-3 sm:space-y-4">
          {(h?.production.list.length ? h.production.list : [
            'Центрирование трубы перед заливкой ППУ',
            'Входной контроль стальных труб и компонентов',
            'Лабораторные испытания плотности и теплопроводности',
            'Маркировка каждой трубы с паспортом качества',
          ]).map((item, i) => (
            <div key={i} className="flex items-start gap-3">
              <CheckCircle2 size={18} className="sm:hidden text-green-500 shrink-0 mt-0.5" />
              <CheckCircle2 size={20} className="hidden sm:block text-green-500 shrink-0 mt-0.5" />
              <span className="text-sm sm:text-base text-gray-300">{item}</span>
            </div>
          ))}
        </div>
        <LinkButton
          to={h?.production.linkUrl || '/about'}
          variant="ghost"
          size="md"
          iconRight={<ArrowRight size={16} />}
          className="mt-6 sm:mt-8 text-gray-300 hover:text-brand-400 text-sm sm:text-base"
        >
          {h?.production.linkText || 'Подробнее о производстве'}
        </LinkButton>
      </div>
      <div className="bg-gray-900 rounded-2xl p-4 sm:p-6 border border-white/10">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
       {(h?.production.tiles.length ? h.production.tiles : []).map((tile, i) => (
  <div key={i} className="bg-white/5 rounded-xl p-4 sm:p-6 text-center">
    {tile.iconUrl ? (
      <img src={resolveApiUrl(tile.iconUrl)} alt={tile.label} className="w-8 h-8 sm:w-10 sm:h-10 mx-auto mb-2 object-contain" />
    ) : (
      <Factory size={32} className="mx-auto text-brand-500 mb-2" />
    )}
    <div className="text-xl sm:text-2xl font-bold text-white">
      {tile.value}{tile.unit ? <span className="text-sm text-gray-400 ml-1">{tile.unit}</span> : null}
    </div>
    <div className="text-xs sm:text-sm text-gray-400">{tile.label}</div>
  </div>
))}
        </div>
      </div>
    </div>
  </div>
</section>

      {/* АПТС — член ассоциации */}
      <section className="relative py-12 sm:py-16 bg-gray-900 border-t border-white/5">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 sm:p-8 lg:p-12 border border-white/10">
            <div className="grid lg:grid-cols-2 gap-6 sm:gap-8 items-center">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs sm:text-sm font-medium rounded-full mb-3 sm:mb-4">
                  <Award size={14} />
                  Членство в ассоциации
                </div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white mb-3 sm:mb-4">
                  ООО "Изоком Пласт" — член Ассоциации производителей трубопроводных систем
                </h2>
                <p className="text-sm sm:text-base text-gray-400 mb-4 sm:mb-6">
                  Мы являемся активным участником профессионального сообщества, что подтверждает наш статус надёжного производителя.
                </p>
                <a
                  href="https://rapts.ru/tpost/sg46tkjm71-v-apts-vstupili-9-novih-organizatsii"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-brand-400 font-medium hover:gap-3 transition-all text-sm sm:text-base"
                >
                  Подробнее на сайте АПТС <ArrowRight size={16} />
                </a>
              </div>
              <div className="flex justify-center lg:justify-end">
                <div className="w-40 h-40 sm:w-48 sm:h-48 bg-gray-900 rounded-2xl shadow-lg flex items-center justify-center border border-white/10">
                  <div className="text-center">
       {h?.apts.logoUrl || h?.apts.logoId ? (
  <img
    src={h.apts.logoUrl || resolveApiUrl(`/media/${h.apts.logoId}`)}
    alt={h?.apts.logoCaption || 'АПТС'}
    className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-2 sm:mb-3 object-contain"
  />
) : (
  <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-2 sm:mb-3 bg-brand-500/20 rounded-full flex items-center justify-center">
    <Award size={24} className="sm:hidden text-brand-400" />
    <Award size={32} className="hidden sm:block text-brand-400" />
  </div>
)}
<div className="text-xs sm:text-sm font-semibold text-white">{h?.apts.title ? 'АПТС' : 'АПТС'}</div>
<div className="text-[10px] sm:text-xs text-gray-400 whitespace-pre-line">
  {h?.apts.logoCaption || 'Ассоциация производителей\nтрубопроводных систем'}
</div>

                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Наши представительства */}
      <section className="relative py-12 sm:py-16 lg:py-28 bg-gray-800">
        <div className="absolute inset-0">
          <div className="absolute top-1/3 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 text-brand-400 text-xs sm:text-sm font-medium rounded-full mb-3 sm:mb-4">
                <Globe size={14} />
  {h?.dealers.badge }
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2 sm:mb-3">{h?.dealers.title}</h2>
            <p className="text-sm sm:text-base text-gray-400 max-w-2xl mx-auto px-4">{h?.dealers.subtitle }</p>
          </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
  {reps.map((rep, i) => (
    <RepCard key={i} rep={rep} />
  ))}
</div>
        </div>
      </section>

      {/* CTA / Request form */}
      <section className="relative py-16 sm:py-20 lg:py-28 bg-gray-900 overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-blue-600/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute inset-0 opacity-20" style={{
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px',
          }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative bg-gradient-to-br from-gray-800 via-gray-900 to-gray-800 rounded-3xl p-6 sm:p-8 lg:p-12 border border-white/10 shadow-2xl shadow-brand-600/10">
            {/* Decorative corner accents */}
            <div className="absolute top-0 left-0 w-20 h-20 bg-gradient-to-br from-brand-500/20 to-transparent rounded-tl-3xl" />
            <div className="absolute bottom-0 right-0 w-20 h-20 bg-gradient-to-tl from-brand-500/20 to-transparent rounded-br-3xl" />

            <div className="relative grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
              {/* Left side - Info */}
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs sm:text-sm font-medium rounded-full mb-4 sm:mb-6">
                  <Zap size={14} />
                  Быстрый расчёт
                </div>

                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4 sm:mb-6 leading-tight">
                  Получите расчёт <span className="text-brand-500">за 24 часа</span>
                </h2>

                <p className="text-sm sm:text-base lg:text-lg text-gray-300 mb-6 sm:mb-8 leading-relaxed">
                  Отправьте заявку — мы подберём продукцию, рассчитаем стоимость и подготовим коммерческое предложение.
                </p>

                {/* Benefits list */}
                <div className="space-y-3 sm:space-y-4 mb-6 sm:mb-8">
                  <div className="flex items-start gap-3 group">
                    <div className="w-10 h-10 bg-green-500/10 border border-green-500/20 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
                      <CheckCircle2 size={18} className="text-green-400" />
                    </div>
                    <div>
                      <div className="text-white font-semibold text-sm sm:text-base mb-1">Ответ в течение 1 рабочего дня</div>
                      <div className="text-xs sm:text-sm text-gray-400">Оперативная обработка всех заявок</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 group">
                    <div className="w-10 h-10 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
                      <CheckCircle2 size={18} className="text-blue-400" />
                    </div>
                    <div>
                      <div className="text-white font-semibold text-sm sm:text-base mb-1">Расчёт по спецификации заказчика</div>
                      <div className="text-xs sm:text-sm text-gray-400">Индивидуальный подход к каждому проекту</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 group">
                    <div className="w-10 h-10 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
                      <CheckCircle2 size={18} className="text-purple-400" />
                    </div>
                    <div>
                      <div className="text-white font-semibold text-sm sm:text-base mb-1">Технические консультации бесплатно</div>
                      <div className="text-xs sm:text-sm text-gray-400">Экспертная поддержка на каждом этапе</div>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  <div className="bg-white/5 rounded-xl p-3 sm:p-4 text-center border border-white/10">
                    <div className="text-xl sm:text-2xl font-bold text-brand-400 mb-1">500+</div>
                    <div className="text-xs text-gray-400">Расчётов в месяц</div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-3 sm:p-4 text-center border border-white/10">
                    <div className="text-xl sm:text-2xl font-bold text-brand-400 mb-1">24ч</div>
                    <div className="text-xs text-gray-400">Среднее время</div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-3 sm:p-4 text-center border border-white/10">
                    <div className="text-xl sm:text-2xl font-bold text-brand-400 mb-1">98%</div>
                    <div className="text-xs text-gray-400">Довольных клиентов</div>
                  </div>
                </div>
              </div>

              {/* Right side - Form */}
     {/* Right side - Form */}
<div className="relative">
  {/* Glow effect behind form */}
  <div className="absolute -inset-4 bg-gradient-to-r from-brand-600/20 via-brand-500/10 to-brand-600/20 rounded-3xl blur-2xl pointer-events-none" />

  <div className=" bg-gray-800 rounded-2xl p-5 sm:p-6 lg:p-8 border border-white/10 shadow-xl">
    <div className="flex items-center gap-2 mb-4 sm:mb-6">
      <div className="w-8 h-8 bg-brand-500/20 rounded-lg flex items-center justify-center">
        <FileText size={16} className="text-brand-400" />
      </div>
      <h3 className="text-lg sm:text-xl font-bold text-white">Форма заявки</h3>
    </div>
    <RequestForm compact />
  </div>
</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

// SVG Icons for Application Areas
function HeatNetworkIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 12h4l3-9 4 18 3-9h4" />
    </svg>
  );
}

function IndustryIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 20h20V8l-6 4V8l-6 4V4H2v16z" />
    </svg>
  );
}

function OilIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2C8 6 6 10 6 14a6 6 0 0 0 12 0c0-4-2-8-6-12z" />
    </svg>
  );
}

function HousingIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

function EnergyIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function InfrastructureIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="8" y1="6" x2="16" y2="6" />
      <line x1="8" y1="10" x2="16" y2="10" />
      <line x1="8" y1="14" x2="16" y2="14" />
    </svg>
  );
}
/** Иконка отрасли по названию из админки (item.icon) */
function AreaIcon({ name }: { name: string }) {
  switch (name) {
    case 'heat-network':
      return <HeatNetworkIcon />;
    case 'industry':
      return <IndustryIcon />;
    case 'oil':
      return <OilIcon />;
    case 'housing':
      return <HousingIcon />;
    case 'energy':
      return <EnergyIcon />;
    case 'infrastructure':
      return <InfrastructureIcon />;
    default:
      return <HeatNetworkIcon />;
  }
}
function CategoryIcon({ type }: { type: string }) {
  switch (type) {
    case 'pipe':
      return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="8" width="20" height="8" rx="4" /><line x1="6" y1="8" x2="6" y2="16" /><line x1="18" y1="8" x2="18" y2="16" /></svg>;
    case 'fitting':
      return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 16V8h8v8H4z" /><path d="M12 12h8" /><path d="M16 8v8" /></svg>;
    case 'odk':
      return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" /></svg>;
    case 'accessory':
      return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></svg>;
    default:
      return null;
  }
}

function DealerCard({ dealer }: { dealer: Dealer }) {
  return (
    <div className="bg-gray-900 rounded-xl p-4 sm:p-6 border border-white/10 hover:border-brand-500/30 hover:shadow-lg hover:shadow-brand-600/10 transition-all duration-300">
      <h3 className="text-base sm:text-lg font-bold text-white mb-2">{dealer.name}</h3>
      {dealer.description && <p className="text-xs sm:text-sm text-gray-400 mb-3 sm:mb-4">{dealer.description}</p>}
      
      <div className=" text-xs sm:text-sm flex flex-col gap-3">
        {dealer.phone && (
          <div className="flex  gap-2 text-gray-300">
            <Phone size={12} className="sm:hidden text-brand-400 shrink-0" />
            <Phone size={14} className="hidden sm:block text-brand-400 shrink-0" />
            <a href={`tel:${dealer.phone.replace(/\s/g, '')}`} className="hover:text-brand-400 transition-colors break-all min-h-0!">{dealer.phone}</a>
          </div>
        )}
        {dealer.phone2 && (
          <div className="flex  gap-2 text-gray-300">
            <Phone size={12} className="sm:hidden text-brand-400 shrink-0" />
            <Phone size={14} className="hidden sm:block text-brand-400 shrink-0" />
            <a href={`tel:${dealer.phone2.replace(/\s/g, '')}`} className="hover:text-brand-400 transition-colors break-all min-h-0!">{dealer.phone2}</a>
          </div>
        )}
        {dealer.mobile && (
          <div className="flex  gap-2 text-gray-300">
            <Phone size={12} className="sm:hidden text-brand-400 shrink-0" />
            <Phone size={14} className="hidden sm:block text-brand-400 shrink-0" />
            <span className="break-all">{dealer.mobile}</span>
          </div>
        )}
        {dealer.email && (
          <div className="flex  gap-2 text-gray-300">
            <Mail size={12} className="sm:hidden text-brand-400 shrink-0" />
            <Mail size={14} className="hidden sm:block text-brand-400 shrink-0" />
            <a href={`mailto:${dealer.email}`} className="hover:text-brand-400 transition-colors break-all min-h-0!">{dealer.email}</a>
          </div>
        )}
        {dealer.website && (
          <div className="flex  gap-2 text-gray-300">
            <Globe size={12} className="sm:hidden text-brand-400 shrink-0" />
            <Globe size={14} className="hidden sm:block text-brand-400 shrink-0" />
            <a href={dealer.website} target="_blank" rel="noopener noreferrer" className="hover:text-brand-400 transition-colors break-all min-h-0!">{dealer.website.replace('https://', '').replace('http://', '')}</a>
          </div>
        )}
        <div className="flex items-start gap-2 text-gray-400 pt-2">
          <MapPin size={12} className="sm:hidden text-brand-400 shrink-0 mt-0.5" />
          <MapPin size={14} className="hidden sm:block text-brand-400 shrink-0 mt-0.5" />
          <span className="text-[10px] sm:text-xs break-words">{dealer.address}</span>
        </div>
        {dealer.hours && (
          <div className="text-[10px] sm:text-xs text-gray-500 pt-1">{dealer.hours}</div>
        )}
      </div>
      
      {dealer.website && (
        <a
          href={dealer.website}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 mt-3 sm:mt-4 text-xs sm:text-sm text-brand-400 font-medium hover:gap-2 transition-all"
        >
          Подробнее <ArrowRight size={12} className="sm:hidden" />
          <ArrowRight size={14} className="hidden sm:block" />
        </a>
      )}
    </div>
  );
}