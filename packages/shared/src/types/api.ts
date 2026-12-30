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
import type { ReportStatus } from "../schemas/engagement.js";
import type { SupportType } from "../schemas/support.js";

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
  ownerId: string;
  slug: string;
  title: string;
  type: ListingType;
  rent: number;
  /** Who the ad is for. null when the viewer is not logged in. */
  genderPref: GenderPref | null;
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
  /** Only while the ad is archived. */
  archive: {
    reason: string | null;
    archivedAt: string | null;
    /** Set while the owner's request to repost is waiting for an admin. */
    requestedAt: string | null;
    requestMessage: string | null;
    /** Why the last request was declined. */
    declineReason: string | null;
  } | null;
}

export interface ListingDetailDTO extends ListingCardDTO {
  description: string;
  deposit: number | null;
  serviceCharge: number | null;
  utilitiesIncluded: boolean;
  /** null only on a draft without an area yet */
  areaId: number | null;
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
  /** Archived ads whose owner asked to repost. */
  repostRequests: number;
  pendingPayments: number;
  /** Open problem reports from the Contact us page. */
  openSupport: number;
}

/** Date ranges the dashboard charts offer. */
export const CHART_DAYS = [7, 30, 90] as const;
export type ChartDays = (typeof CHART_DAYS)[number];

/** Chart data: every number[] has one value per entry of `days` ("2026-12-28", Bangladesh time, oldest first). */
export interface OwnerViewsDTO {
  days: string[];
  views: number[];
  /** The landlord's visited ads in this period, most visits first. */
  ads: { id: string; title: string; views: number }[];
  /** First day with daily counts; null when nothing has been counted yet. */
  countedSince: string | null;
}

/** Visits per day for each of the landlord's ads, for the small charts on the ad cards. */
export interface OwnerAdViewsDTO {
  days: string[];
  /** Ad id → one number per day. Ads without visits in this period are left out. */
  byAd: Record<string, number[]>;
  countedSince: string | null;
}

export interface AdminChartsDTO {
  days: string[];
  views: number[];
  newTenants: number[];
  newLandlords: number[];
  newAds: number[];
  messages: number[];
  liveAdsByType: { type: ListingType; count: number }[];
  topAreas: { name: string; count: number }[];
  topAds: { slug: string; title: string; views: number }[];
  reportsByReason: { reason: ReportReason; count: number }[];
  countedSince: string | null;
}

export interface SuperAdminChartsDTO {
  days: string[];
  adPostIncome: number[];
  contactPassIncome: number[];
  totalUsers: number[];
  incomeByGateway: { gateway: string; amountBdt: number }[];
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
  /** Open requests to change a phone number. */
  openPhoneRequests: number;
  /** Archived ads whose owner asked to repost. */
  repostRequests: number;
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

/** A message from the Contact us page, as staff see it. */
export interface SupportRequestDTO {
  id: string;
  type: SupportType;
  message: string | null;
  oldPhone: string | null;
  newPhone: string | null;
  status: ReportStatus;
  createdAt: string;
  user: { id: string; name: string; phone: string; role: Role };
}

/** The same message, as its sender sees it. */
export type MySupportRequestDTO = Pick<SupportRequestDTO, "id" | "type" | "message" | "newPhone" | "status" | "createdAt">;

export interface SitemapEntryDTO {
  slug: string;
  updatedAt: string;
}
