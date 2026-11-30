import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { Section, Folder, Post, SiteSettings } from "../types";
import {
  supabase,
  isOwner,
  getSections,
  getFolders,
  getPosts,
  getSiteSettings,
  seedDatabase,
  saveSection,
  deleteSection,
  saveFolder,
  deleteFolder,
  savePost,
  deletePost,
  saveSiteSettings,
} from "./supabase";
import { publishDue } from "./scheduler";
import { buildSearchIndex } from "./search";
import { fetchMinimePosts } from "./minime";
import { config } from "../config";

interface AppContextProps {
  sections: Section[];
  folders: Folder[];
  posts: Post[];
  settings: SiteSettings;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<string | null>; // error message, or null on success
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  
  // State mutations
  addOrUpdateSection: (section: Section) => Promise<void>;
  removeSection: (id: string) => Promise<void>;
  addOrUpdateFolder: (folder: Folder) => Promise<void>;
  removeFolder: (id: string) => Promise<void>;
  addOrUpdatePost: (post: Post) => Promise<void>;
  removePost: (id: string) => Promise<void>;
  updateSiteSettings: (settings: SiteSettings) => Promise<void>;
  seedDatabase: () => Promise<boolean>; // false if the site already has content
}

const AppContext = createContext<AppContextProps | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sections, setSections] = useState<Section[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({ id: "site", title: "Vaibhav's Brain", tagline: "" });
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [userId, setUserId] = useState<string | null | undefined>(undefined); // undefined = session not checked yet
  const loadRef = useRef(0);

  // Follow the Supabase session (fires once on mount, then on sign-in/out)
  useEffect(() => {
    localStorage.removeItem("admin_session"); // passcode left over from the old login
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  // Initial load
  const loadAllData = async () => {
    const load = ++loadRef.current;
    try {
      setIsLoading(true);
      const owner = userId ? await isOwner() : false;

      // Fetch
      const [secList, folList, pstList, siteConf] = await Promise.all([
        getSections(),
        getFolders(),
        getPosts(),
        getSiteSettings(),
      ]);

      // Minime articles go into the configured section; it's only added as a virtual section if Supabase has none with that slug.
      const minimeSec = config.minime.section;
      const existingSec = (secList || []).find((s) => s.slug === minimeSec.slug);
      const minimePosts = await fetchMinimePosts(existingSec?.id || minimeSec.id);
      const allSections =
        existingSec || minimePosts.length === 0
          ? secList || []
          : [...(secList || []), { ...minimeSec, order: Number.MAX_SAFE_INTEGER, virtual: true }];

      const allPosts = [...publishDue(pstList || []), ...minimePosts];
      if (load !== loadRef.current) return; // a newer load or a sign-out replaced this one
      setIsAdmin(owner);
      setSections(allSections);
      setFolders(folList || []);
      setPosts(allPosts);
      setSettings(siteConf);

      // Create fuzzy index
      buildSearchIndex(allPosts);
    } catch (err) {
      console.error("Critical error loading ecosystem details:", err);
    } finally {
      if (load === loadRef.current) setIsLoading(false);
    }
  };

  useEffect(() => {
    if (userId === undefined) return;
    if (userId === null && loadRef.current > 0) {
      // Signed out: drop private posts without a reload, so an open editor keeps its unsaved text
      loadRef.current++;
      setIsAdmin(false);
      setIsLoading(false);
      setPosts((prev) => {
        const visible = prev.filter((p) => p.status === "published");
        buildSearchIndex(visible);
        return visible;
      });
      return;
    }
    loadAllData();
  }, [userId]);

  const login = async (email: string, password: string): Promise<string | null> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return error.message;
      if (await isOwner()) return null;
      await supabase.auth.signOut({ scope: "local" });
      return "This account does not own this site.";
    } catch {
      return "Could not reach the login service. Try again.";
    }
  };

  const logout = async () => {
    await supabase.auth.signOut({ scope: "local" });
  };

  const addOrUpdateSection = async (section: Section) => {
    await saveSection(section);
    setSections((prev) => {
      const idx = prev.findIndex((s) => s.id === section.id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = section;
        return copy.sort((a, b) => a.order - b.order);
      }
      return [...prev, section].sort((a, b) => a.order - b.order);
    });
  };

  const removeSection = async (id: string) => {
    await deleteSection(id);
    setSections((prev) => prev.filter((s) => s.id !== id));
  };

  const addOrUpdateFolder = async (folder: Folder) => {
    await saveFolder(folder);
    setFolders((prev) => {
      const idx = prev.findIndex((f) => f.id === folder.id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = folder;
        return copy.sort((a, b) => a.order - b.order);
      }
      return [...prev, folder].sort((a, b) => a.order - b.order);
    });
  };

  const removeFolder = async (id: string) => {
    await deleteFolder(id);
    setFolders((prev) => prev.filter((f) => f.id !== id));
  };

  const addOrUpdatePost = async (saved: Post) => {
    await savePost(saved);
    const [post] = publishDue([saved]);
    setPosts((prev) => {
      const idx = prev.findIndex((p) => p.id === post.id);
      let updatedList = [...prev];
      if (idx > -1) {
        updatedList[idx] = post;
      } else {
        updatedList.push(post);
      }
      buildSearchIndex(updatedList);
      return updatedList;
    });
  };

  const removePost = async (id: string) => {
    await deletePost(id);
    setPosts((prev) => {
      const updatedList = prev.filter((p) => p.id !== id);
      buildSearchIndex(updatedList);
      return updatedList;
    });
  };

  const updateSiteSettings = async (nextSettings: SiteSettings) => {
    await saveSiteSettings(nextSettings);
    setSettings(nextSettings);
  };

  const seedAndReload = async () => {
    const seeded = await seedDatabase();
    if (seeded) await loadAllData();
    return seeded;
  };

  return (
    <AppContext.Provider
      value={{
        sections,
        folders,
        posts,
        settings,
        isAdmin,
        isLoading,
        login,
        logout,
        refreshData: loadAllData,
        addOrUpdateSection,
        removeSection,
        addOrUpdateFolder,
        removeFolder,
        addOrUpdatePost,
        removePost,
        updateSiteSettings,
        seedDatabase: seedAndReload,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used inside an AppProvider");
  }
  return context;
};
