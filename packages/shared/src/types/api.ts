import type {
  Gender,
  GenderGate,
  Occupation,
  GenderPref,
  ListingStatus,
  ListingType,
  PaymentMethod,
  PaymentPurpose,
  PaymentStatus,
  ReportReason,
  Role,
  TenantPref,
} from "../constants/enums.js";

/** Standard API envelope returned by every endpoint. */
export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiFailure {
  success: false;
  error: {
    message: string;
    code?: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AreaDTO {
  id: number;
  slug: string;
  name: string;
  nameBn: string;
  parentId: number | null;
  children?: AreaDTO[];
}

export interface AmenityDTO {
  id: number;
  slug: string;
  name: string;
  nameBn: string;
  icon: string;
}

export interface LandmarkDTO {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  type: string;
  areaId: number;
}

export interface MeDTO {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: Role;
  avatarUrl: string | null;
  bio: string | null;
  isPhoneVerified: boolean;
  isVerifiedOwner: boolean;
  isBanned: boolean;
  createdAt: string;
  /** Paid contact pass end (ISO), or null. */
  contactPassUntil: string | null;
  // Tenant details — private, only ever sent to the user themselves.
  gender: Gender | null;
  university: string | null;
  address: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  occupation: Occupation | null;
  /** When the (private) ID card photo was uploaded, or null. The photo itself is at GET /users/me/id-card. */
  idCardUploadedAt: string | null;
}

export interface ListingImageDTO {
  id: string;
  url: string;
  sortOrder: number;
}

/** Compact listing used in search results and dashboards. */
export interface ListingCardDTO {
  id: string;
  slug: string;
  title: string;
  type: ListingType;
  rent: number;
  genderPref: GenderPref;
  tenantPref: TenantPref;
  availableSeats: number | null;
  availableFrom: string;
  mealSystem: boolean;
  isFeatured: boolean;
  status: ListingStatus;
  coverUrl: string | null;
  area: { slug: string; name: string; nameBn: string };
  createdAt: string;
  publishedAt: string | null;
  expiresAt: string | null;
  viewCount: number;
  rejectionReason: string | null;
}

export interface ListingDetailDTO extends ListingCardDTO {
  description: string;
  deposit: number | null;
  serviceCharge: number | null;
  utilitiesIncluded: boolean;
  areaId: number;
  /** null when the viewer is not logged in */
  addressLine: string | null;
  lat: string | null;
  lng: string | null;
  totalSeats: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  floor: number | null;
  images: ListingImageDTO[];
  amenities: AmenityDTO[];
  landmarks: { id: number; slug: string; shortName: string; name: string }[];
  owner: {
    id: string;
    name: string;
    isVerifiedOwner: boolean;
    memberSince: string;
    /** null when the viewer is not logged in */
    phone: string | null;
  };
  isOwner: boolean;
  isFavorite: boolean;
  /** Logged in, but phone + address are hidden until the viewer buys a contact pass. */
  contactLocked: boolean;
  /**
   * Gender rule (logged-in viewers who aren't the owner or staff): when set, phone, address and
   * messaging are hidden — "NEEDS_GENDER" until the viewer sets their gender, "MISMATCH" if the ad isn't for them.
   */
  genderGate: GenderGate;
  /** Tenant viewer hasn't added their occupation + ID card yet: phone, address and messaging stay hidden. */
  idCardRequired: boolean;
}

export interface AdminStatsDTO {
  users: number;
  listings: Record<ListingStatus, number>;
  newUsersLast7Days: number;
  openReports: number;
  pendingPayments: number;
}

/** Public fee settings (GET /settings). */
export interface SiteSettingsDTO {
  /** false = the whole site is free: no ad fee, contacts open to every logged-in user. */
  feesEnabled: boolean;
  adFeeBdt: number;
  passFeeBdt: number;
  passDays: number;
  bkashNumber: string;
  nagadNumber: string;
}

export interface PaymentDTO {
  id: string;
  purpose: PaymentPurpose;
  amountBdt: number;
  method: PaymentMethod;
  senderPhone: string | null;
  transactionId: string | null;
  status: PaymentStatus;
  adminNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
  listing: { id: string; slug: string; title: string; status: ListingStatus } | null;
  /** Present in staff lists. */
  user?: { id: string; name: string; phone: string; role: Role };
}

export interface SuperAdminStatsDTO {
  usersByRole: Record<Role, number>;
  revenueBdt: { total: number; adPosts: number; contactPasses: number; last30Days: number };
  payments: { pending: number; approved: number; rejected: number };
  activeContactPasses: number;
}

export interface InquiryDTO {
  id: string;
  message: string;
  status: "NEW" | "READ" | "REPLIED" | "CLOSED";
  createdAt: string;
  listing: { id: string; slug: string; title: string; coverUrl: string | null };
  /** Present in the landlord's inbox. Phone only if the sender chose to share it. */
  sender?: { id: string; name: string; phone: string | null };
  /** Present in the tenant's "sent" list. */
  owner?: { name: string };
}

export interface ReportDTO {
  id: string;
  reason: ReportReason;
  details: string | null;
  status: "OPEN" | "RESOLVED" | "DISMISSED";
  createdAt: string;
  reporter: { id: string; name: string };
  listing: { id: string; slug: string; title: string; status: ListingStatus; owner: { id: string; name: string } };
  /** How many open reports this listing has in total. */
  openReportsForListing: number;
}

export interface SitemapEntryDTO {
  slug: string;
  updatedAt: string;
}
