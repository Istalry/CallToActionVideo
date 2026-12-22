import type { CTAState } from '../store/useStore';

/** An uploaded image is a blob: URL that dies with the window. A data: URL holds the image itself. */
const toDataUrl = async (url: string | null): Promise<string | null> => {
    if (!url?.startsWith('blob:')) return url;
    const blob = await (await fetch(url)).blob();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Failed to read the image'));
        reader.readAsDataURL(blob);
    });
};

/** The whole design as JSON, images included, so it can be opened again after a restart. */
export const serializeDesign = async (state: CTAState): Promise<string> => {
    const [imageUrl, particleImage] = await Promise.all([toDataUrl(state.imageUrl), toDataUrl(state.particles.image)]);
    return JSON.stringify({ ...state, imageUrl, particles: { ...state.particles, image: particleImage } });
};
