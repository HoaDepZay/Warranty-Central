import { useTranslation } from 'react-i18next';
import { FormEvent } from 'react';

export default function UpdateLanguageForm({ className = '' }: { className?: string }) {
    const { t, i18n } = useTranslation();

    const changeLanguage = (e: FormEvent<HTMLSelectElement>) => {
        i18n.changeLanguage(e.currentTarget.value);
    };

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-medium text-gray-900">
                    Language Preference
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                    Update your account's language preference.
                </p>
            </header>

            <div className="mt-6">
                <label htmlFor="language" className="block text-sm font-medium text-gray-700">
                    Select Language
                </label>
                <select
                    id="language"
                    value={i18n.language}
                    onChange={changeLanguage}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                >
                    <option value="en">English (US)</option>
                    <option value="vi">Tiếng Việt (VI)</option>
                </select>
            </div>
        </section>
    );
}
