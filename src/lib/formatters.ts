import type { Language } from './types';

const localeByLanguage: Record<Language, string> = {
  pt: 'pt-GW',
  en: 'en-GB',
  fr: 'fr-FR',
};

export function formatXOF(amount: number, language: Language = 'pt'): string {
  return new Intl.NumberFormat(localeByLanguage[language], {
    style: 'decimal',
    maximumFractionDigits: 0,
  }).format(amount) + ' FCFA';
}

export function normalizeGwPhone(input: string): string {
  const trimmed = input.trim();
  if (!trimmed || !/^\+?[\d\s]+$/.test(trimmed)) {
    return '';
  }

  const digits = trimmed.replace(/\D/g, '');
  const localNumber = trimmed.startsWith('+')
    ? digits.length === 12 && digits.startsWith('245') ? digits.slice(3) : ''
    : digits.length === 12 && digits.startsWith('245')
      ? digits.slice(3)
      : digits.length === 9
        ? digits
        : '';

  if (!/^(?:92|95|96|97)\d{7}$/.test(localNumber)) {
    return '';
  }

  return `245${localNumber}`;
}

export function isValidGwPhone(input: string): boolean {
  return normalizeGwPhone(input) !== '';
}

export function formatGwPhone(input: string): string {
  const normalized = normalizeGwPhone(input);
  if (!normalized) {
    return '';
  }

  const localNumber = normalized.slice(3);
  return `+245 ${localNumber.slice(0, 3)} ${localNumber.slice(3, 5)} ${localNumber.slice(5, 7)} ${localNumber.slice(7)}`;
}
