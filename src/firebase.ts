import React from "react";
import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  getDocs, 
  writeBatch,
  query,
  orderBy,
  limit,
  addDoc,
  serverTimestamp
} from "firebase/firestore";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  onAuthStateChanged,
  User as FirebaseUser
} from "firebase/auth";
import firebaseConfig from "../firebase-applet-config.json";
import { User, Team, Sale } from "./types";
import { INIT_USERS, INIT_TEAMS, generateSeedSales } from "./data";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Google OAuth setup
const provider = new GoogleAuthProvider();
// Required Workspace scopes
provider.addScope("https://www.googleapis.com/auth/meetings.space.created");
provider.addScope("https://www.googleapis.com/auth/meetings.space.readonly");
provider.addScope("https://www.googleapis.com/auth/meetings.space.settings");
provider.addScope("https://www.googleapis.com/auth/contacts");
provider.addScope("https://www.googleapis.com/auth/contacts.readonly");
provider.addScope("https://www.googleapis.com/auth/userinfo.email");
provider.addScope("https://www.googleapis.com/auth/userinfo.profile");

let isSigningIn = false;
let cachedAccessToken: string | null = null;

// Listen to Auth changes to manage the Google OAuth token in memory
export const initAuth = (
  onAuthSuccess?: (user: FirebaseUser, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: FirebaseUser; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Failed to get access token from Firebase Auth");
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error("Sign in error:", error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

/* ═══════════════════════════════════════════════════════════
   FIRESTORE REAL-TIME SYNCHRONIZATION
   ═══════════════════════════════════════════════════════════ */

// Seeding helper to perform batched writes in chunks of 400
async function seedCollection<T extends { id: string }>(collName: string, items: T[]) {
  const collRef = collection(db, collName);
  const snapshot = await getDocs(collRef);
  if (snapshot.empty) {
    console.log(`Seeding Firestore collection: "${collName}" with ${items.length} items...`);
    const chunks: T[][] = [];
    for (let i = 0; i < items.length; i += 400) {
      chunks.push(items.slice(i, i + 400));
    }
    for (const chunk of chunks) {
      const batch = writeBatch(db);
      chunk.forEach((item) => {
        const docRef = doc(db, collName, item.id);
        batch.set(docRef, item);
      });
      await batch.commit();
    }
  }
}

// Global Seeding
export async function seedInitialDatabaseIfEmpty() {
  try {
    const usersRef = collection(db, "users");
    const usersSnap = await getDocs(usersRef);
    if (usersSnap.empty) {
      // First seed users
      await seedCollection("users", INIT_USERS);
      // Seed teams
      await seedCollection("teams", INIT_TEAMS);
      // Seed sales
      const seededSales = generateSeedSales(INIT_USERS);
      await seedCollection("sales", seededSales);
      
      // Seed settings
      await setDoc(doc(db, "settings", "company_config"), {
        companyName: "Namma Cart",
        companyTagline: "B2B Wholesale Groceries",
        companyLogo: "",
        globalTargetD: 435000
      });
      console.log("Firestore database seeded successfully!");
    }
  } catch (e) {
    console.error("Error seeding initial Firestore database:", e);
  }
}

// Init Real-time Listeners
export function initRealtimeSync(
  setUsers: React.Dispatch<React.SetStateAction<User[]>>,
  setTeams: React.Dispatch<React.SetStateAction<Team[]>>,
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>,
  setters: {
    setCompanyName: (n: string) => void;
    setCompanyTagline: (t: string) => void;
    setCompanyLogo: (l: string) => void;
    setGlobalTarget: (t: number) => void;
  }
) {
  // Ensure we seed if empty first
  seedInitialDatabaseIfEmpty();

  const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
    const list: User[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data() as User);
    });
    if (list.length > 0) {
      setUsers(list);
    }
  });

  const unsubTeams = onSnapshot(collection(db, "teams"), (snapshot) => {
    const list: Team[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data() as Team);
    });
    if (list.length > 0) {
      setTeams(list);
    }
  });

  const unsubSales = onSnapshot(collection(db, "sales"), (snapshot) => {
    const list: Sale[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data() as Sale);
    });
    if (list.length > 0) {
      // Sort newest sales first
      list.sort((a, b) => {
        const dateCompare = b.date.localeCompare(a.date);
        if (dateCompare !== 0) return dateCompare;
        return b.time.localeCompare(a.time);
      });
      setSales(list);
    }
  });

  const unsubSettings = onSnapshot(doc(db, "settings", "company_config"), (docSnap) => {
    if (docSnap.exists()) {
      const data = docSnap.data();
      if (data.companyName !== undefined) setters.setCompanyName(data.companyName);
      if (data.companyTagline !== undefined) setters.setCompanyTagline(data.companyTagline);
      if (data.companyLogo !== undefined) setters.setCompanyLogo(data.companyLogo);
      if (data.globalTargetD !== undefined) setters.setGlobalTarget(data.globalTargetD);
    }
  });

  return [unsubUsers, unsubTeams, unsubSales, unsubSettings];
}

/* ═══════════════════════════════════════════════════════════
   FIRESTORE DATABASE MUTATORS
   ═══════════════════════════════════════════════════════════ */

export async function dbSaveUser(user: User) {
  await setDoc(doc(db, "users", user.id), user);
}

export async function dbDeleteUser(userId: string) {
  await deleteDoc(doc(db, "users", userId));
}

export async function dbSaveTeam(team: Team) {
  await setDoc(doc(db, "teams", team.id), team);
}

export async function dbDeleteTeam(teamId: string) {
  await deleteDoc(doc(db, "teams", teamId));
}

export async function dbSaveSale(sale: Sale) {
  await setDoc(doc(db, "sales", sale.id), sale);
}

export async function dbDeleteSale(saleId: string) {
  await deleteDoc(doc(db, "sales", saleId));
}

export async function dbSaveSettings(config: {
  companyName?: string;
  companyTagline?: string;
  companyLogo?: string;
  globalTargetD?: number;
}) {
  await setDoc(doc(db, "settings", "company_config"), config, { merge: true });
}

/* ═══════════════════════════════════════════════════════════
   CHAT SYSTEM
   ═══════════════════════════════════════════════════════════ */

export interface ChatMessage {
  id: string;
  team: string; // Team name or "AdminGroup" or "all"
  senderId: string;
  senderName: string;
  senderRole: string;
  text: string;
  timestamp: string; // ISO String
}

export function subscribeToChat(teamName: string, onMessages: (msgs: ChatMessage[]) => void) {
  const q = query(collection(db, `chats_${teamName}`));
  return onSnapshot(q, (snapshot) => {
    const msgs: ChatMessage[] = [];
    snapshot.forEach((doc) => {
      msgs.push(doc.data() as ChatMessage);
    });
    // Sort by timestamp asc
    msgs.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    onMessages(msgs);
  });
}

export async function sendChatMessage(teamName: string, msg: Omit<ChatMessage, "id">) {
  const id = `${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  await setDoc(doc(db, `chats_${teamName}`, id), {
    ...msg,
    id
  });
}

/* ═══════════════════════════════════════════════════════════
   MEET & PLANNER SYSTEM (REAL-TIME CALENDAR)
   ═══════════════════════════════════════════════════════════ */

export interface PlannedMeet {
  id: string;
  title: string; // "Morning Meet", "EOD Meet", etc.
  team: string;
  createdBy: string;
  createdByName: string;
  date: string;
  time: string;
  meetLink?: string;
  notes?: string;
}

export function subscribeToMeets(onMeets: (meets: PlannedMeet[]) => void) {
  return onSnapshot(collection(db, "meets"), (snapshot) => {
    const list: PlannedMeet[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data() as PlannedMeet);
    });
    onMeets(list);
  });
}

export async function dbSaveMeet(meet: PlannedMeet) {
  await setDoc(doc(db, "meets", meet.id), meet);
}

export async function dbDeleteMeet(meetId: string) {
  await deleteDoc(doc(db, "meets", meetId));
}

/* ═══════════════════════════════════════════════════════════
   CUSTOM SALES OPTIONS (THE "+" ADD NEW OPTION FEATURE)
   ═══════════════════════════════════════════════════════════ */

export interface SaleOption {
  id: string;
  label: string; // Option name e.g., "Premium Rice", "Oil 1L"
  price: number; // default price or target
}

export function subscribeToSaleOptions(onOptions: (opts: SaleOption[]) => void) {
  return onSnapshot(collection(db, "sales_options"), (snapshot) => {
    const list: SaleOption[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data() as SaleOption);
    });
    if (list.length === 0) {
      // Seed default items
      const defaultOpts = [
        { id: "o1", label: "Wholesale Basmati Rice (25kg)", price: 2300 },
        { id: "o2", label: "Refined Sunflower Oil (15L)", price: 1850 },
        { id: "o3", label: "Premium Toor Dal (50kg)", price: 6200 },
        { id: "o4", label: "Sugar M Grade (50kg)", price: 2150 },
        { id: "o5", label: "Atta Whole Wheat (10kg)", price: 420 }
      ];
      defaultOpts.forEach((o) => {
        setDoc(doc(db, "sales_options", o.id), o);
      });
      onOptions(defaultOpts);
    } else {
      onOptions(list);
    }
  });
}

export async function dbAddSaleOption(opt: SaleOption) {
  await setDoc(doc(db, "sales_options", opt.id), opt);
}

export async function dbDeleteSaleOption(optId: string) {
  await deleteDoc(doc(db, "sales_options", optId));
}
