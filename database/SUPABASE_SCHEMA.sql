-- Create Courses Table
CREATE TABLE public.courses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    instructor TEXT,
    credits INTEGER,
    schedule TEXT, -- e.g., "Mon 10:00 AM"
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create Timetable Table
CREATE TABLE public.timetable (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    day_of_week TEXT NOT NULL, -- e.g., "Monday"
    subject TEXT NOT NULL,
    room TEXT,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    user_id UUID REFERENCES auth.users(id), -- Optional: if timetable is per user
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable ENABLE ROW LEVEL SECURITY;

-- Policies (Adjust as needed)
CREATE POLICY "Enable read access for all users" ON public.courses
    FOR SELECT USING (true);

CREATE POLICY "Enable insert for authenticated users only" ON public.courses
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for all users" ON public.timetable
    FOR SELECT USING (true);

CREATE POLICY "Enable insert for authenticated users only" ON public.timetable
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');
