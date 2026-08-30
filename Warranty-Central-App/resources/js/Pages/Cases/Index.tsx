import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';

export default function Index() {
    return (
        <AuthenticatedLayout>
            <Head title="Cases" />
            <div className="max-w-7xl mx-auto flex flex-col gap-section-gap">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="font-headline-lg text-headline-lg text-on-surface">Cases Management</h1>
                        <p className="font-body-md text-body-md text-secondary mt-1">
                            This page is under construction.
                        </p>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
