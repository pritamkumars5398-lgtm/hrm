/**
 * Production-grade client-side mock provider for Keystone HRM SuperAdmin platform.
 * Enables 100% offline and prototype functionality when running on Vercel without a live backend.
 */

import type { InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import type { SuperAdminUser } from '../auth/superAdminAuthStore';
import type { DashboardStatsResponse } from '../services/dashboardService';
import type { CompanyItem, CompaniesListResponse, CompanyStatsResponse } from '../services/companiesService';
import type { SubscriptionItem, SubscriptionStats } from '../services/subscriptionsService';
import type { SupportTicket, TicketStatsResponse } from '../services/supportService';
import type { PlatformInvoice, InvoiceStatsResponse } from '../services/invoicesService';
import type { PlatformStaffMember } from '../services/teamService';
import type { PlatformAuditLog, AuditLogsResponse } from '../services/auditLogsService';
import type { PlatformAnnouncement, AnnouncementListResponse } from '../services/announcementsService';
import type { PlatformEnquiry, EnquiryStatsResponse } from '../services/enquiriesService';
import type { PlatformSettings } from '../services/settingsService';
import type { PlanFeatureConfig } from '../services/plansService';
import type { ReminderRule, MessageTemplate, MessageLogsResponse } from '../services/communicationService';
import type { AnalyticsResponse } from '../services/analyticsService';

export const SEEDED_SUPERADMIN_USERS = [
  {
    id: 'pu-owner-01',
    email: 'owner@keystonehrm.com',
    password: 'SuperAdmin123!',
    name: 'Platform Owner',
    role: 'platform_owner' as const,
  },
  {
    id: 'pu-support-02',
    email: 'support@keystonehrm.com',
    password: 'Support123!',
    name: 'Pooja Sharma (Support Lead)',
    role: 'support' as const,
  },
  {
    id: 'pu-billing-03',
    email: 'billing@keystonehrm.com',
    password: 'Billing123!',
    name: 'Rohan Mehra (Finance & Billing)',
    role: 'billing' as const,
  },
];

export const MOCK_COMPANIES: CompanyItem[] = [
  {
    id: 'cmp-difmo-01',
    name: 'DIFMO PRIVATE LIMITED',
    slug: 'difmo',
    logo: 'https://res.cloudinary.com/dxju8ikk4/image/upload/v1777468072/difmo_banner_final.png',
    industry: 'Software & Technology',
    size: '100-250',
    status: 'active',
    plan: 'platinum',
    adminName: 'Rajesh Kumar',
    adminEmail: 'info@difmo.com',
    adminPhone: '+91 98765 43210',
    employeeCount: 142,
    employeeLimit: -1,
    subscriptionEndDate: '2027-11-20T00:00:00.000Z',
    daysLeft: 359,
    subscriptionState: 'active',
    lastActiveAt: new Date().toISOString(),
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'cmp-alderway-02',
    name: 'Alderway Design Studio',
    slug: 'alderway',
    logo: null,
    industry: 'Creative & UI/UX',
    size: '25-50',
    status: 'active',
    plan: 'gold',
    adminName: 'Priya Nair',
    adminEmail: 'owner@demo.com',
    adminPhone: '+91 98234 56789',
    employeeCount: 42,
    employeeLimit: 100,
    subscriptionEndDate: '2027-04-15T00:00:00.000Z',
    daysLeft: 140,
    subscriptionState: 'active',
    lastActiveAt: new Date().toISOString(),
    createdAt: '2026-02-14T00:00:00.000Z',
  },
  {
    id: 'cmp-purebite-03',
    name: 'PureBite Dental Clinics',
    slug: 'purebite',
    logo: null,
    industry: 'Healthcare & Dental',
    size: '10-25',
    status: 'active',
    plan: 'gold',
    adminName: 'Dr. Rishu Singh',
    adminEmail: 'dr.rishu@purebite.in',
    adminPhone: '+91 91234 56780',
    employeeCount: 28,
    employeeLimit: 50,
    subscriptionEndDate: '2026-12-05T00:00:00.000Z',
    daysLeft: 9,
    subscriptionState: 'expiring',
    lastActiveAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    createdAt: '2026-03-22T00:00:00.000Z',
  },
  {
    id: 'cmp-smarthotel-04',
    name: 'Smart Hotel Group',
    slug: 'smarthotel',
    logo: null,
    industry: 'Hospitality',
    size: '50-100',
    status: 'active',
    plan: 'platinum',
    adminName: 'Amit Saxena',
    adminEmail: 'mgmt@smarthotel.in',
    adminPhone: '+91 99887 76655',
    employeeCount: 88,
    employeeLimit: 200,
    subscriptionEndDate: '2027-08-30T00:00:00.000Z',
    daysLeft: 277,
    subscriptionState: 'active',
    lastActiveAt: new Date().toISOString(),
    createdAt: '2026-04-01T00:00:00.000Z',
  },
  {
    id: 'cmp-karyalog-05',
    name: 'Karyalog Logistics & Supply',
    slug: 'karyalog',
    logo: null,
    industry: 'Logistics & Transportation',
    size: '50-100',
    status: 'active',
    plan: 'gold',
    adminName: 'Vikas Pandey',
    adminEmail: 'ops@karyalog.com',
    adminPhone: '+91 97654 32109',
    employeeCount: 65,
    employeeLimit: 100,
    subscriptionEndDate: '2026-12-01T00:00:00.000Z',
    daysLeft: 5,
    subscriptionState: 'expiring',
    lastActiveAt: new Date().toISOString(),
    createdAt: '2026-05-18T00:00:00.000Z',
  },
  {
    id: 'cmp-greenwash-06',
    name: 'Greenwash Eco Solutions',
    slug: 'greenwash',
    logo: null,
    industry: 'Automotive Cleaning',
    size: '10-25',
    status: 'active',
    plan: 'silver',
    adminName: 'Sanjay Verma',
    adminEmail: 'admin@greenwash.co.in',
    adminPhone: '+91 96543 21098',
    employeeCount: 16,
    employeeLimit: 25,
    subscriptionEndDate: '2027-02-28T00:00:00.000Z',
    daysLeft: 94,
    subscriptionState: 'active',
    lastActiveAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    createdAt: '2026-06-11T00:00:00.000Z',
  },
  {
    id: 'cmp-vertex-07',
    name: 'Vertex Media Labs',
    slug: 'vertex',
    logo: null,
    industry: 'Media & Marketing',
    size: '1-10',
    status: 'trial',
    plan: 'silver',
    adminName: 'Neha Chawla',
    adminEmail: 'neha@vertexlabs.com',
    adminPhone: '+91 95432 10987',
    employeeCount: 7,
    employeeLimit: 25,
    subscriptionEndDate: '2026-11-30T00:00:00.000Z',
    daysLeft: 4,
    subscriptionState: 'trialing',
    lastActiveAt: new Date().toISOString(),
    createdAt: '2026-11-16T00:00:00.000Z',
  },
  {
    id: 'cmp-zenith-08',
    name: 'Zenith Software Corp',
    slug: 'zenith',
    logo: null,
    industry: 'Information Technology',
    size: '100-250',
    status: 'active',
    plan: 'platinum',
    adminName: 'Gaurav Singhal',
    adminEmail: 'hr@zenithcorp.in',
    adminPhone: '+91 94321 09876',
    employeeCount: 165,
    employeeLimit: -1,
    subscriptionEndDate: '2027-10-15T00:00:00.000Z',
    daysLeft: 323,
    subscriptionState: 'active',
    lastActiveAt: new Date().toISOString(),
    createdAt: '2026-07-04T00:00:00.000Z',
  },
  {
    id: 'cmp-apex-09',
    name: 'Apex Courier Express',
    slug: 'apex',
    logo: null,
    industry: 'Freight & Courier',
    size: '10-25',
    status: 'active',
    plan: 'silver',
    adminName: 'Kunal Roy',
    adminEmail: 'kunal@apexexpress.com',
    adminPhone: '+91 93210 98765',
    employeeCount: 19,
    employeeLimit: 25,
    subscriptionEndDate: '2026-11-28T00:00:00.000Z',
    daysLeft: 2,
    subscriptionState: 'expiring',
    lastActiveAt: new Date(Date.now() - 3600000 * 20).toISOString(),
    createdAt: '2026-08-19T00:00:00.000Z',
  },
  {
    id: 'cmp-cloudscale-10',
    name: 'CloudScale Technologies',
    slug: 'cloudscale',
    logo: null,
    industry: 'Cloud Infrastructure',
    size: '25-50',
    status: 'suspended',
    plan: 'gold',
    adminName: 'Deepak Rao',
    adminEmail: 'deepak@cloudscale.io',
    adminPhone: '+91 92109 87654',
    employeeCount: 34,
    employeeLimit: 100,
    subscriptionEndDate: '2026-10-15T00:00:00.000Z',
    daysLeft: 0,
    subscriptionState: 'expired',
    lastActiveAt: '2026-10-14T00:00:00.000Z',
    createdAt: '2026-09-02T00:00:00.000Z',
  },
];

export const MOCK_SUBSCRIPTIONS: SubscriptionItem[] = [
  {
    id: 'sub-01',
    companyId: 'cmp-difmo-01',
    companyName: 'DIFMO PRIVATE LIMITED',
    companySlug: 'difmo',
    adminEmail: 'info@difmo.com',
    adminPhone: '+91 98765 43210',
    planKey: 'platinum',
    billingCycle: 'yearly',
    startDate: '2026-11-20T00:00:00.000Z',
    endDate: '2027-11-20T00:00:00.000Z',
    daysRemaining: 359,
    status: 'active',
    autoRenew: true,
    amount: 399990,
    discount: 0,
    employeeCount: 142,
    employeeLimit: -1,
  },
  {
    id: 'sub-02',
    companyId: 'cmp-alderway-02',
    companyName: 'Alderway Design Studio',
    companySlug: 'alderway',
    adminEmail: 'owner@demo.com',
    adminPhone: '+91 98234 56789',
    planKey: 'gold',
    billingCycle: 'yearly',
    startDate: '2026-04-15T00:00:00.000Z',
    endDate: '2027-04-15T00:00:00.000Z',
    daysRemaining: 140,
    status: 'active',
    autoRenew: true,
    amount: 149990,
    discount: 10000,
    employeeCount: 42,
    employeeLimit: 100,
  },
  {
    id: 'sub-03',
    companyId: 'cmp-purebite-03',
    companyName: 'PureBite Dental Clinics',
    companySlug: 'purebite',
    adminEmail: 'dr.rishu@purebite.in',
    adminPhone: '+91 91234 56780',
    planKey: 'gold',
    billingCycle: 'monthly',
    startDate: '2026-11-05T00:00:00.000Z',
    endDate: '2026-12-05T00:00:00.000Z',
    daysRemaining: 9,
    status: 'expiring',
    autoRenew: true,
    amount: 14999,
    discount: 0,
    employeeCount: 28,
    employeeLimit: 50,
  },
  {
    id: 'sub-04',
    companyId: 'cmp-karyalog-05',
    companyName: 'Karyalog Logistics & Supply',
    companySlug: 'karyalog',
    adminEmail: 'ops@karyalog.com',
    adminPhone: '+91 97654 32109',
    planKey: 'gold',
    billingCycle: 'monthly',
    startDate: '2026-11-01T00:00:00.000Z',
    endDate: '2026-12-01T00:00:00.000Z',
    daysRemaining: 5,
    status: 'expiring',
    autoRenew: false,
    amount: 14999,
    discount: 0,
    employeeCount: 65,
    employeeLimit: 100,
  },
  {
    id: 'sub-05',
    companyId: 'cmp-vertex-07',
    companyName: 'Vertex Media Labs',
    companySlug: 'vertex',
    adminEmail: 'neha@vertexlabs.com',
    adminPhone: '+91 95432 10987',
    planKey: 'silver',
    billingCycle: 'monthly',
    startDate: '2026-11-16T00:00:00.000Z',
    endDate: '2026-11-30T00:00:00.000Z',
    daysRemaining: 4,
    status: 'trialing',
    autoRenew: false,
    amount: 0,
    discount: 0,
    employeeCount: 7,
    employeeLimit: 25,
  },
  {
    id: 'sub-06',
    companyId: 'cmp-apex-09',
    companyName: 'Apex Courier Express',
    companySlug: 'apex',
    adminEmail: 'kunal@apexexpress.com',
    adminPhone: '+91 93210 98765',
    planKey: 'silver',
    billingCycle: 'monthly',
    startDate: '2026-10-28T00:00:00.000Z',
    endDate: '2026-11-28T00:00:00.000Z',
    daysRemaining: 2,
    status: 'expiring',
    autoRenew: false,
    amount: 4999,
    discount: 0,
    employeeCount: 19,
    employeeLimit: 25,
  },
];

export const MOCK_PLANS: Record<string, PlanFeatureConfig> = {
  silver: {
    key: 'silver',
    name: 'Silver Starter',
    monthlyPrice: 4999,
    yearlyPrice: 49990,
    employeeLimit: 25,
    adminSeats: 2,
    storageGB: 10,
    supportLevel: 'Standard Email (24h SLA)',
    trialDays: 14,
    highlights: ['Core HRMS & Directory', 'Clock-in & Geo Attendance', 'Standard Leaves', 'Self-service Payslips'],
    features: {
      attendance: true,
      leave: true,
      payroll: true,
      recruitment: false,
      performance: false,
      aiCopilot: false,
    },
    activeCompaniesCount: 14,
  },
  gold: {
    key: 'gold',
    name: 'Gold Growth',
    monthlyPrice: 14999,
    yearlyPrice: 149990,
    employeeLimit: 100,
    adminSeats: 5,
    storageGB: 50,
    supportLevel: 'Priority Chat & Email (4h SLA)',
    trialDays: 14,
    highlights: ['All Starter Features', 'Performance Appraisals', 'Expense Management', 'Automated Bulk Payroll', 'WhatsApp Alerts'],
    features: {
      attendance: true,
      leave: true,
      payroll: true,
      recruitment: true,
      performance: true,
      aiCopilot: true,
    },
    activeCompaniesCount: 22,
  },
  platinum: {
    key: 'platinum',
    name: 'Platinum Enterprise',
    monthlyPrice: 39999,
    yearlyPrice: 399990,
    employeeLimit: -1,
    adminSeats: -1,
    storageGB: 500,
    supportLevel: 'Dedicated CSM & 24/7 Phone (1h SLA)',
    trialDays: 30,
    highlights: ['Unlimited Workspaces & Staff', 'Enterprise SSO & SAML', 'Custom Payroll Formulas', 'Statutory Compliance Auto-Filing', 'Dedicated Database Isolation'],
    features: {
      attendance: true,
      leave: true,
      payroll: true,
      recruitment: true,
      performance: true,
      aiCopilot: true,
      customIntegrations: true,
      sso: true,
    },
    activeCompaniesCount: 12,
  },
};

export const MOCK_INVOICES: PlatformInvoice[] = [
  {
    id: 'inv-001',
    companyId: 'cmp-difmo-01',
    subscriptionId: 'sub-01',
    invoiceNo: 'KEY-INV-2026-0042',
    subtotal: 399990,
    tax: 71998.2,
    cgst: 35999.1,
    sgst: 35999.1,
    amount: 471988.2,
    status: 'paid',
    dueDate: '2026-11-20T00:00:00.000Z',
    paidAt: '2026-11-20T10:15:00.000Z',
    method: 'Razorpay NetBanking',
    reference: 'pay_Nz78aB901cDeFg',
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T10:15:00.000Z',
    company: {
      id: 'cmp-difmo-01',
      name: 'DIFMO PRIVATE LIMITED',
      slug: 'difmo',
      adminEmail: 'info@difmo.com',
      adminName: 'Rajesh Kumar',
    },
  },
  {
    id: 'inv-002',
    companyId: 'cmp-purebite-03',
    subscriptionId: 'sub-03',
    invoiceNo: 'KEY-INV-2026-0041',
    subtotal: 14999,
    tax: 2699.82,
    cgst: 1349.91,
    sgst: 1349.91,
    amount: 17698.82,
    status: 'paid',
    dueDate: '2026-11-05T00:00:00.000Z',
    paidAt: '2026-11-05T14:30:00.000Z',
    method: 'UPI AutoPay',
    reference: 'upi_992147102941',
    createdAt: '2026-11-05T00:00:00.000Z',
    updatedAt: '2026-11-05T14:30:00.000Z',
    company: {
      id: 'cmp-purebite-03',
      name: 'PureBite Dental Clinics',
      slug: 'purebite',
      adminEmail: 'dr.rishu@purebite.in',
      adminName: 'Dr. Rishu Singh',
    },
  },
  {
    id: 'inv-003',
    companyId: 'cmp-apex-09',
    subscriptionId: 'sub-06',
    invoiceNo: 'KEY-INV-2026-0043',
    subtotal: 4999,
    tax: 899.82,
    cgst: 449.91,
    sgst: 449.91,
    amount: 5898.82,
    status: 'pending',
    dueDate: '2026-11-28T00:00:00.000Z',
    createdAt: '2026-11-21T00:00:00.000Z',
    updatedAt: '2026-11-21T00:00:00.000Z',
    company: {
      id: 'cmp-apex-09',
      name: 'Apex Courier Express',
      slug: 'apex',
      adminEmail: 'kunal@apexexpress.com',
      adminName: 'Kunal Roy',
    },
  },
];

export const MOCK_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'tkt-01',
    ticketNo: 'TKT-2026-108',
    companyId: 'cmp-difmo-01',
    subject: 'Geo-fencing punch perimeter customization request',
    category: 'Attendance',
    priority: 'high',
    status: 'open',
    slaDue: new Date(Date.now() + 3600000 * 3).toISOString(),
    unread: true,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    company: {
      id: 'cmp-difmo-01',
      name: 'DIFMO PRIVATE LIMITED',
      slug: 'difmo',
      adminEmail: 'info@difmo.com',
      adminName: 'Rajesh Kumar',
    },
    messages: [
      {
        id: 'msg-01',
        senderId: 'usr-difmo',
        senderName: 'Rajesh Kumar',
        isStaff: false,
        isInternalNote: false,
        text: 'Hi Support, we need to expand our office punch geofence to 150m for our Gomtinagar campus. Could you assist with the coordinate update?',
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      },
    ],
  },
  {
    id: 'tkt-02',
    ticketNo: 'TKT-2026-107',
    companyId: 'cmp-purebite-03',
    subject: 'Request for Custom Salary Slip Formula for Dental Surgeons',
    category: 'Payroll',
    priority: 'medium',
    status: 'in_progress',
    assigneeName: 'Pooja Sharma',
    slaDue: new Date(Date.now() + 3600000 * 8).toISOString(),
    unread: false,
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    company: {
      id: 'cmp-purebite-03',
      name: 'PureBite Dental Clinics',
      slug: 'purebite',
      adminEmail: 'dr.rishu@purebite.in',
      adminName: 'Dr. Rishu Singh',
    },
    messages: [
      {
        id: 'msg-02',
        senderId: 'usr-purebite',
        senderName: 'Dr. Rishu Singh',
        isStaff: false,
        isInternalNote: false,
        text: 'We would like to add an incentive percentage calculation directly in the payslip template.',
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
      },
    ],
  },
];

export const MOCK_STAFF_MEMBERS: PlatformStaffMember[] = [
  {
    id: 'pu-owner-01',
    email: 'owner@keystonehrm.com',
    name: 'Platform Owner',
    role: 'platform_owner',
    roleDisplay: 'Platform Owner (Full Access)',
    isActive: true,
    twoFactorEnabled: false,
    lastLoginAt: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    failedAttempts: 0,
  },
  {
    id: 'pu-support-02',
    email: 'support@keystonehrm.com',
    name: 'Pooja Sharma (Support Lead)',
    role: 'support',
    roleDisplay: 'Support Specialist',
    isActive: true,
    twoFactorEnabled: false,
    lastLoginAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    createdAt: '2026-02-15T00:00:00.000Z',
    failedAttempts: 0,
  },
  {
    id: 'pu-billing-03',
    email: 'billing@keystonehrm.com',
    name: 'Rohan Mehra (Finance & Billing)',
    role: 'billing',
    roleDisplay: 'Billing Administrator',
    isActive: true,
    twoFactorEnabled: false,
    lastLoginAt: new Date(Date.now() - 3600000 * 18).toISOString(),
    createdAt: '2026-03-01T00:00:00.000Z',
    failedAttempts: 0,
  },
];

export const MOCK_SETTINGS: PlatformSettings = {
  id: 'set-global-01',
  platformName: 'Keystone HRM Fleet Controller',
  logoUrl: null,
  supportEmail: 'support@keystonehrm.com',
  supportPhone: '+91 800 123 4567',
  websiteUrl: 'https://hrm-smoky.vercel.app',
  defaultTrialDays: 14,
  graceDays: 7,
  gstRate: 18,
  invoicePrefix: 'KEY-INV',
  companyGst: '09AAACD1234F1Z5',
  companyAddress: '4/37 Vibhav Khand, Gomtinagar, Lucknow, UP 226016',
  emailProvider: 'smtp',
  smtpHost: 'smtp.gmail.com',
  smtpPort: 587,
  smtpUser: 'difmotech@gmail.com',
  emailFrom: 'Keystone Platform <support@keystonehrm.com>',
  whatsAppProvider: 'meta',
  require2FAForAllStaff: false,
  sessionTimeoutMinutes: 720,
  allowedLoginAttempts: 5,
  restoreWindowDays: 30,
  updatedAt: new Date().toISOString(),
};

export const MOCK_REMINDER_RULES: ReminderRule[] = [
  {
    id: 'rule-01',
    name: '15 Days Before Expiry',
    channel: 'email',
    channels: ['email', 'whatsapp'],
    daysBefore: 15,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-02',
    name: '7 Days Before Expiry',
    channel: 'email',
    channels: ['email', 'whatsapp'],
    daysBefore: 7,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-03',
    name: '3 Days Before Expiry',
    channel: 'email',
    channels: ['email', 'whatsapp'],
    daysBefore: 3,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-04',
    name: '1 Day Before Expiry',
    channel: 'email',
    channels: ['email', 'whatsapp'],
    daysBefore: 1,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-05',
    name: 'On Expiry Day',
    channel: 'email',
    channels: ['email', 'whatsapp'],
    daysBefore: 0,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rule-06',
    name: '3 Days After Expiry (Grace Period)',
    channel: 'email',
    channels: ['email', 'whatsapp'],
    daysBefore: -3,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

export const MOCK_MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: 'tmpl-01',
    name: 'expiring_soon',
    channel: 'email',
    subject: 'Action Required: Your Keystone HRM {{plan}} plan expires in {{days_left}} days',
    body: 'Hi {{admin_name}},\n\nYour subscription for {{company_name}} is expiring on {{expiry_date}} ({{days_left}} days remaining). Renew now: {{renew_link}}',
    variables: ['company_name', 'admin_name', 'plan', 'expiry_date', 'days_left', 'renew_link'],
    whatsappTemplateName: null,
    approvalStatus: 'APPROVED',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'tmpl-02',
    name: 'expiring_soon',
    channel: 'whatsapp',
    subject: null,
    body: 'Hello {{admin_name}}, your {{plan}} subscription for {{company_name}} expires in {{days_left}} days on {{expiry_date}}. Renew now: {{renew_link}}',
    variables: ['company_name', 'admin_name', 'plan', 'expiry_date', 'days_left', 'renew_link'],
    whatsappTemplateName: 'keystone_expiring_soon',
    language: 'en',
    approvalStatus: 'APPROVED',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'tmpl-03',
    name: 'expiry_day',
    channel: 'email',
    subject: 'Urgent: Your Keystone HRM {{plan}} subscription expires today',
    body: 'Hi {{admin_name}},\n\nYour subscription for {{company_name}} expires today. Your 7-day grace period has commenced. Renew now: {{renew_link}}',
    variables: ['company_name', 'admin_name', 'plan', 'expiry_date', 'renew_link'],
    whatsappTemplateName: null,
    approvalStatus: 'APPROVED',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'tmpl-04',
    name: 'expiry_day',
    channel: 'whatsapp',
    subject: null,
    body: 'Notice: Hello {{admin_name}}, your {{plan}} plan for {{company_name}} expires today. Please renew now: {{renew_link}}',
    variables: ['company_name', 'admin_name', 'plan', 'expiry_date', 'renew_link'],
    whatsappTemplateName: 'keystone_expiry_day',
    language: 'en',
    approvalStatus: 'APPROVED',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'tmpl-05',
    name: 'expired',
    channel: 'email',
    subject: 'Service Notice: Your Keystone HRM workspace subscription has expired',
    body: 'Hi {{admin_name}},\n\nYour {{plan}} subscription has expired. Workspace access is now restricted to read-only. Renew now: {{renew_link}}',
    variables: ['company_name', 'admin_name', 'plan', 'expiry_date', 'renew_link'],
    whatsappTemplateName: null,
    approvalStatus: 'APPROVED',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'tmpl-06',
    name: 'expired',
    channel: 'whatsapp',
    subject: null,
    body: 'Alert: Hello {{admin_name}}, workspace for {{company_name}} is now expired. Renew immediately: {{renew_link}}',
    variables: ['company_name', 'admin_name', 'plan', 'expiry_date', 'renew_link'],
    whatsappTemplateName: 'keystone_expired',
    language: 'en',
    approvalStatus: 'APPROVED',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'tmpl-07',
    name: 'payment_received',
    channel: 'email',
    subject: 'Receipt: Payment confirmed for {{company_name}} - Keystone HRM',
    body: 'Hi {{admin_name}},\n\nWe have received your payment of {{amount}} for the {{plan}} plan. Invoice copy is attached.',
    variables: ['company_name', 'admin_name', 'plan', 'amount'],
    whatsappTemplateName: null,
    approvalStatus: 'APPROVED',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'tmpl-08',
    name: 'payment_received',
    channel: 'whatsapp',
    subject: null,
    body: 'Payment confirmed: Hello {{admin_name}}, your payment of {{amount}} for {{company_name}} was processed successfully.',
    variables: ['company_name', 'admin_name', 'plan', 'amount'],
    whatsappTemplateName: 'keystone_payment_received',
    language: 'en',
    approvalStatus: 'APPROVED',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

export const MOCK_MESSAGE_LOGS: MessageLogsResponse = {
  items: [
    {
      id: 'log-01',
      companyId: 'cmp-difmo-01',
      companyName: 'DIFMO PRIVATE LIMITED',
      companySlug: 'difmo',
      channel: 'email',
      template: 'payment_received',
      recipient: 'info@difmo.com',
      maskedRecipient: 'in***@difmo.com',
      status: 'delivered',
      retryCount: 0,
      uniqueKey: 'difmo-inv-nov20',
      createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    },
    {
      id: 'log-02',
      companyId: 'cmp-purebite-03',
      companyName: 'PureBite Dental Clinics',
      companySlug: 'purebite',
      channel: 'whatsapp',
      template: 'expiring_soon',
      recipient: '+919123456780',
      maskedRecipient: '+91 912***780',
      status: 'delivered',
      retryCount: 0,
      uniqueKey: 'purebite-exp-7d',
      createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
    },
    {
      id: 'log-03',
      companyId: 'cmp-apex-09',
      companyName: 'Apex Courier Express',
      companySlug: 'apex',
      channel: 'email',
      template: 'expiring_soon',
      recipient: 'kunal@apexexpress.com',
      maskedRecipient: 'ku***@apexexpress.com',
      status: 'sent',
      retryCount: 0,
      uniqueKey: 'apex-exp-3d',
      createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    },
  ],
  total: 3,
  page: 1,
  limit: 15,
  totalPages: 1,
  stats: {
    sentToday: 14,
    delivered: 12,
    failed: 1,
    pending: 1,
  },
};

export const MOCK_ANNOUNCEMENTS: AnnouncementListResponse = {
  announcements: [
    {
      id: 'ann-01',
      title: 'Scheduled System Maintenance: Cloud Infrastructure Migration',
      body: 'Keystone HRM database and API clusters will undergo planned maintenance on Sunday, Dec 6 from 02:00 AM to 04:00 AM IST. Workspace services will be briefly read-only.',
      audience: 'all',
      targetPlans: ['silver', 'gold', 'platinum'],
      targetCompanyIds: [],
      delivery: 'both',
      severity: 'maintenance',
      status: 'live',
      isActive: true,
      publishedAt: '2026-11-20T00:00:00.000Z',
      createdAt: '2026-11-20T00:00:00.000Z',
      updatedAt: '2026-11-20T00:00:00.000Z',
    },
    {
      id: 'ann-02',
      title: 'New Feature: Automated WhatsApp Salary Slip Dispatches',
      body: 'All Gold and Platinum workspaces can now enable 1-click WhatsApp payslip dispatches directly to employee mobile numbers from the Payroll review suite.',
      audience: 'all',
      targetPlans: ['gold', 'platinum'],
      targetCompanyIds: [],
      delivery: 'banner',
      severity: 'new_feature',
      status: 'live',
      isActive: true,
      publishedAt: '2026-11-24T00:00:00.000Z',
      createdAt: '2026-11-24T00:00:00.000Z',
      updatedAt: '2026-11-24T00:00:00.000Z',
    },
  ],
  stats: {
    total: 2,
    live: 2,
    scheduled: 0,
    draft: 0,
    ended: 0,
  },
};

export const MOCK_AUDIT_LOGS: AuditLogsResponse = {
  logs: [
    {
      id: 'log-aud-01',
      actor: { id: 'pu-owner-01', name: 'Platform Owner', email: 'owner@keystonehrm.com', role: 'platform_owner' },
      action: 'company.create',
      companyId: 'cmp-difmo-01',
      companyName: 'DIFMO PRIVATE LIMITED',
      ip: '103.21.144.12',
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
    {
      id: 'log-aud-02',
      actor: { id: 'pu-billing-03', name: 'Rohan Mehra', email: 'billing@keystonehrm.com', role: 'billing' },
      action: 'subscription.update',
      companyId: 'cmp-alderway-02',
      companyName: 'Alderway Design Studio',
      ip: '103.21.144.15',
      createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
    },
    {
      id: 'log-aud-03',
      actor: { id: 'pu-support-02', name: 'Pooja Sharma', email: 'support@keystonehrm.com', role: 'support' },
      action: 'ticket.reply',
      companyId: 'cmp-purebite-03',
      companyName: 'PureBite Dental Clinics',
      ip: '103.21.144.18',
      createdAt: new Date(Date.now() - 3600000 * 14).toISOString(),
    },
  ],
  total: 3,
  page: 1,
  limit: 20,
  totalPages: 1,
  availableActions: ['company.create', 'company.update', 'subscription.update', 'invoice.create', 'ticket.reply'],
};

export const MOCK_ENQUIRIES: {
  items: PlatformEnquiry[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
} = {
  items: [
    {
      id: 'enq-01',
      name: 'Dr. Siddharth Verma',
      email: 'siddharth@medcorp.in',
      phone: '+91 98112 23344',
      company: 'MedCorp Hospitals Group',
      employeeCount: '250-500',
      planInterest: 'platinum',
      message: 'Looking to migrate from legacy biometric punch devices to Keystone mobile attendance across 4 hospital locations.',
      source: 'Website Demo Request',
      status: 'new',
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
    {
      id: 'enq-02',
      name: 'Ananya Deshmukh',
      email: 'ananya@fintechscale.io',
      phone: '+91 97223 34455',
      company: 'FintechScale Solutions',
      employeeCount: '50-100',
      planInterest: 'gold',
      message: 'Need automated salary calculations and PF/ESI compliance reports for our Mumbai office.',
      source: 'Google Search',
      status: 'contacted',
      createdAt: new Date(Date.now() - 3600000 * 20).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    },
  ],
  pagination: {
    page: 1,
    limit: 15,
    total: 2,
    totalPages: 1,
  },
};

export const MOCK_ENQUIRY_STATS: EnquiryStatsResponse = {
  total: 2,
  new: 1,
  contacted: 1,
  demoScheduled: 0,
  converted: 0,
  lost: 0,
};

export const MOCK_ANALYTICS: AnalyticsResponse = {
  periodLabel: 'Last 30 Days (November 2026)',
  summary: {
    mrr: 3120000,
    arr: 37440000,
    activeCompanies: 48,
    newCompanies: 6,
    churnedCompanies: 0,
    churnRate: 0,
    totalLeads: 24,
    convertedLeads: 6,
    leadConversionRate: 25,
  },
  planMix: [
    { planKey: 'silver', count: 14, mrr: 69986, share: 29.2 },
    { planKey: 'gold', count: 22, mrr: 329978, share: 45.8 },
    { planKey: 'platinum', count: 12, mrr: 479988, share: 25.0 },
  ],
  renewalsVsCancellations: {
    renewals: 18,
    cancellations: 0,
  },
  moduleUsage: {
    punches: 18450,
    leaves: 124,
    payslips: 1284,
  },
  supportSla: {
    totalTickets: 18,
    resolvedTickets: 14,
    avgResolutionHours: 2.4,
    resolvedRate: 88.9,
  },
  topCompanies: [
    { id: 'cmp-difmo-01', name: 'DIFMO PRIVATE LIMITED', plan: 'platinum', status: 'active', employees: 142 },
    { id: 'cmp-zenith-08', name: 'Zenith Software Corp', plan: 'platinum', status: 'active', employees: 165 },
    { id: 'cmp-smarthotel-04', name: 'Smart Hotel Group', plan: 'platinum', status: 'active', employees: 88 },
  ],
  trend: [
    { label: "Jun '26", mrr: 1850000, companies: 33 },
    { label: "Jul '26", mrr: 2150000, companies: 37 },
    { label: "Aug '26", mrr: 2450000, companies: 40 },
    { label: "Sep '26", mrr: 2750000, companies: 43 },
    { label: "Oct '26", mrr: 2950000, companies: 46 },
    { label: "Nov '26", mrr: 3120000, companies: 48 },
  ],
};

/**
 * Dispatches simulated mock responses for any SuperAdmin API endpoint.
 */
export async function handleSuperAdminMock(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const url = config.url || '';
  const method = (config.method || 'get').toLowerCase();

  // Artificial pleasant network latency (150ms)
  await new Promise((r) => setTimeout(r, 150));

  // 1. Auth: Login
  if (url.includes('/api/superadmin/auth/login') && method === 'post') {
    const body = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : (config.data || {});
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    const matchedUser = SEEDED_SUPERADMIN_USERS.find(
      (u) => u.email.toLowerCase() === email && u.password === password,
    );

    if (matchedUser) {
      return {
        data: {
          user: {
            id: matchedUser.id,
            email: matchedUser.email,
            name: matchedUser.name,
            role: matchedUser.role,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          token: `mock-jwt-${matchedUser.role}-${Date.now()}`,
          requires2FA: false,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    }

    // Return 401 on invalid credentials
    const err: any = new Error('Invalid email or password combination. Please check your credentials.');
    err.response = {
      status: 401,
      statusText: 'Unauthorized',
      data: { message: 'Invalid email or password combination. Please check your credentials.' },
      headers: {},
      config,
    };
    throw err;
  }

  // 2. Auth: Check Session (Me)
  if (url.includes('/api/superadmin/auth/me')) {
    const rawSession = localStorage.getItem('keystone_superadmin_session');
    let sessionUser: SuperAdminUser = SEEDED_SUPERADMIN_USERS[0];
    if (rawSession) {
      try {
        const parsed = JSON.parse(rawSession);
        if (parsed?.state?.user) sessionUser = parsed.state.user;
      } catch {}
    }
    return {
      data: sessionUser,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  // 3. Auth: Verify 2FA
  if (url.includes('/api/superadmin/auth/verify-2fa')) {
    return {
      data: {
        user: SEEDED_SUPERADMIN_USERS[0],
        token: `mock-jwt-2fa-${Date.now()}`,
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  // 4. Auth: Forgot Password / Reset
  if (url.includes('/api/superadmin/auth/forgot-password') || url.includes('/api/superadmin/auth/reset-password')) {
    return {
      data: { message: 'A secure password reset link has been dispatched to your email address.' },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  // 5. Dashboard Stats & Badges
  if (url.includes('/api/superadmin/dashboard/stats')) {
    const stats: DashboardStatsResponse = {
      kpi: {
        totalCompanies: MOCK_COMPANIES.length,
        activeCompanies: MOCK_COMPANIES.filter((c) => c.status === 'active').length,
        trialCompanies: MOCK_COMPANIES.filter((c) => c.status === 'trial').length,
        suspendedCompanies: MOCK_COMPANIES.filter((c) => c.status === 'suspended').length,
        totalEmployees: MOCK_COMPANIES.reduce((sum, c) => sum + c.employeeCount, 0),
        mrr: 3120000,
        expiringIn7Days: 3,
        expiringIn15Days: 7,
        openTickets: 4,
        newEnquiries: 6,
      },
      charts: {
        companiesPerMonth: [
          { month: "Jan '26", count: 8 },
          { month: "Feb '26", count: 14 },
          { month: "Mar '26", count: 19 },
          { month: "Apr '26", count: 24 },
          { month: "May '26", count: 29 },
          { month: "Jun '26", count: 33 },
          { month: "Jul '26", count: 37 },
          { month: "Aug '26", count: 40 },
          { month: "Sep '26", count: 43 },
          { month: "Oct '26", count: 46 },
          { month: "Nov '26", count: 48 },
        ],
        planDistribution: [
          { name: 'Silver Starter', count: 14, color: '#52B183' },
          { name: 'Gold Growth', count: 22, color: '#3A8A55' },
          { name: 'Platinum Enterprise', count: 12, color: '#C9A24B' },
        ],
        revenue12Months: [
          { month: "Jan '26", revenue: 950000 },
          { month: "Mar '26", revenue: 1420000 },
          { month: "May '26", revenue: 1980000 },
          { month: "Jul '26", revenue: 2450000 },
          { month: "Sep '26", revenue: 2850000 },
          { month: "Nov '26", revenue: 3120000 },
        ],
      },
      expiringSoonList: [
        {
          id: 'sub-06',
          companyId: 'cmp-apex-09',
          companyName: 'Apex Courier Express',
          slug: 'apex',
          planKey: 'silver',
          status: 'expiring',
          endDate: '2026-11-28T00:00:00.000Z',
          daysLeft: 2,
        },
        {
          id: 'sub-05',
          companyId: 'cmp-vertex-07',
          companyName: 'Vertex Media Labs',
          slug: 'vertex',
          planKey: 'silver',
          status: 'trialing',
          endDate: '2026-11-30T00:00:00.000Z',
          daysLeft: 4,
        },
        {
          id: 'sub-04',
          companyId: 'cmp-karyalog-05',
          companyName: 'Karyalog Logistics & Supply',
          slug: 'karyalog',
          planKey: 'gold',
          status: 'expiring',
          endDate: '2026-12-01T00:00:00.000Z',
          daysLeft: 5,
        },
      ],
      recentActivity: [
        {
          id: 'act-1',
          action: 'company.registered',
          actor: { id: 'usr-1', name: 'Rajesh Kumar', email: 'info@difmo.com', role: 'Tenant Admin' },
          companyId: 'cmp-difmo-01',
          createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        },
        {
          id: 'act-2',
          action: 'subscription.renewed',
          actor: { id: 'pu-billing-03', name: 'Rohan Mehra', email: 'billing@keystonehrm.com', role: 'Staff Billing' },
          companyId: 'cmp-alderway-02',
          createdAt: new Date(Date.now() - 3600000 * 7).toISOString(),
        },
        {
          id: 'act-3',
          action: 'invoice.settled',
          actor: { id: 'sys', name: 'Automated Billing Gateway', email: 'gateway@keystonehrm.com', role: 'System' },
          companyId: 'cmp-purebite-03',
          createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
        },
      ],
    };

    return {
      data: stats,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  if (url.includes('/api/superadmin/dashboard/badges')) {
    return {
      data: {
        openTickets: 4,
        newEnquiries: 6,
        expiringSoon: 3,
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  // 6. Companies API
  if (url.includes('/api/superadmin/companies/stats')) {
    const stats: CompanyStatsResponse = {
      total: MOCK_COMPANIES.length,
      active: MOCK_COMPANIES.filter((c) => c.status === 'active').length,
      trial: MOCK_COMPANIES.filter((c) => c.status === 'trial').length,
      suspended: MOCK_COMPANIES.filter((c) => c.status === 'suspended').length,
      deleted: 0,
    };
    return { data: stats, status: 200, statusText: 'OK', headers: {}, config };
  }

  if (url.includes('/api/superadmin/companies/check-slug')) {
    return { data: { available: true, slug: 'company-slug' }, status: 200, statusText: 'OK', headers: {}, config };
  }

  if (url.includes('/api/superadmin/companies/check-domain')) {
    return { data: { available: true }, status: 200, statusText: 'OK', headers: {}, config };
  }

  if (url.includes('/api/superadmin/companies') && method === 'get') {
    const res: CompaniesListResponse = {
      companies: MOCK_COMPANIES,
      total: MOCK_COMPANIES.length,
      page: 1,
      limit: 20,
      totalPages: 1,
    };
    return { data: res, status: 200, statusText: 'OK', headers: {}, config };
  }

  if (url.includes('/api/superadmin/companies') && method === 'post') {
    const body = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : (config.data || {});
    const newCompany: CompanyItem = {
      id: `cmp-${Date.now().toString(36)}`,
      name: body.name || 'New Company Workspace',
      slug: body.slug || 'new-company',
      logo: body.logo || null,
      industry: body.industry || 'Technology',
      size: body.size || '10-25',
      status: body.isTrial ? 'trial' : 'active',
      plan: body.planKey || 'silver',
      adminName: body.adminName || 'Admin Lead',
      adminEmail: body.adminEmail || 'admin@newcompany.com',
      adminPhone: body.adminPhone || null,
      employeeCount: 1,
      employeeLimit: 25,
      subscriptionEndDate: new Date(Date.now() + 86400000 * 30).toISOString(),
      daysLeft: 30,
      subscriptionState: body.isTrial ? 'trialing' : 'active',
      lastActiveAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    MOCK_COMPANIES.unshift(newCompany);
    return { data: newCompany, status: 201, statusText: 'Created', headers: {}, config };
  }

  // 7. Subscriptions API
  if (url.includes('/api/superadmin/subscriptions/stats')) {
    const stats: SubscriptionStats = {
      mrr: 3120000,
      arr: 37440000,
      renewalsThisMonth: 12,
      expiringIn7Days: 3,
      expiredThisMonth: 1,
    };
    return { data: stats, status: 200, statusText: 'OK', headers: {}, config };
  }

  if (url.includes('/api/superadmin/subscriptions')) {
    return {
      data: {
        items: MOCK_SUBSCRIPTIONS,
        total: MOCK_SUBSCRIPTIONS.length,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  // 8. Plans API
  if (url.includes('/api/superadmin/plans')) {
    return {
      data: MOCK_PLANS,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  // 9. Invoices API
  if (url.includes('/api/superadmin/invoices/stats')) {
    const stats: InvoiceStatsResponse = {
      collectedThisMonth: 3120000,
      pendingAmount: 5898.82,
      pendingCount: 1,
      failedCount: 0,
      refundedAmount: 0,
      refundedCount: 0,
    };
    return { data: stats, status: 200, statusText: 'OK', headers: {}, config };
  }

  if (url.includes('/api/superadmin/invoices')) {
    return {
      data: {
        invoices: MOCK_INVOICES,
        total: MOCK_INVOICES.length,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  // 10. Support Tickets API
  if (url.includes('/api/superadmin/support/stats')) {
    const stats: TicketStatsResponse = {
      total: MOCK_SUPPORT_TICKETS.length,
      open: MOCK_SUPPORT_TICKETS.filter((t) => t.status === 'open').length,
      inProgress: MOCK_SUPPORT_TICKETS.filter((t) => t.status === 'in_progress').length,
      waiting: 0,
      resolved: 0,
      closed: 0,
      urgent: 1,
      activeOpenTotal: MOCK_SUPPORT_TICKETS.length,
    };
    return { data: stats, status: 200, statusText: 'OK', headers: {}, config };
  }

  if (url.includes('/api/superadmin/support')) {
    return {
      data: {
        tickets: MOCK_SUPPORT_TICKETS,
        total: MOCK_SUPPORT_TICKETS.length,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  // 11. Platform Staff Team API
  if (url.includes('/api/superadmin/team')) {
    return {
      data: MOCK_STAFF_MEMBERS,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  // 12. Settings API
  if (url.includes('/api/superadmin/settings')) {
    return {
      data: MOCK_SETTINGS,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  }

  // 13. Communication: Rules
  if (url.includes('/api/superadmin/communication/rules')) {
    return { data: MOCK_REMINDER_RULES, status: 200, statusText: 'OK', headers: {}, config };
  }

  // 14. Communication: Templates
  if (url.includes('/api/superadmin/communication/templates')) {
    return { data: MOCK_MESSAGE_TEMPLATES, status: 200, statusText: 'OK', headers: {}, config };
  }

  // 15. Communication: Logs
  if (url.includes('/api/superadmin/communication/logs')) {
    return { data: MOCK_MESSAGE_LOGS, status: 200, statusText: 'OK', headers: {}, config };
  }

  // 16. Announcements
  if (url.includes('/api/superadmin/announcements')) {
    return { data: MOCK_ANNOUNCEMENTS, status: 200, statusText: 'OK', headers: {}, config };
  }

  // 17. Audit Logs
  if (url.includes('/api/superadmin/audit-logs')) {
    return { data: MOCK_AUDIT_LOGS, status: 200, statusText: 'OK', headers: {}, config };
  }

  // 18. Enquiries
  if (url.includes('/api/superadmin/enquiries/stats')) {
    return { data: MOCK_ENQUIRY_STATS, status: 200, statusText: 'OK', headers: {}, config };
  }
  if (url.includes('/api/superadmin/enquiries')) {
    return { data: MOCK_ENQUIRIES, status: 200, statusText: 'OK', headers: {}, config };
  }

  // 19. Analytics
  if (url.includes('/api/superadmin/analytics')) {
    return { data: MOCK_ANALYTICS, status: 200, statusText: 'OK', headers: {}, config };
  }

  // Default Fallback for all other /api/superadmin routes
  return {
    data: { success: true, message: 'Simulated platform operation completed successfully.' },
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  };
}
