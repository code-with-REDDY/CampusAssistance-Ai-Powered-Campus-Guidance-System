/**
 * Auth Service
 * Handles Supabase authentication with error recovery
 */

import { supabase } from "@/integrations/supabase/client";

/**
 * Attempt to recover an invalid/expired session
 */
export const attemptSessionRecovery = async (): Promise<boolean> => {
  try {
    // Try to refresh the session
    const { data: { session }, error } = await supabase.auth.refreshSession();
    
    if (error || !session) {
      console.log("Session recovery failed, clearing storage");
      // Clear invalid session
      localStorage.removeItem('supabase.auth.token');
      return false;
    }
    
    console.log("Session recovered successfully");
    return true;
  } catch (error) {
    console.error("Error during session recovery:", error);
    return false;
  }
};

/**
 * Check if user is authenticated and session is valid
 */
export const checkAuthStatus = async (): Promise<{ isAuthenticated: boolean; user: any }> => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user) {
      // Try to recover session
      const recovered = await attemptSessionRecovery();
      if (!recovered) {
        return { isAuthenticated: false, user: null };
      }
      
      // Try getting user again after recovery
      const { data: { user: recoveredUser } } = await supabase.auth.getUser();
      return { isAuthenticated: !!recoveredUser, user: recoveredUser };
    }
    
    return { isAuthenticated: true, user };
  } catch (error) {
    console.error("Error checking auth status:", error);
    return { isAuthenticated: false, user: null };
  }
};

/**
 * Sign out user and clear session
 */
export const signOut = async (): Promise<void> => {
  try {
    await supabase.auth.signOut();
    localStorage.removeItem('supabase.auth.token');
  } catch (error) {
    console.error("Error signing out:", error);
  }
};
