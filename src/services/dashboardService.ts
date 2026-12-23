import Donor from "../models/donorModel";
import Payment from "../models/paymentModel";
import { buildSelectableYears } from "../utils/yearOptions";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export interface DashboardSummaryQuery {
  year?: string;
  search?: string;
}

export interface MonthlyDonationPoint {
  month: string;
  monthIndex: number;
  amount: number;
  count: number;
}

export interface YearlyDonationPoint {
  year: number;
  amount: number;
  count: number;
}

export interface PaymentMethodPoint {
  method: string;
  amount: number;
  count: number;
}

export interface DashboardDonorItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  countryName: string;
  pan: string;
  joinedAt: Date | null;
  totalDonated: number;
  donationCount: number;
  lastDonatedAt: Date | null;
}

export interface DashboardPaymentItem {
  id: string;
  donorName: string;
  donorEmail: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod: string;
  razorpayPaymentId: string;
  failureReason: string;
  date: Date | null;
}

export interface DashboardSummaryResult {
  selectedYear: number | "all";
  availableYears: number[];
  stats: {
    totalDonations: number;
    paidDonationsCount: number;
    averageDonation: number;
    failedDonationsCount: number;
    pendingDonationsCount: number;
    totalDonors: number;
    allTimeTotalDonors: number;
    activeDonorsCount: number;
  };
  monthlyDonations: MonthlyDonationPoint[];
  yearlyDonations: YearlyDonationPoint[];
  paymentMethods: PaymentMethodPoint[];
  donors: DashboardDonorItem[];
  payments: DashboardPaymentItem[];
}

const getYearDateRange = (year: number) => ({
  start: new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0)),
  end: new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0, 0)),
});

const parseSelectedYear = (rawYear?: string): number | "all" => {
  if (!rawYear) return new Date().getUTCFullYear();
  const trimmed = rawYear.trim().toLowerCase();
  if (trimmed === "all") return "all";
  const parsed = Number.parseInt(trimmed, 10);
  if (Number.isFinite(parsed) && parsed >= 2000 && parsed <= 2100) {
    return parsed;
  }
  return new Date().getUTCFullYear();
};

const getEffectivePaymentDate = (payment: {
  paidAt?: Date | null;
  createdAt?: Date;
}): Date | null => {
  if (payment.paidAt) return new Date(payment.paidAt);
  if (payment.createdAt) return new Date(payment.createdAt);
  return null;
};

export const getDashboardSummary = async (
  query: DashboardSummaryQuery = {}
): Promise<DashboardSummaryResult> => {
  const selectedYear = parseSelectedYear(query.year);
  const search = query.search?.trim().toLowerCase() ?? "";

  const [allPayments, allDonors] = await Promise.all([
    Payment.find()
      .select(
        "donorId amount currency status paymentMethod razorpayPaymentId failureReason paidAt createdAt"
      )
      .lean(),
    Donor.find()
      .select(
        "name email fullPhone mobile countryName pan createdAt"
      )
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  // Discover all available years from both payments and donors
  const yearSet = new Set<number>([new Date().getUTCFullYear()]);
  const yearlyMap = new Map<number, { amount: number; count: number }>();

  for (const payment of allPayments) {
    const dt = getEffectivePaymentDate(payment);
    if (!dt) continue;
    const yr = dt.getUTCFullYear();
    yearSet.add(yr);

    if (payment.status === "paid") {
      const current = yearlyMap.get(yr) ?? { amount: 0, count: 0 };
      current.amount += Number(payment.amount || 0);
      current.count += 1;
      yearlyMap.set(yr, current);
    }
  }

  for (const donor of allDonors) {
    const createdAt = (donor as { createdAt?: Date }).createdAt;
    if (createdAt) {
      yearSet.add(new Date(createdAt).getUTCFullYear());
    }
  }

  const availableYears = buildSelectableYears(yearSet);
  const chartYearSet = new Set<number>(yearlyMap.keys());
  if (selectedYear !== "all") {
    chartYearSet.add(selectedYear);
  }
  if (chartYearSet.size === 0) {
    chartYearSet.add(new Date().getUTCFullYear());
  }
  const yearlyDonations: YearlyDonationPoint[] = Array.from(chartYearSet)
    .sort((a, b) => a - b)
    .map((year) => ({
      year,
      amount: yearlyMap.get(year)?.amount ?? 0,
      count: yearlyMap.get(year)?.count ?? 0,
    }));

  // Filter payments for selected year
  const range =
    selectedYear === "all" ? null : getYearDateRange(selectedYear);

  const filteredPayments = allPayments.filter((payment) => {
    if (!range) return true;
    const dt = getEffectivePaymentDate(payment);
    if (!dt) return false;
    return dt >= range.start && dt < range.end;
  });

  const paidPayments = filteredPayments.filter((p) => p.status === "paid");
  const failedDonationsCount = filteredPayments.filter(
    (p) => p.status === "failed"
  ).length;
  const pendingDonationsCount = filteredPayments.filter(
    (p) => p.status === "created" || p.status === "pending"
  ).length;

  const totalDonations = paidPayments.reduce(
    (sum, p) => sum + Number(p.amount || 0),
    0
  );
  const paidDonationsCount = paidPayments.length;
  const averageDonation =
    paidDonationsCount > 0 ? Math.round(totalDonations / paidDonationsCount) : 0;

  // Monthly breakdown (12 months for selected year / aggregated across all years)
  const monthlyDonations: MonthlyDonationPoint[] = MONTH_LABELS.map(
    (month, monthIndex) => ({
      month,
      monthIndex,
      amount: 0,
      count: 0,
    })
  );

  const methodMap = new Map<string, { amount: number; count: number }>();
  const donorTotals = new Map<
    string,
    { totalDonated: number; donationCount: number; lastDonatedAt: Date | null }
  >();

  for (const payment of paidPayments) {
    const amount = Number(payment.amount || 0);
    const dt = getEffectivePaymentDate(payment);
    if (dt) {
      const m = dt.getUTCMonth();
      const target = monthlyDonations[m];
      if (target) {
        target.amount += amount;
        target.count += 1;
      }
    }

    const method = (payment.paymentMethod || "other").trim().toLowerCase();
    const methodEntry = methodMap.get(method) ?? { amount: 0, count: 0 };
    methodEntry.amount += amount;
    methodEntry.count += 1;
    methodMap.set(method, methodEntry);

    if (payment.donorId) {
      const key = payment.donorId.toString();
      const existing = donorTotals.get(key) ?? {
        totalDonated: 0,
        donationCount: 0,
        lastDonatedAt: null,
      };
      existing.totalDonated += amount;
      existing.donationCount += 1;
      if (dt && (!existing.lastDonatedAt || dt > existing.lastDonatedAt)) {
        existing.lastDonatedAt = dt;
      }
      donorTotals.set(key, existing);
    }
  }

  const paymentMethods: PaymentMethodPoint[] = Array.from(methodMap.entries())
    .map(([method, values]) => ({
      method,
      amount: values.amount,
      count: values.count,
    }))
    .sort((a, b) => b.amount - a.amount);

  // Build donor list with selected-year donation totals
  const donorsCreatedInYear = allDonors.filter((donor) => {
    if (!range) return true;
    const createdAt = (donor as { createdAt?: Date }).createdAt;
    if (!createdAt) return false;
    const dt = new Date(createdAt);
    return dt >= range.start && dt < range.end;
  });

  const donorItems: DashboardDonorItem[] = allDonors
    .map((donor) => {
      const id = donor._id.toString();
      const agg = donorTotals.get(id);
      const createdAt = (donor as { createdAt?: Date }).createdAt ?? null;
      return {
        id,
        name: donor.name?.trim() || "Unnamed Donor",
        email: donor.email?.trim() || "",
        phone: donor.fullPhone?.trim() || donor.mobile?.trim() || "",
        countryName: donor.countryName?.trim() || "",
        pan: donor.pan?.trim() || "",
        joinedAt: createdAt ? new Date(createdAt) : null,
        totalDonated: agg?.totalDonated ?? 0,
        donationCount: agg?.donationCount ?? 0,
        lastDonatedAt: agg?.lastDonatedAt ?? null,
      };
    })
    .filter((item) => {
      if (range) {
        const joinedInYear =
          item.joinedAt &&
          item.joinedAt >= range.start &&
          item.joinedAt < range.end;
        if (!joinedInYear && item.donationCount === 0) return false;
      }
      if (!search) return true;
      return (
        item.name.toLowerCase().includes(search) ||
        item.email.toLowerCase().includes(search) ||
        item.phone.toLowerCase().includes(search) ||
        item.countryName.toLowerCase().includes(search)
      );
    })
    .sort((a, b) => {
      if (b.totalDonated !== a.totalDonated) {
        return b.totalDonated - a.totalDonated;
      }
      const bTime = b.joinedAt?.getTime() ?? 0;
      const aTime = a.joinedAt?.getTime() ?? 0;
      return bTime - aTime;
    });

  const donorLookup = new Map(
    allDonors.map((d) => [
      d._id.toString(),
      { name: d.name?.trim() || "Unnamed Donor", email: d.email?.trim() || "" },
    ])
  );

  const payments: DashboardPaymentItem[] = filteredPayments
    .map((p) => {
      const donorMeta = p.donorId
        ? donorLookup.get(p.donorId.toString())
        : undefined;
      return {
        id: p._id.toString(),
        donorName: donorMeta?.name || "Anonymous Donor",
        donorEmail: donorMeta?.email || "",
        amount: Number(p.amount || 0),
        currency: p.currency || "INR",
        status: p.status || "created",
        paymentMethod: p.paymentMethod || "other",
        razorpayPaymentId: p.razorpayPaymentId || "",
        failureReason: p.failureReason || "",
        date: getEffectivePaymentDate(p),
      };
    })
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));

  return {
    selectedYear,
    availableYears,
    stats: {
      totalDonations,
      paidDonationsCount,
      averageDonation,
      failedDonationsCount,
      pendingDonationsCount,
      totalDonors: donorsCreatedInYear.length,
      allTimeTotalDonors: allDonors.length,
      activeDonorsCount: donorTotals.size,
    },
    monthlyDonations,
    yearlyDonations,
    paymentMethods,
    donors: donorItems,
    payments,
  };
};
