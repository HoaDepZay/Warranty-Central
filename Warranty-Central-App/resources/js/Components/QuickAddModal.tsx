import Modal from './Modal';
import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';

interface QuickAddModalProps {
    show: boolean;
    onClose: () => void;
    title: string;
    label: string;
    submitUrl: string;
}

export default function QuickAddModal({ show, onClose, title, label, submitUrl }: QuickAddModalProps) {
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        name: ''
    });

    useEffect(() => {
        if (show) {
            reset();
            clearErrors();
        }
    }, [show]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(submitUrl, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                onClose();
            }
        });
    };

    return (
        <Modal show={show} onClose={onClose} maxWidth="sm">
            <div className="p-6">
                <h2 className="font-headline-md text-on-surface mb-4">{title}</h2>
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <div>
                        <label className="block text-label-md text-secondary mb-1">{label} *</label>
                        <input
                            type="text"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                            required
                            autoFocus
                        />
                        {errors.name && <div className="text-error-rose text-sm mt-1">{errors.name}</div>}
                    </div>
                    <div className="flex justify-end gap-2 mt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-secondary border border-surface-border rounded hover:bg-row-hover transition-colors font-medium"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-medium disabled:opacity-50"
                        >
                            Lưu
                        </button>
                    </div>
                </form>
            </div>
        </Modal>
    );
}
