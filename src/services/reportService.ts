import mongoose from "mongoose";
import Donor from "../models/donorModel";
import Payment from "../models/paymentModel";

export interface DonationReportQuery {
  year?: string;
  status?: string;
  method?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface DonationReportRow {
  id: string;
  donorId: string | null;
  donorName: string;
  donorEmail: string;
  donorPhone: string;
  donorCountry: string;
  donorPan: string;
  donorAddress: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  isDemoMode: boolean;
  failureReason: string;
  receiptNumber: string;
  financialYear: string;
  certificateNumber: string;
  assessmentYear: string;
  date: Date | null;
}

interface RawReceipt {
  paymentId?: mongoose.Types.ObjectId | string;
  receiptNumber?: string;
  financialYear?: string;
}

interface RawCertificate {
  paymentId?: mongoose.Types.ObjectId | string;
  certificateNumber?: string;
  assessmentYear?: string;
}

const getEffectiveDate = (payment: {
  paidAt?: Date | null;
  createdAt?: Date;
}): Date | null => {
  if (payment.paidAt) return new Date(payment.paidAt);
  if (payment.createdAt) return new Date(payment.createdAt);
  return null;
};

export const getDonationReport = async (query: DonationReportQuery = {}) => {
  const db = mongoose.connection.db;

  const [allPayments, allDonors, rawReceipts, rawCertificates] =
    await Promise.all([
      Payment.find().sort({ createdAt: -1 }).lean(),
      Donor.find().lean(),
      db
        ? (db
            .collection("receipts")
            .find(
              {},
              {
                projection: {
                  paymentId: 1,
                  receiptNumber: 1,
                  financialYear: 1,
                },
              }
            )
            .toArray() as Promise<RawReceipt[]>)
        : Promise.resolve([] as RawReceipt[]),
      db
        ? (db
            .collection("certificate80gs")
            .find(
              {},
              {
                projection: {
                  paymentId: 1,
                  certificateNumber: 1,
                  assessmentYear: 1,
                },
              }
            )
            .toArray() as Promise<RawCertificate[]>)
        : Promise.resolve([] as RawCertificate[]),
    ]);

  const donorMap = new Map(allDonors.map((d) => [d._id.toString(), d]));
  const receiptMap = new Map<string, RawReceipt>();
  for (const r of rawReceipts) {
    if (r.paymentId) receiptMap.set(r.paymentId.toString(), r);
  }
  const certMap = new Map<string, RawCertificate>();
  for (const c of rawCertificates) {
    if (c.paymentId) certMap.set(c.paymentId.toString(), c);
  }

  const yearSet = new Set<number>([new Date().getUTCFullYear()]);
  const methodSet = new Set<string>();

  const enriched: DonationReportRow[] = allPayments.map((payment) => {
    const id = payment._id.toString();
    const donor = payment.donorId
      ? donorMap.get(payment.donorId.toString())
      : undefined;
    const receipt = receiptMap.get(id);
    const cert = certMap.get(id);
    const date = getEffectiveDate(payment);
    const method = (payment.paymentMethod || "other").trim().toLowerCase();

    if (date) yearSet.add(date.getUTCFullYear());
    if (method) methodSet.add(method);

    return {
      id,
      donorId: payment.donorId ? payment.donorId.toString() : null,
      donorName: donor?.name?.trim() || "Anonymous Donor",
      donorEmail: donor?.email?.trim() || "",
      donorPhone: donor?.fullPhone?.trim() || donor?.mobile?.trim() || "",
      donorCountry: donor?.countryName?.trim() || "",
      donorPan: donor?.pan?.trim() || "",
      donorAddress: donor?.address?.trim() || "",
      amount: Number(payment.amount || 0),
      currency: payment.currency || "INR",
      status: (payment.status || "created").trim().toLowerCase(),
      paymentMethod: method,
      razorpayOrderId: payment.razorpayOrderId || "",
      razorpayPaymentId: payment.razorpayPaymentId || "",
      isDemoMode: Boolean(payment.isDemoMode),
      failureReason: payment.failureReason || "",
      receiptNumber: receipt?.receiptNumber || "",
      financialYear: receipt?.financialYear || "",
      certificateNumber: cert?.certificateNumber || "",
      assessmentYear: cert?.assessmentYear || "",
      date,
    };
  });

  // Apply filters
  const rawYear = query.year?.trim().toLowerCase();
  const parsedYear =
    rawYear && rawYear !== "all" ? Number.parseInt(rawYear, 10) : null;
  const statusFilter = query.status?.trim().toLowerCase();
  const methodFilter = query.method?.trim().toLowerCase();
  const search = query.search?.trim().toLowerCase() ?? "";

  const startDate = query.startDate ? new Date(query.startDate) : null;
  if (startDate && !Number.isNaN(startDate.getTime())) {
    startDate.setUTCHours(0, 0, 0, 0);
  }
  const endDate = query.endDate ? new Date(query.endDate) : null;
  if (endDate && !Number.isNaN(endDate.getTime())) {
    endDate.setUTCHours(23, 59, 59, 999);
  }

  const rows = enriched
    .filter((row) => {
      if (parsedYear && Number.isFinite(parsedYear)) {
        if (!row.date || row.date.getUTCFullYear() !== parsedYear) return false;
      }

      if (statusFilter && statusFilter !== "all") {
        if (row.status !== statusFilter) return false;
      }

      if (methodFilter && methodFilter !== "all") {
        if (row.paymentMethod !== methodFilter) return false;
      }

      if (startDate && !Number.isNaN(startDate.getTime())) {
        if (!row.date || row.date < startDate) return false;
      }

      if (endDate && !Number.isNaN(endDate.getTime())) {
        if (!row.date || row.date > endDate) return false;
      }

      if (search) {
        const haystack = [
          row.donorName,
          row.donorEmail,
          row.donorPhone,
          row.donorPan,
          row.donorCountry,
          row.receiptNumber,
          row.certificateNumber,
          row.razorpayPaymentId,
          row.razorpayOrderId,
          row.paymentMethod,
          row.status,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(search)) return false;
      }

      return true;
    })
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));

  const paidRows = rows.filter((r) => r.status === "paid");
  const totalAmount = paidRows.reduce((sum, r) => sum + r.amount, 0);
  const uniqueDonorSet = new Set(
    paidRows.map((r) => r.donorId).filter((id): id is string => Boolean(id))
  );

  return {
    availableYears: Array.from(yearSet).sort((a, b) => b - a),
    availableMethods: Array.from(methodSet).sort(),
    summary: {
      totalAmount,
      totalRecords: rows.length,
      paidCount: paidRows.length,
      pendingCount: rows.filter(
        (r) => r.status === "created" || r.status === "pending"
      ).length,
      failedCount: rows.filter((r) => r.status === "failed").length,
      averageAmount:
        paidRows.length > 0 ? Math.round(totalAmount / paidRows.length) : 0,
      uniqueDonors: uniqueDonorSet.size,
      receiptsIssuedCount: rows.filter((r) => Boolean(r.receiptNumber)).length,
    },
    rows,
  };
};
