import { useState, useEffect } from 'react';

interface PartImage {
    id: number;
    image_url: string;
    is_primary: boolean;
}

export function usePartGallery(images?: PartImage[], initialImageUrl?: string | null) {
    const [selectedImage, setSelectedImage] = useState<string | null>(initialImageUrl || null);

    useEffect(() => {
        if (!selectedImage && images && images.length > 0) {
            const primary = images.find(img => img.is_primary);
            setSelectedImage(primary ? primary.image_url : images[0].image_url);
        }
    }, [images, selectedImage]);

    return {
        selectedImage,
        setSelectedImage
    };
}
