import { useCallback, useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { renderFrame, type Particle, type RenderAssets } from '../features/generator/renderLoop';

export const useCanvasRender = (
    canvasRef: React.RefObject<HTMLCanvasElement | null>,
    isPaused: boolean = false
) => {
    const state = useStore();
    const { imageUrl, format } = state;

    const animationRef = useRef<number>(0);
    const imageRef = useRef<HTMLImageElement | null>(null);
    const cursorRef = useRef<HTMLImageElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const particleImageRef = useRef<HTMLImageElement | null>(null);
    const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null); // Ref for scratch canvas

    // Read when a frame is drawn or an export starts, so it always returns the loaded images.
    const getAssets = useCallback((): RenderAssets => ({
        image: imageRef.current,
        cursor: cursorRef.current,
        particleImage: particleImageRef.current,
        scratchCanvas: scratchCanvasRef.current
    }), []);

    useEffect(() => {
        if (imageUrl) {
            const img = new Image();
            img.src = imageUrl;
            img.onload = () => {
                imageRef.current = img;
            };
        } else {
            imageRef.current = null;
        }
    }, [imageUrl]);

    // Load particle image
    useEffect(() => {
        if (state.particles.image) {
            const img = new Image();
            img.src = state.particles.image;
            img.onload = () => {
                particleImageRef.current = img;
            };
        } else {
            particleImageRef.current = null;
        }
    }, [state.particles.image]);

    // Load cursor image
    useEffect(() => {
        const cursorImg = new Image();
        cursorImg.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGZpbGw9IiNGRkYiIGQ9Ik0wIDBsMTEuMzcyIDI5Ljk1NiAzLjg2Ny04LjA5NCA5LjQ2NCA4LjA5NCAzLjI1NS0zLjgwNC05LjQ2Mi04LjA5NSA5LjU0Ni0xLjQ0NXoiLz48cGF0aCBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBkPSdNMCAwbDExLjM3MiAyOS45NTYgMy44NjctOC4wOTQgOS40NjQgOC4wOTQgMy4yNTUtMy44MDQtOS40NjItOC4wOTUgOS41NDYtMS40NDV6Jy8+PC9nPjwvc3ZnPg==';
        cursorImg.onload = () => {
            cursorRef.current = cursorImg;
        };

        // Initialize scratch canvas
        scratchCanvasRef.current = document.createElement('canvas');
    }, []);

    useEffect(() => {
        const render = (time: number) => {
            const canvas = canvasRef.current;
            if (!canvas) return;

            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // Dimensions - FIXED: Force 720p for preview to save GPU usage
            // const { width: baseW, height: baseH } = getBaseDimensions();
            // Apply Supersampling (Preview always 1x or limited)
            // FIXED: Force 720p for preview to save GPU usage
            let physicalW = 1280;
            let physicalH = 720;

            if (format === 'portrait') {
                physicalW = 720;
                physicalH = 1280;
            }

            // Set Canvas Size
            if (canvas.width !== physicalW || canvas.height !== physicalH) {
                canvas.width = physicalW;
                canvas.height = physicalH;
            }

            // Calculate Scale
            // Logical Width is ~1920 (Landscape) or ~1080 (Portrait)
            // But we scale based on physical pixels vs base logical reference

            // Standard Reference Frame
            const logicalRefW = format === 'landscape' ? 1920 : 1080;
            const globalScale = physicalW / logicalRefW;

            renderFrame(
                ctx,
                physicalW,
                physicalH,
                time,
                state,
                getAssets(),
                particlesRef,
                globalScale
            );

            animationRef.current = requestAnimationFrame(render);
        };

        if (!isPaused) {
            animationRef.current = requestAnimationFrame(render);
        }

        return () => {
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
        };
    }, [state, format, isPaused, canvasRef, getAssets]);

    return { getAssets };
};
