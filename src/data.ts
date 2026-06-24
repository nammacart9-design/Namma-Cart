import { User, Team, Sale } from "./types";

export const INIT_USERS: User[] = [
  {
    id: "u1",
    name: "Rajan Kumar",
    empId: "NC001",
    role: "Admin",
    team: "Management",
    mobile: "9876543210",
    email: "admin@nammacart.com",
    username: "admin",
    password: "admin123",
    status: "Active",
    joiningDate: "2022-01-01",
    manager: "—",
    target: { daily: 250000, weekly: 1500000, monthly: 6500000 },
  },
  {
    id: "u2",
    name: "Priya Sharma",
    empId: "NC002",
    role: "TL",
    team: "North Bangalore",
    mobile: "9845001001",
    email: "priya@nammacart.com",
    username: "priya",
    password: "admin123",
    status: "Active",
    joiningDate: "2022-03-15",
    manager: "Rajan Kumar",
    target: { daily: 250000, weekly: 1500000, monthly: 3200000 },
  },
  {
    id: "u3",
    name: "Arjun Reddy",
    empId: "NC003",
    role: "TL",
    team: "South Bangalore",
    mobile: "9845002002",
    email: "arjun@nammacart.com",
    username: "arjun",
    password: "admin123",
    status: "Active",
    joiningDate: "2022-04-01",
    manager: "Rajan Kumar",
    target: { daily: 250000, weekly: 1500000, monthly: 2800000 },
  },
  {
    id: "u4",
    name: "Kavitha Nair",
    empId: "NC004",
    role: "FO",
    team: "North Bangalore",
    mobile: "9845003003",
    email: "kavitha@nammacart.com",
    username: "kavitha",
    password: "admin123",
    status: "Active",
    joiningDate: "2022-06-01",
    manager: "Priya Sharma",
    target: { daily: 80000, weekly: 480000, monthly: 2100000 },
  },
  {
    id: "u5",
    name: "Suresh Babu",
    empId: "NC005",
    role: "FO",
    team: "North Bangalore",
    mobile: "9845004004",
    email: "suresh@nammacart.com",
    username: "suresh",
    password: "admin123",
    status: "Active",
    joiningDate: "2022-07-15",
    manager: "Priya Sharma",
    target: { daily: 80000, weekly: 480000, monthly: 2100000 },
  },
  {
    id: "u6",
    name: "Deepa Menon",
    empId: "NC006",
    role: "FO",
    team: "South Bangalore",
    mobile: "9845005005",
    email: "deepa@nammacart.com",
    username: "deepa",
    password: "admin123",
    status: "Active",
    joiningDate: "2022-08-01",
    manager: "Arjun Reddy",
    target: { daily: 75000, weekly: 450000, monthly: 1900000 },
  },
  {
    id: "u7",
    name: "Vinod Hegde",
    empId: "NC007",
    role: "FO",
    team: "South Bangalore",
    mobile: "9845006006",
    email: "vinod@nammacart.com",
    username: "vinod",
    password: "admin123",
    status: "Active",
    joiningDate: "2022-09-01",
    manager: "Arjun Reddy",
    target: { daily: 75000, weekly: 450000, monthly: 1900000 },
  },
  {
    id: "u8",
    name: "Anitha Rao",
    empId: "NC008",
    role: "FO",
    team: "North Bangalore",
    mobile: "9845007007",
    email: "anitha@nammacart.com",
    username: "anitha",
    password: "admin123",
    status: "Inactive",
    joiningDate: "2023-01-10",
    manager: "Priya Sharma",
    target: { daily: 80000, weekly: 480000, monthly: 2100000 },
  },
];

export const INIT_TEAMS: Team[] = [
  {
    id: "t1",
    name: "North Bangalore",
    code: "NBL",
    tlId: "u2",
    target: { daily: 235000, weekly: 1410000, monthly: 6100000 },
    areas: "Hebbal, Yelahanka, Jalahalli, Mathikere, Sadashivanagar",
  },
  {
    id: "t2",
    name: "South Bangalore",
    code: "SBL",
    tlId: "u3",
    target: { daily: 200000, weekly: 1200000, monthly: 5200000 },
    areas: "BTM Layout, Bannerghatta, JP Nagar, Jayanagar, Basavanagudi",
  },
];

export const SHOPS: [string, string][] = [
  ["Sri Lakshmi Stores", "560001"],
  ["Ganesh Wholesale", "560002"],
  ["Kumar Kirana", "560045"],
  ["Venkat Traders", "560076"],
  ["Ramesh Provision", "560010"],
  ["Mahalakshmi Mart", "560034"],
  ["Shree Traders", "560070"],
  ["Balaji Stores", "560068"],
  ["Nandini Supermart", "560040"],
  ["Om Sai Provision", "560056"],
  ["Rajesh Wholesale", "560058"],
  ["Subramanya Stores", "560023"],
  ["Vijaya Kirana", "560064"],
  ["Ravi Provision", "560011"],
  ["Prakash Traders", "560085"],
  ["Aishwarya Stores", "560025"],
  ["Sri Venkateshwara Mart", "560030"],
  ["Krishna Provision", "560072"],
];

export const TIMES_LIST: string[] = [
  "09:15 AM", "09:45 AM", "10:02 AM", "10:30 AM", "10:55 AM", "11:20 AM", "11:45 AM",
  "12:10 PM", "12:40 PM", "01:05 PM", "01:35 PM", "02:00 PM", "02:30 PM", "03:05 PM",
  "03:40 PM", "04:10 PM", "04:45 PM", "05:15 PM", "05:50 PM"
];

function rnd(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateSeedSales(users: User[]): Sale[] {
  const seedSales: Sale[] = [];
  const FO_LIST = users.filter((u) => u.role === "FO");
  let sc = 1;

  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - daysAgo);
    
    // Format date as YYYY-MM-DD
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    const dd = String(dt.getDate()).padStart(2, "0");
    const dateStr = `${yyyy}-${mm}-${dd}`;

    FO_LIST.forEach((fo) => {
      // Inactive FOs generate 0 items generally, unless close by
      const cnt = fo.status === "Inactive" ? (daysAgo < 5 ? rnd(0, 1) : 0) : rnd(2, 6);
      for (let i = 0; i < cnt; i++) {
        const shop = SHOPS[rnd(0, SHOPS.length - 1)];
        seedSales.push({
          id: `S${String(sc).padStart(4, "0")}`,
          orderId: `ORD-${yyyy}-${String(sc++).padStart(4, "0")}`,
          shopName: shop[0],
          pincode: shop[1],
          invoiceValue: rnd(12000, 130000),
          userId: fo.id,
          userName: fo.name,
          teamName: fo.team,
          date: dateStr,
          time: TIMES_LIST[rnd(0, TIMES_LIST.length - 1)],
          status: Math.random() > 0.12 ? "Completed" : "Pending",
          lat: 12.9716 + (Math.random() - 0.5) * 0.3,
          lng: 77.5946 + (Math.random() - 0.5) * 0.3,
          note: "",
          editedAt: null,
        });
      }
    });
  }
  // Return reversed so newest are at the top
  return seedSales.reverse();
}
