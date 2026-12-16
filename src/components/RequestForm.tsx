import { useState } from 'react';
import {
  apiSubmitContactForm,
  apiSubmitQuoteForm,
  apiSubmitConsultationForm,
  apiSubmitQuoteWithAttachment,
  ApiError,
} from '../lib/api';
import type { FormSubmitResult } from '../lib/api';

export type RequestFormType = 'quote' | 'contact' | 'consultation';

interface RequestFormProps {
  compact?: boolean;
  formType?: RequestFormType;
  /** URL страницы, с которой отправляется форма (source_url) */
  sourceUrl?: string;
  /** Версия согласия (consent_version) */
  consentVersion?: string;
  /** Контекст/product — для quote */
  product?: string;
  context?: string;
  /** Показывать поле вложения (только для quote) */
  withAttachment?: boolean;
  /** Колбэк после успешной отправки */
  onSuccess?: (res: FormSubmitResult) => void;
}

export default function RequestForm({
  compact = false,
  formType = 'quote',
  sourceUrl,
  consentVersion = '1.0',
  product,
  context,
  withAttachment = false,
  onSuccess,
}: RequestFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');
  const [question, setQuestion] = useState('');
  const [consent, setConsent] = useState(false);
  const [attachment, setAttachment] = useState<File | null>(null);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('Укажите имя'); return; }
    if (!consent) { setError('Необходимо согласие на обработку персональных данных'); return; }
    if (formType === 'consultation' && !question.trim()) { setError('Укажите вопрос'); return; }
    if (formType === 'quote' && !message.trim() && !attachment) { setError('Опишите задачу или приложите файл'); return; }

    setSending(true);
    try {
      const src = sourceUrl ?? (typeof window !== 'undefined' ? window.location.href : '');
      const base = {
        name: name.trim(),
        consent: true,
        consent_version: consentVersion,
        source_url: src,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
      };

      let res: FormSubmitResult;
      if (formType === 'contact') {
        res = await apiSubmitContactForm({ ...base, message: message.trim() || undefined });
      } else if (formType === 'consultation') {
        res = await apiSubmitConsultationForm({ ...base, question: question.trim() });
      } else {
        const quotePayload = {
          ...base,
          company: company.trim() || undefined,
          message: message.trim() || undefined,
          product: product?.trim() || undefined,
          context: context?.trim() || undefined,
        };
        if (withAttachment && attachment) {
          res = await apiSubmitQuoteWithAttachment(quotePayload, attachment);
        } else {
          res = await apiSubmitQuoteForm(quotePayload);
        }
      }

      setDone(true);
      onSuccess?.(res);
      // сброс
      setName(''); setPhone(''); setEmail(''); setCompany(''); setMessage(''); setQuestion('');
      setConsent(false); setAttachment(null);
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.status === 422) setError('Проверьте заполнение полей: ' + e.message);
        else if (e.status === 429) setError('Слишком много попыток. Попробуйте позже.');
        else setError(e.message);
      } else {
        setError(e instanceof Error ? e.message : 'Не удалось отправить форму');
      }
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-sm text-green-300">
        Спасибо! Заявка отправлена. Мы свяжемся с вами в течение рабочего дня.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={compact ? 'space-y-3' : 'space-y-4'}>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Ваше имя *"
        className="w-full bg-gray-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500/50"
      />
      <div className="grid sm:grid-cols-2 gap-3">
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Телефон"
          className="w-full bg-gray-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500/50"
        />
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          placeholder="Email"
          className="w-full bg-gray-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500/50"
        />
      </div>

      {formType === 'quote' && (
        <input
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Компания"
          className="w-full bg-gray-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500/50"
        />
      )}

      {formType === 'consultation' ? (
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ваш вопрос *"
          rows={3}
          className="w-full bg-gray-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500/50"
        />
      ) : (
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={formType === 'quote' ? 'Опишите задачу / спецификацию' : 'Сообщение'}
          rows={3}
          className="w-full bg-gray-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500/50"
        />
      )}

      {formType === 'quote' && withAttachment && (
        <div>
          <input
            type="file"
            onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-gray-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-white/10 file:text-white hover:file:bg-white/20"
          />
          {attachment && <p className="text-[11px] text-gray-500 mt-1">{attachment.name}</p>}
        </div>
      )}

      <label className="flex items-start gap-2 text-xs text-gray-400">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 accent-brand-500"
        />
        <span>
          Я согласен на обработку персональных данных и принимаю политику конфиденциальности.
        </span>
      </label>

      {error && <p className="text-xs text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={sending}
        className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg px-5 py-3 transition-colors"
      >
        {sending ? 'Отправка…' : 'Отправить заявку'}
      </button>
    </form>
  );
}