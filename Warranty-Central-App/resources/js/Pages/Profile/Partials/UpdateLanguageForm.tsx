import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import SelectInput from '@/Components/SelectInput';
import { useForm, usePage } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { useTranslation } from 'react-i18next';

export default function UpdateLanguageForm({
    className = '',
}: {
    className?: string;
}) {
    const user = usePage().props.auth.user;
    const { t, i18n } = useTranslation();

    const { data, setData, patch, errors, processing, recentlySuccessful } =
        useForm({
            locale: user.locale || 'en',
        });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        patch(route('profile.update-language'), {
            preserveScroll: true,
            onSuccess: () => {
                i18n.changeLanguage(data.locale);
            }
        });
    };

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-medium text-gray-900">
                    {t('settings.language_preference', 'Language Preference')}
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                    {t('settings.language_desc', 'Update your preferred language for the system interface.')}
                </p>
            </header>

            <form onSubmit={submit} className="mt-6 space-y-6">
                <div>
                    <InputLabel htmlFor="locale" value={t('settings.language', 'Language')} />

                    <SelectInput
                        id="locale"
                        value={data.locale}
                        onChange={(val) => setData('locale', val.toString())}
                        className="mt-1 block w-full"
                        options={[
                            { value: 'en', label: 'English' },
                            { value: 'vi', label: 'Tiếng Việt' }
                        ]}
                    />

                    <InputError className="mt-2" message={errors.locale} />
                </div>

                <div className="flex items-center gap-4">
                    <PrimaryButton disabled={processing}>{t('common.save')}</PrimaryButton>

                    {recentlySuccessful && (
                        <p className="text-sm text-gray-600">
                            {t('common.saved', 'Saved.')}
                        </p>
                    )}
                </div>
            </form>
        </section>
    );
}
