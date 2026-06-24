export interface Target {
  daily: number;
  weekly: number;
  monthly: number;
}

export interface User {
  id: string;
  name: string;
  empId: string;
  role: "Admin" | "TL" | "FO";
  team: string;
  mobile: string;
  email: string;
  username: string;
  password?: string;
  status: "Active" | "Inactive";
  joiningDate: string;
  manager: string;
  target: Target;
}

export interface Team {
  id: string;
  name: string;
  code: string;
  tlId: string;
  target: Target;
  areas: string;
}

export interface Sale {
  id: string;
  orderId: string;
  shopName: string;
  pincode: string;
  invoiceValue: number;
  userId: string;
  userName: string;
  teamName: string;
  date: string;
  time: string;
  status: "Completed" | "Pending";
  lat?: number;
  lng?: number;
  note?: string;
  editedAt?: string | null;
}

export interface CompanySettings {
  name: string;
  tagline: string;
  logoUrl?: string;
}

export interface CustomField {
  id: string | number;
  label: string;
  type: string;
  required: boolean;
  default: boolean;
}
