import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, BookOpen, User, Clock, Calendar as CalendarIcon, Loader2 } from "lucide-react";

interface Course {
    id: string;
    code: string;
    name: string;
    instructor: string;
    credits: number;
    schedule: string;
}

const Courses = () => {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [newCourse, setNewCourse] = useState({
        code: "",
        name: "",
        instructor: "",
        credits: 3,
        schedule: ""
    });
    const [isAdmin, setIsAdmin] = useState(false); // Creating/editing enabled for demo
    const navigate = useNavigate();
    const { toast } = useToast();

    // Mock data for fallback
    const mockCourses: Course[] = [
        { id: "1", code: "CS101", name: "Introduction to Computer Science", instructor: "Dr. Smith", credits: 4, schedule: "Mon/Wed 10:00 AM" },
        { id: "2", code: "MATH201", name: "Calculus II", instructor: "Prof. Johnson", credits: 3, schedule: "Tue/Thu 2:00 PM" },
        { id: "3", code: "ENG102", name: "Technical Writing", instructor: "Ms. Davis", credits: 3, schedule: "Fri 11:00 AM" },
    ];

    useEffect(() => {
        fetchCourses();
        checkRole();
    }, []);

    const checkRole = async () => {
        // Simplified role check - allow editing for demo purposes or check 'admin'/'faculty'
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            // For now, let's assume all authenticated users can 'try' to add courses for demo
            // In production, check role from profiles table
            setIsAdmin(true);
        }
    };

    const fetchCourses = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('courses') // This table might not exist yet
                .select('*');

            if (error) {
                console.warn("Supabase fetch failed (likely table missing), using mock data:", error);
                setCourses(mockCourses);
            } else if (data && data.length > 0) {
                setCourses(data);
            } else {
                setCourses(mockCourses); // Fallback if empty
            }
        } catch (e) {
            console.error(e);
            setCourses(mockCourses);
        } finally {
            setLoading(false);
        }
    };

    const handleAddCourse = async () => {
        if (!newCourse.code || !newCourse.name) {
            toast({ title: "Error", description: "Course code and name are required", variant: "destructive" });
            return;
        }

        try {
            const { data, error } = await supabase
                .from('courses')
                .insert([newCourse])
                .select();

            if (error) {
                // If table doesn't exist, show error but add to local state for UX
                toast({
                    title: "Database Error",
                    description: "Could not save to database (Table 'courses' may not exist). Added locally for demo.",
                    variant: "destructive"
                });

                const localCourse = { ...newCourse, id: Math.random().toString() };
                setCourses([...courses, localCourse]);
            } else {
                toast({ title: "Success", description: "Course added successfully!" });
                if (data) setCourses([...courses, ...data]);
            }
            setIsDialogOpen(false);
            setNewCourse({ code: "", name: "", instructor: "", credits: 3, schedule: "" });
        } catch (e) {
            const localCourse = { ...newCourse, id: Math.random().toString() };
            setCourses([...courses, localCourse]);
            setIsDialogOpen(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <header className="border-b bg-white p-4 sticky top-0 z-10 shadow-sm">
                <div className="container mx-auto max-w-5xl flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                            <ArrowLeft className="w-5 h-5" />
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-800">My Courses</h1>
                            <p className="text-sm text-slate-500">View and manage your enrolled courses</p>
                        </div>
                    </div>

                    {isAdmin && (
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                            <DialogTrigger asChild>
                                <Button className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
                                    <Plus className="w-4 h-4" /> Add Course
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[425px]">
                                <DialogHeader>
                                    <DialogTitle>Add New Course</DialogTitle>
                                    <DialogDescription>
                                        Enter the details of the course you want to add.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="code" className="text-right">Code</Label>
                                        <Input
                                            id="code"
                                            value={newCourse.code}
                                            onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
                                            className="col-span-3" placeholder="CS101"
                                        />
                                    </div>
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="name" className="text-right">Name</Label>
                                        <Input
                                            id="name"
                                            value={newCourse.name}
                                            onChange={(e) => setNewCourse({ ...newCourse, name: e.target.value })}
                                            className="col-span-3" placeholder="Introduction to CS"
                                        />
                                    </div>
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="instructor" className="text-right">Instructor</Label>
                                        <Input
                                            id="instructor"
                                            value={newCourse.instructor}
                                            onChange={(e) => setNewCourse({ ...newCourse, instructor: e.target.value })}
                                            className="col-span-3" placeholder="Dr. Smith"
                                        />
                                    </div>
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="schedule" className="text-right">Schedule</Label>
                                        <Input
                                            id="schedule"
                                            value={newCourse.schedule}
                                            onChange={(e) => setNewCourse({ ...newCourse, schedule: e.target.value })}
                                            className="col-span-3" placeholder="Mon/Wed 10:00 AM"
                                        />
                                    </div>
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="credits" className="text-right">Credits</Label>
                                        <Input
                                            id="credits"
                                            type="number"
                                            value={newCourse.credits}
                                            onChange={(e) => setNewCourse({ ...newCourse, credits: parseInt(e.target.value) })}
                                            className="col-span-3"
                                        />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button onClick={handleAddCourse}>Save Course</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
            </header>

            <main className="flex-1 container mx-auto max-w-5xl p-4 md:p-8">
                {loading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                    </div>
                ) : courses.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg shadow-sm border border-slate-100">
                        <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-slate-900">No courses found</h3>
                        <p className="text-slate-500 mt-2 mb-6">You haven't enrolled in any courses yet.</p>
                        {isAdmin && (
                            <Button onClick={() => setIsDialogOpen(true)}>Add Your First Course</Button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {courses.map((course) => (
                            <Card key={course.id} className="hover:shadow-md transition-shadow group border-slate-200">
                                <CardHeader className="bg-gradient-to-r from-indigo-50 to-blue-50 border-b border-indigo-100/50 pb-4">
                                    <div className="flex justify-between items-start">
                                        <div className="bg-white/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-bold text-indigo-600 shadow-sm border border-indigo-100">
                                            {course.code}
                                        </div>
                                        <div className="bg-indigo-100 text-indigo-700 text-xs font-medium px-2 py-1 rounded-full">
                                            {course.credits} Credits
                                        </div>
                                    </div>
                                    <CardTitle className="mt-4 text-lg text-slate-800 line-clamp-2 min-h-[3.5rem] group-hover:text-indigo-600 transition-colors">
                                        {course.name}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="pt-6 space-y-4">
                                    <div className="flex items-center gap-3 text-slate-600">
                                        <User className="w-4 h-4 text-slate-400" />
                                        <span className="text-sm font-medium">{course.instructor}</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-slate-600">
                                        <CalendarIcon className="w-4 h-4 text-slate-400" />
                                        <span className="text-sm">{course.schedule}</span>
                                    </div>

                                    <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
                                        <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: '0%' }}></div>
                                    </div>
                                    <p className="text-xs text-slate-400 text-right">0% Completed</p>
                                </CardContent>
                                <CardFooter>
                                    <Button variant="outline" className="w-full hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200">
                                        View Details
                                    </Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default Courses;
