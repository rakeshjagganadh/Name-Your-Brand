import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import path from 'path';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

function getAIClient() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY environment variable is not set.");
    }
    return new GoogleGenAI({
        apiKey,
        httpOptions: {
            headers: {
                'User-Agent': 'aistudio-build',
            },
        },
    });
}

const brandConceptSchema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING, description: 'The brand name.' },
        rationale: { type: Type.STRING, description: 'A one-sentence justification for the name.' },
        logoSvg: { 
            type: Type.STRING, 
            description: `A complete, self-contained SVG string with viewBox="0 0 400 240". It must include a background <rect width="400" height="240">. Text must be perfectly centered (text-anchor="middle", dominant-baseline="middle") using <text x="200" y="120">. Text must use textLength="360" and lengthAdjust="spacingAndGlyphs" to prevent overflow.`
        },
    },
    required: ['name', 'rationale', 'logoSvg']
};

app.post('/api/generateBrandConcepts', async (req, res) => {
    try {
        const ai = getAIClient();
        const input = req.body;
        
        let regionInstruction = '';
        if (input.marketRegion?.toLowerCase().includes('india')) {
            regionInstruction = 'The names should be culturally resonant for the Indian market, potentially using a mix of English, Hindi, or other Indian languages (Hinglish).';
        } else if (input.marketRegion?.toLowerCase() === 'global' || input.marketRegion?.toLowerCase().includes('us') || input.marketRegion?.toLowerCase().includes('europe')) {
            regionInstruction = 'The names should have global appeal, primarily using English words that are easy to pronounce and remember internationally.';
        } else {
            regionInstruction = `The names should be suitable for the ${input.marketRegion} market.`;
        }

        const prompt = `
        Act as a world-renowned branding expert with 50+ years of experience. Your task is to generate 9 unique and compelling brand concepts tailored to the user's specifications.
        
        **User Brief:**
        - Business Idea: "${input.businessIdea}"
        - Keywords: ${input.keywords?.join(', ') || ''}
        - Tone: ${input.tone}
        - Market Region: ${input.marketRegion}
        - Category: ${input.category}

        **Branding Guidelines:**
        - Naming Strategy: ${regionInstruction}
        - The brand name should be memorable, unique, and align with the specified tone.

        For each of the 9 concepts, provide a brand name, a short rationale explaining why the name is a good fit, and a complete SVG logo.

        **SVG Rules (Strictly Enforce):**
        1.  The SVG must have a \`viewBox="0 0 400 240"\`.
        2.  It MUST include a background rectangle: \`<rect width="400" height="240" fill="..." />\`. Choose a modern, dark color for the fill.
        3.  The brand name text MUST be perfectly centered using \`<text x="200" y="120" ...>\`.
        4.  The text element must have \`text-anchor="middle"\` and \`dominant-baseline="middle"\`.
        5.  The text element must have \`textLength="360"\` and \`lengthAdjust="spacingAndGlyphs"\` to ensure it fits perfectly within the container.
        6.  Use a modern sans-serif font family like 'Inter' or 'Helvetica'.
        7.  Choose a visually appealing, high-contrast color for the text against the dark background.
        8.  The SVG code must be a single, complete string.
        `;

        const response = await ai.models.generateContent({
            model: "gemini-3.7-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: brandConceptSchema,
                },
            },
        });

        const jsonStr = response.text?.trim() || "[]";
        const concepts = JSON.parse(jsonStr);
        res.json(concepts);
    } catch (error: any) {
        console.error("Error generating brand concepts:", error);
        res.status(500).json({ error: error.message || "Failed to generate brand concepts" });
    }
});

app.post('/api/enhanceConceptSVG', async (req, res) => {
    try {
        const ai = getAIClient();
        const { baseSvg, brandName } = req.body;
        const prompt = `
        Act as an expert graphic designer. You are given an existing SVG logo. Your task is to enhance it by improving its typography and color palette.
        The brand name must remain exactly the same.

        Brand Name: "${brandName}"
        Existing SVG:
        \`\`\`xml
        ${baseSvg}
        \`\`\`

        Improve the design. You can change the font-family, font-weight, text color, and background color.
        You must follow the original SVG structure and rules.

        **SVG Rules (Strictly Enforce):**
        1.  The SVG must have a \`viewBox="0 0 400 240"\`.
        2.  It MUST include a background rectangle: \`<rect width="400" height="240" fill="..." />\`.
        3.  The brand name text MUST be perfectly centered using \`<text x="200" y="120" ...>\`.
        4.  The text element must have \`text-anchor="middle"\` and \`dominant-baseline="middle"\`.
        5.  The text element must have \`textLength="360"\` and \`lengthAdjust="spacingAndGlyphs"\`.
        6.  The SVG code must be a single, complete string.
        `;
        
        const response = await ai.models.generateContent({
            model: "gemini-3.7-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        logoSvg: { type: Type.STRING },
                    },
                    required: ['logoSvg']
                },
            },
        });
        const jsonStr = response.text?.trim() || "{}";
        const result = JSON.parse(jsonStr);
        res.json({ logoSvg: result.logoSvg });
    } catch (error: any) {
        console.error("Error enhancing SVG:", error);
        res.status(500).json({ error: error.message || "Failed to enhance SVG" });
    }
});

app.post('/api/generateCanvasSuggestions', async (req, res) => {
    try {
        const ai = getAIClient();
        const { userInput, baseImage, instruction } = req.body;
        const prompt = `
        You are a world-class AI design agent. A user is customizing their brand logo and visual identity on a design canvas.
        Your task is to take the current brand brief and the user's instruction to generate a new, high-quality, professional SVG graphic/logo/mockup.

        **User Brief:**
        - Business Idea: "${userInput?.businessIdea || ''}"
        - Keywords: ${userInput?.keywords?.join(', ') || ''}
        - Tone: ${userInput?.tone || ''}

        **User's Design Instruction:** "${instruction}"

        **Examples of instructions and how to fulfill them in SVG:**
        - If they ask for a "t-shirt mockup", generate a clean SVG depicting a modern t-shirt silhouette or card with the brand logo realistically placed on the chest.
        - If they ask for a "dark background" or "dark mode", create a version with a sleek dark slate/charcoal background and high-contrast glowing elements.
        - If they ask to "add an icon", "mountain graphic", "leaf", "spark", "geometric badge", or "abstract emblem", incorporate clean SVG path iconography and balanced layout.
        - If they ask for "badge", "stamp", "sticker", or "circular logo", craft a rounded circular emblem layout with text on path or surrounding borders.

        **SVG Rules (Strictly Enforce):**
        1. The SVG must have viewBox="0 0 400 240".
        2. It MUST include a background <rect width="400" height="240" fill="..." />.
        3. All graphics, paths, and text must be self-contained, beautifully aligned, and high contrast.
        4. Return a valid, complete SVG code string.
        `;

        const response = await ai.models.generateContent({
            model: "gemini-3.7-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        svgData: { 
                            type: Type.STRING, 
                            description: 'A complete, self-contained SVG string with viewBox="0 0 400 240" fulfilling the user request.' 
                        },
                    },
                    required: ['svgData']
                },
            },
        });

        const jsonStr = response.text?.trim() || "{}";
        const result = JSON.parse(jsonStr);
        if (result.svgData) {
            res.json({ type: 'svg', svgData: result.svgData });
        } else {
            res.status(500).json({ error: "Failed to generate design graphic" });
        }
    } catch (error: any) {
        console.error("Error generating canvas suggestions:", error);
        res.status(500).json({ error: error.message || "Failed to generate canvas suggestion" });
    }
});

const keywordCache = new Map<string, string[]>();

function extractLocalKeywords(idea: string): string[] {
    const stopwords = new Set([
        'a', 'an', 'the', 'and', 'or', 'for', 'with', 'in', 'on', 'at', 'to', 'of', 'by', 'from',
        'is', 'are', 'was', 'were', 'app', 'platform', 'service', 'business', 'website', 'startup',
        'that', 'this', 'into', 'your', 'their', 'our', 'help', 'makes', 'making', 'build'
    ]);
    const words = idea
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 2 && !stopwords.has(w));
    
    const unique = Array.from(new Set(words));
    return unique.slice(0, 6);
}

app.post('/api/generateKeywords', async (req, res) => {
    try {
        const { businessIdea } = req.body;
        if (!businessIdea || typeof businessIdea !== 'string') {
            return res.json([]);
        }

        const normalized = businessIdea.trim().toLowerCase();
        if (keywordCache.has(normalized)) {
            return res.json(keywordCache.get(normalized));
        }

        let keywords: string[] = [];
        try {
            const ai = getAIClient();
            const prompt = `Based on the following business idea, generate 5 to 7 relevant keywords.
These keywords should be descriptive terms or concepts related to the business, not brand names. They should be short and concise.
For example, for "10 min food delivery app", good keywords would be "quick delivery", "fast food", "meal service", "convenience".
Avoid creating catchy or branded phrases. Return them as a JSON array of strings.

Business Idea: "${businessIdea}"`;

            const response = await ai.models.generateContent({
                model: "gemini-3.7-flash",
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                    },
                },
            });
            const jsonStr = response.text?.trim() || "[]";
            const parsed = JSON.parse(jsonStr);
            if (Array.isArray(parsed) && parsed.length > 0) {
                keywords = parsed.map(kw => kw.replace(/^\+\s*/, ''));
            }
        } catch (apiErr: any) {
            console.warn("Gemini API keyword call failed, using smart heuristic fallback:", apiErr?.message);
            keywords = extractLocalKeywords(businessIdea);
        }

        if (keywords.length === 0) {
            keywords = extractLocalKeywords(businessIdea);
        }

        keywordCache.set(normalized, keywords);
        res.json(keywords);
    } catch (error: any) {
        console.error("Error generating keywords:", error);
        res.json(extractLocalKeywords(req.body?.businessIdea || ''));
    }
});

async function startServer() {
    if (process.env.NODE_ENV !== "production") {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: "spa",
        });
        app.use(vite.middlewares);
    } else {
        const distPath = path.join(process.cwd(), 'dist');
        app.use(express.static(distPath));
        app.get('*all', (req, res) => {
            res.sendFile(path.join(distPath, 'index.html'));
        });
    }

    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

startServer();

