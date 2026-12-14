import { useState, useEffect, useRef } from 'react';
import { ArrowRight, ArrowLeft, Zap } from 'lucide-react';
import { LinkButton } from './ui/Button';
import ProductImage from './ProductImage';

import { resolveApiUrl } from '../lib/api';
import type { HeroSlide } from '../lib/homePage';

interface Slide {
  badge: string;
  title: string;
  subtitle: string; 
  description: string;
  image: string; // media url (или '' — плейсхолдер)
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  stats: { value: string; label: string }[];
}

/** Конвертация слайда из модели API в формат рендера */
function toSlide(h: HeroSlide): Slide {
  return {
    badge: h.badge,
    title: h.title,
    subtitle: h.subtitle,
    description: h.description,
    image: resolveApiUrl(h.imageUrl || (h.imageId ? `/media/${h.imageId}` : '')),
    primaryButtonText: h.primaryButtonText,
    primaryButtonLink: h.primaryButtonLink,
    secondaryButtonText: h.secondaryButtonText,
    secondaryButtonLink: h.secondaryButtonLink,
    stats: h.stats.filter((st) => st.value || st.label),
  };
}


interface HeroSectionProps {
  slides?: HeroSlide[];
  loading?: boolean;
}

export default function HeroSection({ slides: apiSlides, loading }: HeroSectionProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const slides: Slide[] = (apiSlides ?? []).filter((s) => s.title.trim()).map(toSlide);

  // Auto-rotate slides 
  useEffect(() => {
    if (slides.length < 2) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 5000);
    return () => clearInterval(interval);
  }, [currentSlide, slides.length]);

  const nextSlide = () => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentSlide((prev) => (prev + 1) % slides.length);
    setTimeout(() => setIsAnimating(false), 1000);
  };

  const prevSlide = () => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
    setTimeout(() => setIsAnimating(false), 1000);
  };

  const slide = slides[Math.min(currentSlide, Math.max(slides.length - 1, 0))];

  if (loading) {
    return (
      <section className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 min-h-[600px] lg:h-[calc(100vh-116px)] flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full grid lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4 animate-pulse">
            <div className="h-6 w-40 bg-white/10 rounded-full" />
            <div className="h-12 w-4/5 bg-white/10 rounded-lg" />
            <div className="h-5 w-3/5 bg-white/10 rounded-lg" />
            <div className="h-20 w-full bg-white/5 rounded-lg" />
            <div className="flex gap-3"><div className="h-12 w-40 bg-white/10 rounded-lg" /><div className="h-12 w-40 bg-white/5 rounded-lg" /></div>
          </div>
          <div className="hidden lg:block h-80 bg-white/5 rounded-2xl animate-pulse" />
        </div>
      </section>
    );
  }

  if (!slide) return null;

  // Calculate position on semicircle for right side
  const getSlidePosition = (index: number) => {
    const total = Math.max(slides.length, 1);
    const diff = ((index - currentSlide + total) % total);

    // Semicircle trajectory — adjusted to fit within container
    const angle = (diff / total) * Math.PI;
    const radiusX = 35;
    const radiusY = 30;
    const centerX = 50;
    const centerY = 50;

    const x = centerX + Math.cos(angle - Math.PI / 2) * radiusX;
    const y = centerY - Math.sin(angle - Math.PI / 2) * radiusY;

    const scale = diff === 0 ? 1 : diff === 1 || diff === total - 1 ? 0.7 : 0.5;
    const opacity = diff === 0 ? 1 : diff === 1 || diff === total - 1 ? 0.6 : 0.25;
    const zIndex = diff === 0 ? 30 : diff === 1 || diff === total - 1 ? 20 : 10;

    return { x, y, scale, opacity, zIndex };
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 min-h-[600px] lg:h-[calc(100vh-116px)]">
      {/* Subtle background grid */}
      <div className="absolute inset-0 pointer-events-none opacity-20" style={{
        backgroundImage: `
          linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px',
      }} />
      
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/5 rounded-full blur-3xl" />
      </div>

      {/* Content */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-0 lg:h-full">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center lg:h-full">
          {/* Left side — animated text */}
          <div className="relative z-10">
            <div
              key={currentSlide + '-badge'}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs sm:text-sm font-medium rounded-full mb-4 sm:mb-5 animate-fade-in-up"
            >
              <Zap size={14} />
              {slide.badge || 'Изоком Пласт'}
            </div>

            <h1
              key={currentSlide + '-title'}
              className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold text-white leading-tight mb-3 sm:mb-4"
            >
              {slide.title.split(' ').map((word, i) => (
                <span
                  key={`${currentSlide}-${i}`}
                  className="inline-block mr-2 sm:mr-3 animate-slide-in-word"
                  style={{ animationDelay: `${100 + i * 100}ms` }}
                >
                  {i === slide.title.split(' ').length - 1 ? (
                    <span className="text-brand-500 relative">
                      {word}
                      <span className="absolute -bottom-1 left-0 right-0 h-1 bg-brand-500/30 rounded-full animate-scale-in" style={{ animationDelay: `${500 + i * 100}ms` }} />
                    </span>
                  ) : (
                    word
                  )}
                </span>
              ))}
            </h1>

            <p
              key={currentSlide + '-subtitle'}
              className="text-base sm:text-xl text-gray-300 mb-2 animate-fade-in-up"
              style={{ animationDelay: '300ms' }}
            >
              {slide.subtitle}
            </p>

            <p
              key={currentSlide + '-desc'}
              className="text-sm sm:text-lg text-gray-400 mb-4 sm:mb-6 leading-relaxed max-w-lg animate-fade-in-up"
              style={{ animationDelay: '400ms' }}
            >
              {slide.description}
            </p>

            <div
              key={currentSlide + '-buttons'}
              className="flex flex-col sm:flex-row gap-3 animate-fade-in-up"
              style={{ animationDelay: '500ms' }}
            >
              {slide.primaryButtonText && (
                <LinkButton
                  to={slide.primaryButtonLink || '/products'}
                  variant="primary"
                  size="lg"
                  iconRight={<ArrowRight size={18} />}
                  fullWidth
                >
                  {slide.primaryButtonText}
                </LinkButton>
              )}
              {slide.secondaryButtonText && (
                <LinkButton
                  to={slide.secondaryButtonLink || '/request'}
                  variant="outline"
                  size="lg"
                  fullWidth
                >
                  {slide.secondaryButtonText}
                </LinkButton>
              )}
            </div>
          </div>

          {/* Right side — Mobile slider */}
          <div className="lg:hidden mt-8">
            <div className="relative">
              {/* Mobile card */}
              <div className={`relative bg-gray-800 rounded-2xl p-4 transition-all duration-500 ${
                'shadow-2xl shadow-brand-600/30 border-2 border-brand-500/50'
              }`}>
                <div className="absolute -top-2 -right-2 w-3 h-3 bg-brand-500 rounded-full animate-pulse" />
                {slide.image ? (
  <img src={slide.image} alt={slide.title} className="w-full aspect-[4/3] object-cover rounded-xl" />
) : (
  <ProductImage type="pipe-pe" className="aspect-[4/3] rounded-xl" />
)}
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  {slide.stats.map((stat, j) => (
                    <div key={j} className="text-center p-1.5 rounded-lg bg-brand-500/20">
                      <div className="text-sm font-bold text-brand-400">{stat.value}</div>
                      <div className="text-[9px] text-gray-500">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mobile navigation */}
              <div className="flex items-center justify-center gap-3 mt-4">
                <button
                  onClick={prevSlide}
                  disabled={isAnimating}
                  className="w-10 h-10 bg-gray-800/90 backdrop-blur-sm rounded-full shadow-lg border border-white/10 flex items-center justify-center text-gray-300 hover:text-brand-400 hover:border-brand-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Предыдущий слайд"
                >
                  <ArrowLeft size={16} />
                </button>
                
                <div className="flex items-center gap-2">
                  {slides.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        if (!isAnimating) {
                          setIsAnimating(true);
                          setCurrentSlide(i);
                          setTimeout(() => setIsAnimating(false), 1000);
                        }
                      }}
                      className={`transition-all duration-300 rounded-full ${
                        i === currentSlide
                          ? 'w-8 h-2 bg-brand-500'
                          : 'w-2 h-2 bg-gray-600 hover:bg-gray-500'
                      }`}
                    />
                  ))}
                </div>

                <button
                  onClick={nextSlide}
                  disabled={isAnimating}
                  className="w-10 h-10 bg-gray-800/90 backdrop-blur-sm rounded-full shadow-lg border border-white/10 flex items-center justify-center text-gray-300 hover:text-brand-400 hover:border-brand-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Следующий слайд"
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Right side — Desktop semicircle slider */}
          <div className="hidden lg:block relative h-full max-h-[550px]">
            {/* Semicircle track */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ opacity: 0.1 }}>
              <path
                d="M 50 450 Q 50 100 400 100"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="8 4"
                className="text-brand-600"
              />
            </svg>

            {slides.map((s, i) => {
              const pos = getSlidePosition(i);
              const isActive = i === currentSlide;
              return (
                <div
                  key={i}
                  className="absolute transition-all duration-1000 ease-out"
                  style={{
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    transform: `translate(-50%, -50%) scale(${pos.scale})`,
                    opacity: pos.opacity,
                    zIndex: pos.zIndex,
                  }}
                >
                  <div className={`relative bg-gray-800 rounded-2xl p-4 w-64 transition-all duration-500 ${
                    isActive
                      ? 'shadow-2xl shadow-brand-600/30 border-2 border-brand-500/50'
                      : 'shadow-lg border border-white/10'
                  }`}>
                    {isActive && (
                      <div className="absolute -top-2 -right-2 w-3 h-3 bg-brand-500 rounded-full animate-pulse" />
                    )}
                    {s.image ? (
  <img src={s.image} alt={s.title} className="w-full aspect-[4/3] object-cover rounded-xl" />
) : (
  <ProductImage type="pipe-pe" className="aspect-[4/3] rounded-xl" />
)}
                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      {s.stats.map((stat, j) => (
                        <div key={j} className={`text-center p-1.5 rounded-lg transition-colors ${
                          isActive ? 'bg-brand-500/20' : 'bg-white/5'
                        }`}>
                          <div className={`text-sm font-bold transition-colors ${isActive ? 'text-brand-400' : 'text-gray-300'}`}>{stat.value}</div>
                          <div className="text-[9px] text-gray-500">{stat.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Navigation buttons */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex w-full pl-20 justify-between gap-3 z-99">
              <button
                onClick={prevSlide}
                disabled={isAnimating}
                className="w-10 h-10 bg-gray-800/90 backdrop-blur-sm rounded-full shadow-lg border border-white/10 flex items-center justify-center text-gray-300 hover:text-brand-400 hover:border-brand-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Предыдущий слайд"
              >
                <ArrowLeft size={10} />
              </button>
              
              {/* <div className="flex items-center gap-2 bg-gray-800/80 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg border border-white/10">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      if (!isAnimating) {
                        setIsAnimating(true);
                        setCurrentSlide(i);
                        setTimeout(() => setIsAnimating(false), 1000);
                      }
                    }}
                    className={`transition-all duration-300 rounded-full ${
                      i === currentSlide
                        ? 'w-8 h-2 bg-brand-500'
                        : 'w-2 h-2 bg-gray-600 hover:bg-gray-500'
                    }`}
                  />
                ))}
              </div>  */}

              <button
                onClick={nextSlide}
                disabled={isAnimating}
                className="w-10 h-10 bg-gray-800/90 backdrop-blur-sm rounded-full shadow-lg border border-white/10 flex items-center justify-center text-gray-300 hover:text-brand-400 hover:border-brand-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Следующий слайд"
              >
                <ArrowRight size={10} />
              </button>
            </div>

            {/* Vertical progress bar */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 w-1 h-32 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="w-full bg-brand-600 rounded-full transition-all duration-300"
                style={{ height: `${((currentSlide + 1) / slides.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
