import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Clock, MapPin, Calendar, Loader2 } from "lucide-react";

interface TimeSlot {
    id: string;
    day_of_week: string;
    subject: string;
    room: string;
    start_time: string;
    end_time: string;
}

const Timetable = () => {
    const [timetable, setTimetable] = useState<TimeSlot[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [newSlot, setNewSlot] = useState({
        day_of_week: "Monday",
        subject: "",
        room: "",
        start_time: "09:00",
        end_time: "10:00"
    });
    const [isAdmin, setIsAdmin] = useState(false);
    const navigate = useNavigate();
    const { toast } = useToast();

    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    const mockTimetable: TimeSlot[] = [
        { id: "1", day_of_week: "Monday", subject: "Mathematics", room: "Room 101", start_time: "09:00", end_time: "10:30" },
        { id: "2", day_of_week: "Monday", subject: "Physics", room: "Lab 2", start_time: "11:00", end_time: "12:30" },
        { id: "3", day_of_week: "Tuesday", subject: "Chemistry", room: "Room 203", start_time: "09:00", end_time: "10:30" },
        { id: "4", day_of_week: "Wednesday", subject: "Computer Science", room: "Lab 1", start_time: "14:00", end_time: "16:00" },
    ];

    useEffect(() => {
        fetchTimetable();
        checkRole();
    }, []);

    const checkRole = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) setIsAdmin(true); // Demo simplified
    };

    const fetchTimetable = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('timetable')
                .select('*');

            if (error) {
                console.warn("Supabase fetch failed, using mock data");
                setTimetable(mockTimetable);
            } else if (data && data.length > 0) {
                setTimetable(data);
            } else {
                setTimetable(mockTimetable);
            }
        } catch (e) {
            setTimetable(mockTimetable);
        } finally {
            setLoading(false);
        }
    };

    const handleAddSlot = async () => {
        if (!newSlot.subject || !newSlot.start_time) {
            toast({ title: "Error", description: "Subject and time are required", variant: "destructive" });
            return;
        }

        try {
            const { data, error } = await supabase
                .from('timetable')
                .insert([newSlot])
                .select();

            if (error) {
                toast({
                    title: "Database Error",
                    description: "Could not save to database. Added locally for demo.",
                    variant: "destructive"
                });
                const localSlot = { ...newSlot, id: Math.random().toString() };
                setTimetable([...timetable, localSlot]);
            } else {
                toast({ title: "Success", description: "Class added to timetable!" });
                if (data) setTimetable([...timetable, ...data]);
            }
            setIsDialogOpen(false);
            setNewSlot({ day_of_week: "Monday", subject: "", room: "", start_time: "09:00", end_time: "10:00" });
        } catch (e) {
            const localSlot = { ...newSlot, id: Math.random().toString() };
            setTimetable([...timetable, localSlot]);
            setIsDialogOpen(false);
        }
    };

    const getDaySchedule = (day: string) => {
        return timetable
            .filter(slot => slot.day_of_week === day)
            .sort((a, b) => a.start_time.localeCompare(b.start_time));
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
                            <h1 className="text-2xl font-bold text-slate-800">Class Timetable</h1>
                            <p className="text-sm text-slate-500">Weekly schedule and room allocation</p>
                        </div>
                    </div>

                    {isAdmin && (
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                            <DialogTrigger asChild>
                                <Button className="bg-orange-600 hover:bg-orange-700 text-white gap-2">
                                    <Plus className="w-4 h-4" /> Add Class
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[425px]">
                                <DialogHeader>
                                    <DialogTitle>Add Class to Timetable</DialogTitle>
                                    <DialogDescription>
                                        Schedule a new class slot.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="day" className="text-right">Day</Label>
                                        <div className="col-span-3">
                                            <Select
                                                value={newSlot.day_of_week}
                                                onValueChange={(val) => setNewSlot({ ...newSlot, day_of_week: val })}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select day" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {days.map(day => (
                                                        <SelectItem key={day} value={day}>{day}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="subject" className="text-right">Subject</Label>
                                        <Input
                                            id="subject"
                                            value={newSlot.subject}
                                            onChange={(e) => setNewSlot({ ...newSlot, subject: e.target.value })}
                                            className="col-span-3" placeholder="Mathematics"
                                        />
                                    </div>
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="room" className="text-right">Room</Label>
                                        <Input
                                            id="room"
                                            value={newSlot.room}
                                            onChange={(e) => setNewSlot({ ...newSlot, room: e.target.value })}
                                            className="col-span-3" placeholder="101"
                                        />
                                    </div>
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="start" className="text-right">Start</Label>
                                        <Input
                                            id="start"
                                            type="time"
                                            value={newSlot.start_time}
                                            onChange={(e) => setNewSlot({ ...newSlot, start_time: e.target.value })}
                                            className="col-span-3"
                                        />
                                    </div>
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="end" className="text-right">End</Label>
                                        <Input
                                            id="end"
                                            type="time"
                                            value={newSlot.end_time}
                                            onChange={(e) => setNewSlot({ ...newSlot, end_time: e.target.value })}
                                            className="col-span-3"
                                        />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button onClick={handleAddSlot}>Add to Schedule</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
            </header>

            <main className="flex-1 container mx-auto max-w-5xl p-4 md:p-8">
                {loading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
                    </div>
                ) : (
                    <Tabs defaultValue={days[0]} className="w-full">
                        <TabsList className="w-full justify-start overflow-x-auto bg-slate-100 p-1 mb-6 rounded-lg">
                            {days.map(day => (
                                <TabsTrigger
                                    key={day}
                                    value={day}
                                    className="flex-1 min-w-[100px] data-[state=active]:bg-white data-[state=active]:text-orange-600 data-[state=active]:shadow-sm"
                                >
                                    {day}
                                </TabsTrigger>
                            ))}
                        </TabsList>

                        {days.map(day => {
                            const schedule = getDaySchedule(day);
                            return (
                                <TabsContent key={day} value={day} className="mt-0 space-y-4">
                                    {schedule.length === 0 ? (
                                        <div className="text-center py-12 bg-white rounded-lg border border-dashed border-slate-300">
                                            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                                            <p className="text-slate-500">No classes scheduled for {day}</p>
                                        </div>
                                    ) : (
                                        schedule.map(slot => (
                                            <Card key={slot.id} className="border-l-4 border-l-orange-500 hover:shadow-md transition-shadow">
                                                <CardContent className="p-4 flex items-center justify-between">
                                                    <div className="space-y-1">
                                                        <h3 className="font-semibold text-lg text-slate-800">{slot.subject}</h3>
                                                        <div className="flex items-center gap-4 text-sm text-slate-500">
                                                            <span className="flex items-center gap-1">
                                                                <Clock className="w-4 h-4" />
                                                                {slot.start_time} - {slot.end_time}
                                                            </span>
                                                            <span className="flex items-center gap-1">
                                                                <MapPin className="w-4 h-4" />
                                                                {slot.room}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))
                                    )}
                                </TabsContent>
                            );
                        })}
                    </Tabs>
                )}
            </main>
        </div>
    );
};

export default Timetable;
