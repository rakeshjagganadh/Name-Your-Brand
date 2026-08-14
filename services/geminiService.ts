
import { BrandConcept, UserInput } from '../types';

export const generateBrandConcepts = async (input: UserInput): Promise<BrandConcept[]> => {
    try {
        const response = await fetch('/api/generateBrandConcepts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input)
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to generate concepts');
        }
        return await response.json();
    } catch (error) {
        console.error("Error generating brand concepts:", error);
        throw error;
    }
};

export const enhanceConceptSVG = async (baseSvg: string, brandName: string): Promise<string> => {
    try {
        const response = await fetch('/api/enhanceConceptSVG', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ baseSvg, brandName })
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to enhance SVG');
        }
        const result = await response.json();
        return result.logoSvg;
    } catch(error) {
        console.error("Error enhancing SVG:", error);
        throw error;
    }
};

export const generateCanvasSuggestions = async (
    userInput: UserInput,
    baseImage: { data: string, mimeType: string },
    instruction: string
): Promise<{ type: 'image' | 'svg', imageData?: string, svgData?: string }> => {
    try {
        const response = await fetch('/api/generateCanvasSuggestions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userInput, baseImage, instruction })
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to generate canvas suggestions');
        }
        return await response.json();
    } catch (error) {
        console.error("Error generating canvas suggestions:", error);
        throw error;
    }
};

export const generateKeywords = async (businessIdea: string): Promise<string[]> => {
    try {
        const response = await fetch('/api/generateKeywords', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ businessIdea })
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to generate keywords');
        }
        return await response.json();
    } catch (error) {
        console.error("Error generating keywords:", error);
        return [];
    }
};