import { supabase } from "@/integrations/supabase/client";

// Backend API URL (assuming proxy is running on localhost:3001)
const API_URL = "http://localhost:3001/api";

export interface Document {
    id: string;
    title: string;
    description: string;
    file_url: string;
    file_type: string;
    created_at: string;
    file_size: number;
}

export const getDocuments = async (): Promise<Document[]> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Not authenticated");

    const response = await fetch(`${API_URL}/files`, {
        headers: {
            Authorization: `Bearer ${session.access_token}`,
        },
    });

    if (!response.ok) {
        throw new Error("Failed to fetch documents");
    }

    return response.json();
};

export const uploadDocument = async (file: File, title: string, description: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Not authenticated");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title);
    formData.append("description", description);

    const response = await fetch(`${API_URL}/upload`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Upload failed");
    }

    return response.json();
};
