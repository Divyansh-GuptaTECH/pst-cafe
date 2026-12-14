const SUPABASE_URL = "https://qpddrbgteviknrhcfdjf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_pdL2kVnX3wxvCYaNItC8BQ_9coGeNa-";

const STORE_STATIC = {
  upiQrImage: "qr.jpeg",
  maxQtyPerItem: 1,
  pickupSlots: [
    "Today 6:00 – 8:00 PM",
    "Today 8:00 – 10:00 PM",
    "Tomorrow 9:00 – 11:00 AM",
    "Tomorrow 6:00 – 8:00 PM",
  ],
};


const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
