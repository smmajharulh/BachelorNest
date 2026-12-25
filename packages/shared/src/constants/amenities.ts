export interface AmenitySeed {
  slug: string;
  name: string;
  nameBn: string;
  /** lucide-react icon name, used by the web app */
  icon: string;
}

export const AMENITIES: AmenitySeed[] = [
  { slug: "wifi", name: "WiFi", nameBn: "ওয়াইফাই", icon: "Wifi" },
  { slug: "gas", name: "Gas (line)", nameBn: "গ্যাস (লাইন)", icon: "Flame" },
  { slug: "cylinder-gas", name: "Gas (cylinder)", nameBn: "গ্যাস (সিলিন্ডার)", icon: "Flame" },
  { slug: "water-24h", name: "24h Water", nameBn: "২৪ ঘণ্টা পানি", icon: "Droplets" },
  { slug: "lift", name: "Lift", nameBn: "লিফট", icon: "ArrowUpDown" },
  { slug: "generator", name: "Generator / IPS", nameBn: "জেনারেটর / আইপিএস", icon: "Zap" },
  { slug: "security-guard", name: "Security guard", nameBn: "দারোয়ান", icon: "ShieldCheck" },
  { slug: "cctv", name: "CCTV", nameBn: "সিসিটিভি", icon: "Cctv" },
  { slug: "parking", name: "Parking", nameBn: "পার্কিং", icon: "Car" },
  { slug: "meal", name: "Meal system", nameBn: "খাবার ব্যবস্থা", icon: "UtensilsCrossed" },
  { slug: "furnished", name: "Furnished", nameBn: "ফার্নিশড", icon: "Sofa" },
  { slug: "attached-bath", name: "Attached bathroom", nameBn: "অ্যাটাচড বাথরুম", icon: "Bath" },
  { slug: "balcony", name: "Balcony", nameBn: "বারান্দা", icon: "Fence" },
  { slug: "rooftop", name: "Rooftop access", nameBn: "ছাদ", icon: "Building" },
  { slug: "fridge", name: "Fridge", nameBn: "ফ্রিজ", icon: "Refrigerator" },
  { slug: "washing-machine", name: "Washing machine", nameBn: "ওয়াশিং মেশিন", icon: "WashingMachine" },
];
