'use client';

import { type FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LockKeyhole, Mail, Store } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { ApiError } from '@/lib/api';
import { isValidGwPhone, normalizeGwPhone } from '@/lib/formatters';
import { SITE_CONFIG } from '@/lib/siteConfig';

type AccountType = 'vendor' | 'admin';

const inputClassName = 'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/10';

export default function SignUpPage() {
  const { t, signUp } = useStore();
  const router = useRouter();
  const [accountType, setAccountType] = useState<AccountType>('vendor');
  const [fullName, setFullName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [locationOrCategory, setLocationOrCategory] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!isValidGwPhone(phone)) {
      setError(t.account.phoneInvalid);
      return;
    }
    setIsSubmitting(true);

    try {
      const user = await signUp({
        role: accountType,
        fullName,
        email,
        password,
        phone: normalizeGwPhone(phone),
        storeName,
        productCategory: locationOrCategory,
      });

      setSuccess(t.account.accountCreated);
      router.push(user.role === 'admin' ? '/admin' : '/admin/products');
    } catch (caughtError) {
      const code = caughtError instanceof ApiError ? caughtError.code : undefined;
      setError(
        code === 'emailExists'
          ? t.account.emailExists
          : code === 'phone_invalid'
            ? t.account.phoneInvalid
            : code === 'database_unavailable'
              ? t.account.serviceUnavailable
              : t.account.accountCreationError
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[70vh] bg-gradient-to-b from-orange-50/70 to-slate-50 px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-gray-600 transition hover:text-brand-orange">
          <ArrowLeft className="h-4 w-4" />
          {t.account.backHome}
        </Link>

        <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl shadow-orange-900/5">
          <div className="p-6 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-orange">{SITE_CONFIG.storeName} .GW</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-900 sm:text-4xl">{t.account.signUpTitle}</h1>
            <p className="mt-2 text-sm leading-6 text-gray-500">{t.account.signUpSubtitle}</p>

            <form onSubmit={handleSubmit}>
              <div className="mt-7 flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-orange text-white">
                  <Store className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-gray-900">{t.account.vendor}</p>
                  <p className="mt-0.5 text-xs leading-5 text-gray-600">{t.account.vendorDescription}</p>
                </div>
              </div>

              <div className="mt-7 grid gap-x-4 gap-y-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-gray-700">{t.account.fullName}</span>
                  <input type="text" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required placeholder={t.account.fullNameVendorPlaceholder} className={inputClassName} />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-gray-700">{t.account.storeName}</span>
                  <span className="relative block">
                    <Store className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input type="text" autoComplete="organization" value={storeName} onChange={(event) => setStoreName(event.target.value)} required placeholder={t.account.storeNamePlaceholder} className={`${inputClassName} pl-10`} />
                  </span>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-gray-700">{t.account.email}</span>
                  <span className="relative block">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder={t.account.emailPlaceholder} className={`${inputClassName} pl-10`} />
                  </span>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-gray-700">{t.account.phone}</span>
                  <span className="flex">
                    <span className="inline-flex items-center rounded-l-xl border border-r-0 border-gray-200 bg-gray-100 px-3 text-sm font-semibold text-gray-600">
                      +245
                    </span>
                    <input
                      type="tel"
                      autoComplete="tel-national"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      onInvalid={(event) => event.currentTarget.setCustomValidity(t.account.phoneInvalid)}
                      onInput={(event) => event.currentTarget.setCustomValidity('')}
                      required
                      pattern="[0-9\s]{9,12}"
                      aria-describedby="phone-hint"
                      placeholder="956 15 34 64"
                      className={`${inputClassName} rounded-l-none`}
                    />
                  </span>
                  <span id="phone-hint" className="mt-1 block text-xs text-gray-500">{t.account.phonePrefixHint}</span>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-gray-700">{t.account.category}</span>
                  <input type="text" value={locationOrCategory} onChange={(event) => setLocationOrCategory(event.target.value)} required placeholder={t.account.categoryPlaceholder} className={inputClassName} />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-sm font-semibold text-gray-700">{t.account.password}</span>
                  <span className="relative block">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} className={`${inputClassName} pl-10`} />
                  </span>
                </label>
              </div>


              {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              {success && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}

              <button type="submit" disabled={isSubmitting} className="mt-5 w-full rounded-xl bg-brand-orange px-4 py-3.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300">
                {isSubmitting ? t.account.creatingAccount : t.account.signUpAction}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-600">
              {t.account.haveAccount}{' '}
              <Link href="/sign-in" className="font-bold text-brand-orange hover:underline">{t.nav.signIn}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
