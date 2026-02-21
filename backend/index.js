import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'url';
import path from 'path';

// Resolve .env from project root (one level up from backend/)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json());

// Helper delay function
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

// --- Rate Limiting & Request Queue ---
class RequestQueue {
    constructor() {
        this.queue = [];
        this.processing = false;
        this.lastRequestTime = 0;
        this.minRequestInterval = 3000; // 3 seconds between requests
        this.requestsInLastMinute = [];
        this.maxRequestsPerMinute = 10; // Conservative limit for free tier
        this.failedRequests = 0;
        this.circuitBreakerTimeout = null;
    }

    canMakeRequest() {
        // Circuit breaker: if too many failures, pause for a while
        if (this.failedRequests >= 3) {
            console.log('🚨 Circuit breaker activated - too many failures');
            return false;
        }

        // Clean up old timestamps
        const oneMinuteAgo = Date.now() - 60000;
        this.requestsInLastMinute = this.requestsInLastMinute.filter(time => time > oneMinuteAgo);

        return this.requestsInLastMinute.length < this.maxRequestsPerMinute;
    }

    recordFailure() {
        this.failedRequests++;
        if (this.failedRequests >= 3) {
            console.log('⏸️  Too many failures, circuit breaker active for 30 seconds');
            clearTimeout(this.circuitBreakerTimeout);
            this.circuitBreakerTimeout = setTimeout(() => {
                console.log('✅ Circuit breaker reset');
                this.failedRequests = 0;
            }, 30000);
        }
    }

    recordSuccess() {
        this.failedRequests = Math.max(0, this.failedRequests - 1);
    }

    async enqueue(requestHandler) {
        return new Promise((resolve, reject) => {
            this.queue.push({ requestHandler, resolve, reject });
            this.processQueue();
        });
    }

    async processQueue() {
        if (this.processing || this.queue.length === 0) return;

        this.processing = true;

        while (this.queue.length > 0) {
            if (!this.canMakeRequest()) {
                console.log('⏳ Rate limit reached, waiting 15 seconds...');
                await delay(15000);
                continue;
            }

            const timeSinceLastRequest = Date.now() - this.lastRequestTime;
            if (timeSinceLastRequest < this.minRequestInterval) {
                await delay(this.minRequestInterval - timeSinceLastRequest);
            }

            const { requestHandler, resolve, reject } = this.queue.shift();

            try {
                this.lastRequestTime = Date.now();
                this.requestsInLastMinute.push(this.lastRequestTime);

                const result = await requestHandler();
                this.recordSuccess();
                resolve(result);
            } catch (error) {
                this.recordFailure();
                reject(error);
            }

            await delay(1000);
        }

        this.processing = false;
    }
}

const requestQueue = new RequestQueue();

// --- File Upload & Management Setup ---
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// --- Middleware ---
const requireAdmin = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No authorization header' });

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
        return res.status(401).json({ error: 'Invalid token' });
    }

    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

    if (profileError || profile?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied: Admins only' });
    }

    req.user = user;
    next();
};

const requireAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No authorization header' });

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) return res.status(401).json({ error: 'Unauthorized' });

    req.user = user;
    next();
};

// --- Routes ---
app.post('/api/upload', requireAdmin, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const file = req.file;
        const fileExt = file.originalname.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
        const filePath = `${fileName}`;

        const { data: storageData, error: storageError } = await supabase
            .storage
            .from('course-materials')
            .upload(filePath, file.buffer, {
                contentType: file.mimetype,
                upsert: false
            });

        if (storageError) {
            console.error('Storage Upload Error:', storageError);
            return res.status(500).json({ error: 'Failed to upload to storage', details: storageError });
        }

        const { data: { publicUrl } } = supabase
            .storage
            .from('course-materials')
            .getPublicUrl(filePath);

        const { data: docData, error: dbError } = await supabase
            .from('documents')
            .insert({
                title: req.body.title || file.originalname,
                description: req.body.description || '',
                file_url: publicUrl,
                file_path: filePath,
                uploaded_by: req.user.id,
                file_size: file.size,
                mime_type: file.mimetype
            })
            .select()
            .single();

        if (dbError) {
            await supabase.storage.from('course-materials').remove([filePath]);
            console.error('Database Insert Error:', dbError);
            return res.status(500).json({ error: 'Failed to save document metadata' });
        }

        res.status(201).json({ message: 'File uploaded successfully', document: docData });

    } catch (error) {
        console.error('Upload handler error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/files', requireAuth, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('documents')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.json(data);
    } catch (error) {
        console.error('Fetch files error:', error);
        res.status(500).json({ error: 'Failed to fetch files' });
    }
});

// --- Chat Data & Fallback Logic ---
const COLLEGE_DATA = {
    college: {
        name: "Kalasalingam University",
        location: "Tamil Nadu, India",
        accreditation: "NAAC A+",
        established: 2005
    },
    intents: [
        {
            tag: "greeting",
            patterns: ["hi", "hello", "hey", "good morning", "good evening", "greetings"],
            responses: [
                "Hello! 👋 I am the Kalasalingam University virtual assistant. How can I help you today?",
                "Hi there! Ask me anything about Kalasalingam University.",
                "Welcome! 😊 What information do you need about our college?"
            ]
        },
        {
            tag: "college_overview",
            patterns: ["about college", "college details", "tell me about your college", "overview", "intro"],
            responses: [
                "Kalasalingam University was established in 2005 in Tamil Nadu, India. We are NAAC A+ accredited and known for academic excellence and innovation."
            ]
        },
        {
            tag: "courses",
            patterns: ["courses", "branches", "departments", "programs", "degrees", "what do you offer"],
            responses: [
                "We offer B.E/B.Tech programs in CSE, IT, AI & DS, ECE, EEE, Mechanical, and Civil Engineering, along with various Arts and Science programs."
            ]
        },
        {
            tag: "admission",
            patterns: ["admission", "how to apply", "joining", "apply", "process"],
            responses: [
                "Admissions are done through entrance exams and management quota. You can apply online via the official website at kalasalingam.ac.in."
            ]
        },
        {
            tag: "fees",
            patterns: ["fees", "fee structure", "cost", "tuition", "price"],
            responses: [
                "The annual tuition fee ranges from ₹70,000 to ₹1,20,000 depending on the course and admission quota. Please check the website for the detailed breakdown."
            ]
        },
        {
            tag: "placements",
            patterns: ["placements", "jobs", "recruiters", "salary", "package", "hiring"],
            responses: [
                "Our top recruiters include TCS, Infosys, Wipro, Accenture, Cognizant, and Capgemini. The average package is around 4.5 LPA, with the highest going much higher."
            ]
        },
        {
            tag: "hostel",
            patterns: ["hostel", "accommodation", "stay", "mess", "food"],
            responses: [
                "We have separate modern hostels for boys and girls with hygienic food, Wi-Fi, 24/7 security, and medical facilities."
            ]
        },
        {
            tag: "library",
            patterns: ["library", "books", "reading"],
            responses: [
                "Our central library houses over 50,000 books, journals, and e-resources. It is open from 8 AM to 8 PM for students."
            ]
        },
        {
            tag: "contact",
            patterns: ["contact", "phone", "email", "address", "reach"],
            responses: [
                "You can reach us at +91 98765 43210 or email admissions@kalasalingam.ac.in."
            ]
        },
        {
            tag: "exam",
            patterns: ["exam", "schedule", "timetable", "test"],
            responses: [
                "Exam schedules are published on the university portal. Internal exams are conducted monthly, and semester exams every 6 months."
            ]
        },
        {
            tag: "default",
            patterns: [],
            responses: [
                "I received your message! I'm currently running in low-bandwidth mode. I can tell you about courses, admissions, fees, placements, and hostels.",
                "I'm in offline mode, but I can answer questions about Kalasalingam University. Try asking about 'courses', 'fees', or 'admissions'."
            ]
        }
    ]
};

const getFallbackResponse = (message) => {
    const lowerMsg = message.toLowerCase();

    // Iterate through intents to find a match
    for (const intent of COLLEGE_DATA.intents) {
        if (intent.tag === 'default') continue;

        for (const pattern of intent.patterns) {
            if (lowerMsg.includes(pattern.toLowerCase())) {
                // Return a random response from the matched intent
                const responses = intent.responses;
                return responses[Math.floor(Math.random() * responses.length)];
            }
        }
    }

    // Return default response if no match found
    const defaultIntent = COLLEGE_DATA.intents.find(i => i.tag === 'default');
    return defaultIntent.responses[Math.floor(Math.random() * defaultIntent.responses.length)];
};

const streamResponse = async (res, text) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const words = text.split(' ');
    const chunkSize = 3;

    for (let i = 0; i < words.length; i += chunkSize) {
        const chunk = words.slice(i, i + chunkSize).join(' ') + (i + chunkSize < words.length ? ' ' : '');
        const sseChunk = {
            id: 'chatcmpl-' + Date.now(),
            object: 'chat.completion.chunk',
            created: Math.floor(Date.now() / 1000),
            model: 'gemini-fallback',
            choices: [{ delta: { content: chunk }, index: 0, finish_reason: null }]
        };
        res.write(`data: ${JSON.stringify(sseChunk)}\n\n`);
        await delay(50);
    }
    res.write('data: [DONE]\n\n');
    res.end();
};

const handleGeminiRequest = async (req, res, apiKey) => {
    try {
        const { messages } = req.body;
        const lastUserMessage = messages.reverse().find(m => m.role === 'user')?.content || '';

        // Transform messages for Gemini
        const contents = [];
        let systemInstruction = '';

        for (const msg of messages) {
            if (msg.role === 'system') {
                systemInstruction += msg.content + '\n';
            } else if (msg.role === 'user') {
                contents.push({ role: 'user', parts: [{ text: msg.content }] });
            } else if (msg.role === 'assistant') {
                contents.push({ role: 'model', parts: [{ text: msg.content }] });
            }
        }

        if (systemInstruction && contents.length > 0 && contents[0].role === 'user') {
            contents[0].parts[0].text = systemInstruction + '\n' + contents[0].parts[0].text;
        }

        // API call with retry logic
        const makeGeminiCall = async (retryCount = 0, maxRetries = 2) => {
            try {
                const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ contents })
                });

                if (response.status === 429) {
                    const errorText = await response.text();
                    console.log(`⚠️ Rate limited (429), attempt ${retryCount + 1}/${maxRetries + 1}`);

                    if (retryCount < maxRetries) {
                        const waitTime = Math.pow(2, retryCount + 2) * 1000; // 4s, 8s
                        console.log(`⏳ Waiting ${waitTime / 1000}s before retry...`);
                        await delay(waitTime);
                        return makeGeminiCall(retryCount + 1, maxRetries);
                    }
                    throw { status: 429, message: 'Too many requests' };
                }

                if (!response.ok) {
                    throw { status: response.status, message: response.statusText };
                }

                return response;
            } catch (error) {
                throw error;
            }
        };

        // Use queue to manage rate limiting
        try {
            const response = await requestQueue.enqueue(() => makeGeminiCall());
            const jsonResponse = await response.json();
            const text = jsonResponse.candidates?.[0]?.content?.parts?.[0]?.text;

            if (text) {
                await streamResponse(res, text);
            } else {
                throw new Error("No text content in response");
            }

        } catch (apiError) {
            console.log("⚠️ API Failed, switching to fallback mode:", apiError.message);
            // FALLBACK MODE
            const fallbackText = getFallbackResponse(lastUserMessage);
            await streamResponse(res, fallbackText);
        }

    } catch (error) {
        console.error('Gemini Handler Fatal Error:', error);
        // Ultimate fallback
        if (!res.headersSent) {
            const fallbackText = getFallbackResponse("");
            await streamResponse(res, fallbackText);
        }
    }
};

const handleOpenAIRequest = async (req, res, apiKey) => {
    try {
        const response = await fetch(OPENAI_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: req.body.messages,
                stream: true
            })
        });

        if (!response.ok) {
            const err = await response.text();
            return res.status(response.status).send(err);
        }

        res.setHeader('Content-Type', 'text/event-stream');

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            res.write(decoder.decode(value));
        }
        res.end();
    } catch (e) {
        res.status(500).send(e.message);
    }
};

app.post('/api/chat', (req, res) => {
    const geminiKey = process.env.VITE_GEMINI_API_KEY;
    const openaiKey = process.env.VITE_OPENAI_API_KEY;

    if (geminiKey && geminiKey.startsWith('AIza')) {
        console.log('🤖 Routing to Gemini...');
        return handleGeminiRequest(req, res, geminiKey);
    }

    if (openaiKey && openaiKey.startsWith('sk-')) {
        console.log('🤖 Routing to OpenAI...');
        return handleOpenAIRequest(req, res, openaiKey);
    }

    res.status(500).json({ error: 'No valid API key configured' });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
    console.log(`\n🚀 Proxy server running on port ${PORT}`);
    console.log(`📊 Gemini Key Present: ${!!process.env.VITE_GEMINI_API_KEY}`);
    console.log(`📊 OpenAI Key Present: ${!!process.env.VITE_OPENAI_API_KEY}`);
    console.log(`⏱️  Rate limit: ${requestQueue.maxRequestsPerMinute} requests/minute`);
    console.log(`⏱️  Min interval: ${requestQueue.minRequestInterval}ms between requests\n`);
});
