export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/
export const GSTIN_REGEX = /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
export const CIN_REGEX = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/
export const PIN_REGEX = /^[1-9][0-9]{5}$/
export const INDIA_MOBILE_REGEX = /^[6-9][0-9]{9}$/
export const EMAIL_REGEX = /^\S+@\S+\.\S+$/

export const INDUSTRIES = [
  'IT & Software',
  'Manufacturing',
  'Retail',
  'Healthcare',
  'Education',
  'Construction',
  'Hospitality',
  'Logistics',
  'Fashion & Apparel',
  'Finance',
  'Services',
  'Other',
] as const

export const COMPANY_TYPES = [
  'Private Limited',
  'LLP',
  'Partnership',
  'Proprietorship',
  'Public Limited',
  'NGO/Trust',
  'Other',
] as const

export const COMPANY_SIZES = [
  '1–10',
  '11–50',
  '51–200',
  '201–500',
  '501–1000',
  '1000+',
] as const

export const INDIAN_STATES_UTS = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const

export const EMPLOYMENT_TYPES = [
  'Full-time',
  'Part-time',
  'Contract',
  'Intern',
  'Apprentice',
  'Consultant',
] as const

export const DEPARTMENT_SUGGESTIONS = [
  'HR',
  'Finance',
  'Sales',
  'Operations',
  'Engineering',
  'Marketing',
  'Support',
] as const

export const DESIGNATION_SUGGESTIONS = [
  'Founder & CEO',
  'HR Manager',
  'Engineering Manager',
  'Software Engineer',
  'Accountant',
  'Operations Lead',
  'Sales Executive',
] as const

export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

export const ATTENDANCE_METHODS = [
  'Web check-in',
  'Mobile app',
  'Biometric',
  'Geo-fencing',
  'Manual',
] as const

export const DASHBOARD_MODULES = [
  'Core HR',
  'Attendance',
  'Leave',
  'Payroll',
  'Performance',
  'Recruitment ATS',
  'LMS Academy',
  'Asset Control',
  'Expense Claims',
  'Engagement & Kudos',
  'Chat & WhatsApp',
  'Document Center',
  'Form Builder',
  'Workflow Engine',
  'Reports & Analytics',
  'Statutory Compliance',
  'AI HR Copilot',
] as const

export const HR_TOOLS = ['Excel', 'Tally', 'Zoho', 'Keka', 'greytHR', 'None', 'Other'] as const

export const REFERRAL_SOURCES = [
  'Google Search',
  'LinkedIn',
  'Friend / Colleague',
  'YouTube',
  'CA / Consultant',
  'Other',
] as const

export type WorkLocationForm = {
  name: string
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  pinCode: string
  country: string
}

export type RegisterFormState = {
  // Step 1
  fullName: string
  email: string
  phone: string
  designation: string
  password: string
  confirmPassword: string
  otpCode: string
  otpVerified: boolean
  // Step 2
  legalName: string
  brandName: string
  logo: string
  industry: string
  companyType: string
  companySize: string
  yearEstablished: string
  website: string
  companyEmail: string
  companyPhone: string
  // Step 3
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  pinCode: string
  country: string
  workLocationSameAsRegistered: boolean
  workLocations: WorkLocationForm[]
  panNumber: string
  gstNumber: string
  cinNumber: string
  tanNumber: string
  pfNumber: string
  esiNumber: string
  ptNumber: string
  // Step 4
  currentEmployees: string
  expectedEmployees12m: string
  departmentCount: string
  employmentTypes: string[]
  departments: string[]
  designations: string[]
  workingDays: string[]
  standardDailyHours: string
  timeZone: string
  financialYearStart: string
  currency: string
  attendanceMethods: string[]
  leaveAnnualDays: string
  leaveSickDays: string
  leavePersonalDays: string
  payCycleType: 'FIXED' | 'RANGE'
  payCycleFixedDay: string
  pfApplicable: boolean
  esiApplicable: boolean
  ptApplicable: boolean
  tdsApplicable: boolean
  // Step 5
  enabledModules: string[]
  currentHrTool: string
  mainGoal: string
  planId: 'silver' | 'gold' | 'platinum'
  referralSource: string
  // Step 6
  acceptedTerms: boolean
  optInUpdates: boolean
}

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1)
  return digits
}

export function passwordStrength(pw: string): {
  score: 0 | 1 | 2 | 3 | 4
  label: string
} {
  if (!pw) return { score: 0, label: '' }
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  const labels = ['Weak', 'Fair', 'Good', 'Strong', 'Very strong']
  return { score: score as 0 | 1 | 2 | 3 | 4, label: labels[score] ?? 'Weak' }
}

export function validateStep(
  step: number,
  data: RegisterFormState,
): Record<string, string> {
  const errors: Record<string, string> = {}

  if (step === 1) {
    if (data.fullName.trim().length < 2) errors.fullName = 'Enter your full name.'
    if (!EMAIL_REGEX.test(data.email.trim())) errors.email = 'Enter a valid work email.'
    const mob = normalizeIndianMobile(data.phone)
    if (!INDIA_MOBILE_REGEX.test(mob)) {
      errors.phone = 'Enter a valid 10-digit Indian mobile number (starts with 6–9).'
    }
    if (data.designation.trim().length < 2) errors.designation = 'Enter your designation.'
    if (data.password.length < 8) errors.password = 'Password must be at least 8 characters.'
    if (data.confirmPassword !== data.password) {
      errors.confirmPassword = 'Passwords do not match.'
    }
  }

  if (step === 2) {
    if (data.legalName.trim().length < 2) errors.legalName = 'Company legal name is required.'
    if (!data.industry) errors.industry = 'Select an industry.'
    if (!data.companyType) errors.companyType = 'Select a company type.'
    if (!data.companySize) errors.companySize = 'Select company size.'
    if (!EMAIL_REGEX.test(data.companyEmail.trim())) {
      errors.companyEmail = 'Enter a valid company email.'
    }
    if (data.companyPhone.replace(/\D/g, '').length < 7) {
      errors.companyPhone = 'Enter a valid company phone number.'
    }
  }

  if (step === 3) {
    if (data.addressLine1.trim().length < 3) errors.addressLine1 = 'Address line 1 is required.'
    if (data.city.trim().length < 2) errors.city = 'City is required.'
    if (!data.state) errors.state = 'Select a state or UT.'
    if (!PIN_REGEX.test(data.pinCode.trim())) {
      errors.pinCode = 'Enter a valid 6-digit Indian PIN code.'
    }
    if (data.panNumber.trim() && !PAN_REGEX.test(data.panNumber.trim().toUpperCase())) {
      errors.panNumber = 'PAN must be 10 characters (e.g. ABCDE1234F).'
    }
    if (data.gstNumber.trim() && !GSTIN_REGEX.test(data.gstNumber.trim().toUpperCase())) {
      errors.gstNumber = 'Enter a valid 15-character GSTIN.'
    }
    if (data.cinNumber.trim() && !CIN_REGEX.test(data.cinNumber.trim().toUpperCase())) {
      errors.cinNumber = 'Enter a valid 21-character CIN/LLPIN.'
    }
    if (!data.workLocationSameAsRegistered) {
      data.workLocations.forEach((loc, i) => {
        if (!loc.addressLine1.trim() || !loc.city.trim() || !loc.state || !PIN_REGEX.test(loc.pinCode.trim())) {
          errors[`workLocation_${i}`] = 'Complete address, city, state, and 6-digit PIN for each branch.'
        }
      })
    }
  }

  if (step === 4) {
    const emp = Number(data.currentEmployees)
    if (data.currentEmployees.trim() === '' || Number.isNaN(emp) || emp < 0) {
      errors.currentEmployees = 'Enter current number of employees (0 or more).'
    }
    if (data.workingDays.length === 0) errors.workingDays = 'Select at least one working day.'
  }

  if (step === 5) {
    if (data.enabledModules.length === 0) errors.enabledModules = 'Select at least one module.'
  }

  if (step === 6) {
    if (!data.acceptedTerms) {
      errors.acceptedTerms = 'Please accept the Terms of Service and Privacy Policy.'
    }
  }

  return errors
}

