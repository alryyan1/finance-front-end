import type { AxiosResponse } from 'axios'
import api from '@/lib/axios'
import { BACKEND_URL } from '@/lib/constants'

export type LogoPosition = 'left' | 'right' | 'full'

export interface CompanySettings {
  company_name: string
  company_address: string
  company_phone: string
  company_email: string
  company_tax_number: string
  logo_position: LogoPosition
  company_logo: string | null   // full public URL, null when no logo
}

/** Convert a raw storage-relative path ("logos/file.jpg") to a full URL. */
function logoUrl(rawPath: string | null | undefined): string | null {
  if (!rawPath) return null
  // BACKEND_URL = "http://host/finance-api/public"
  // Storage symlink lives at "<public>/storage/", so full URL is BACKEND_URL + "/storage/" + path
  return `${BACKEND_URL}/storage/${rawPath}`
}

const d = <T>(r: AxiosResponse<T>) => r.data

export const settingsApi = {
  get: (): Promise<CompanySettings> =>
    api.get<CompanySettings>('/api/settings').then(r => ({
      ...r.data,
      company_logo: logoUrl(r.data.company_logo),
    })),

  update: (data: Omit<CompanySettings, 'company_logo'>): Promise<CompanySettings> =>
    api.put<CompanySettings>('/api/settings', data).then(r => ({
      ...r.data,
      company_logo: logoUrl(r.data.company_logo),
    })),

  uploadLogo: (file: File): Promise<{ company_logo: string | null }> => {
    const form = new FormData()
    form.append('logo', file)
    return api.post<{ company_logo: string }>('/api/settings/logo', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => ({ company_logo: logoUrl(r.data.company_logo) }))
  },

  deleteLogo: (): Promise<{ company_logo: null }> =>
    api.delete('/api/settings/logo').then(() => ({ company_logo: null })),
}

// ── Journal account settings ──────────────────────────────────────────────────

export interface GlobalJournalSettings {
  journal_clinic_revenue_account_id:      number | null
  journal_doctor_receivables_account_id:  number | null
  journal_doctor_fees_expense_account_id: number | null
}

export interface UserJournalAccounts {
  cash_box_account_id: number | null
  bank_account_id:     number | null
}

function toIntOrNull(v: unknown): number | null {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
}

export const journalSettingsApi = {
  getGlobal: (): Promise<GlobalJournalSettings> =>
    api.get<Record<string, unknown>>('/api/settings').then(r => ({
      journal_clinic_revenue_account_id:      toIntOrNull(r.data.journal_clinic_revenue_account_id),
      journal_doctor_receivables_account_id:  toIntOrNull(r.data.journal_doctor_receivables_account_id),
      journal_doctor_fees_expense_account_id: toIntOrNull(r.data.journal_doctor_fees_expense_account_id),
    })),

  updateGlobal: (data: GlobalJournalSettings): Promise<GlobalJournalSettings> =>
    api.put<Record<string, unknown>>('/api/settings', data).then(r => ({
      journal_clinic_revenue_account_id:      toIntOrNull(r.data.journal_clinic_revenue_account_id),
      journal_doctor_receivables_account_id:  toIntOrNull(r.data.journal_doctor_receivables_account_id),
      journal_doctor_fees_expense_account_id: toIntOrNull(r.data.journal_doctor_fees_expense_account_id),
    })),

  getUser: (): Promise<UserJournalAccounts> =>
    api.get<UserJournalAccounts>('/api/user/journal-accounts').then(d),

  updateUser: (data: UserJournalAccounts): Promise<UserJournalAccounts> =>
    api.put<UserJournalAccounts>('/api/user/journal-accounts', data).then(d),
}

// ── Petty cash approval settings ────────────────────────────────────────────

export interface PettyCashApprovalSettings {
  petty_cash_manager_user_id: number | null
  petty_cash_manager_whatsapp_phone: string
  petty_cash_auditor_user_id: number | null
  petty_cash_finance_manager_user_id: number | null
  petty_cash_require_manager_first: boolean
  petty_cash_notify_on_create: boolean
  firebase_collection_name: string
}

function toPettyCashApprovalSettings(data: Record<string, unknown>): PettyCashApprovalSettings {
  return {
    petty_cash_manager_user_id: toIntOrNull(data.petty_cash_manager_user_id),
    petty_cash_manager_whatsapp_phone: String(data.petty_cash_manager_whatsapp_phone ?? ''),
    petty_cash_auditor_user_id: toIntOrNull(data.petty_cash_auditor_user_id),
    petty_cash_finance_manager_user_id: toIntOrNull(data.petty_cash_finance_manager_user_id),
    petty_cash_require_manager_first: Boolean(data.petty_cash_require_manager_first ?? false),
    petty_cash_notify_on_create: Boolean(data.petty_cash_notify_on_create ?? true),
    firebase_collection_name: String(data.firebase_collection_name ?? ''),
  }
}

export const pettyCashSettingsApi = {
  get: (): Promise<PettyCashApprovalSettings> =>
    api.get<Record<string, unknown>>('/api/settings').then(r => toPettyCashApprovalSettings(r.data)),

  update: (data: PettyCashApprovalSettings): Promise<PettyCashApprovalSettings> =>
    api.put<Record<string, unknown>>('/api/settings', data).then(r => toPettyCashApprovalSettings(r.data)),
}

// ── Petty cash account settings (which accounts expenses are paid from) ────

export interface PettyCashAccountSettings {
  petty_cash_cash_account_id: number | null
  petty_cash_bank_account_id: number | null
}

function toPettyCashAccountSettings(data: Record<string, unknown>): PettyCashAccountSettings {
  return {
    petty_cash_cash_account_id: toIntOrNull(data.petty_cash_cash_account_id),
    petty_cash_bank_account_id: toIntOrNull(data.petty_cash_bank_account_id),
  }
}

export const pettyCashAccountSettingsApi = {
  get: (): Promise<PettyCashAccountSettings> =>
    api.get<Record<string, unknown>>('/api/settings').then(r => toPettyCashAccountSettings(r.data)),

  update: (data: PettyCashAccountSettings): Promise<PettyCashAccountSettings> =>
    api.put<Record<string, unknown>>('/api/settings', data).then(r => toPettyCashAccountSettings(r.data)),
}

// ── Sales bridge account settings (which accounts a sales-api journal entry posts to) ──

export interface SalesBridgeAccountSettings {
  sales_receivable_account_id: number | null
  sales_revenue_account_id: number | null
  sales_cogs_account_id: number | null
  sales_inventory_account_id: number | null
  sales_cash_account_id: number | null
  sales_bank_account_id: number | null
  sales_discount_account_id: number | null
}

function toSalesBridgeAccountSettings(data: Record<string, unknown>): SalesBridgeAccountSettings {
  return {
    sales_receivable_account_id: toIntOrNull(data.sales_receivable_account_id),
    sales_revenue_account_id: toIntOrNull(data.sales_revenue_account_id),
    sales_cogs_account_id: toIntOrNull(data.sales_cogs_account_id),
    sales_inventory_account_id: toIntOrNull(data.sales_inventory_account_id),
    sales_cash_account_id: toIntOrNull(data.sales_cash_account_id),
    sales_bank_account_id: toIntOrNull(data.sales_bank_account_id),
    sales_discount_account_id: toIntOrNull(data.sales_discount_account_id),
  }
}

export const salesBridgeSettingsApi = {
  get: (): Promise<SalesBridgeAccountSettings> =>
    api.get<Record<string, unknown>>('/api/settings').then(r => toSalesBridgeAccountSettings(r.data)),

  update: (data: SalesBridgeAccountSettings): Promise<SalesBridgeAccountSettings> =>
    api.put<Record<string, unknown>>('/api/settings', data).then(r => toSalesBridgeAccountSettings(r.data)),
}

// ── Party feature toggle ────────────────────────────────────────────────────

export interface PartySettings {
  party_enabled: boolean
}

function toPartySettings(data: Record<string, unknown>): PartySettings {
  return { party_enabled: Boolean(data.party_enabled ?? true) }
}

export const partySettingsApi = {
  get: (): Promise<PartySettings> =>
    api.get<Record<string, unknown>>('/api/settings').then(r => toPartySettings(r.data)),

  update: (data: PartySettings): Promise<PartySettings> =>
    api.put<Record<string, unknown>>('/api/settings', data).then(r => toPartySettings(r.data)),
}

// ── Change own password ─────────────────────────────────────────────────────

export interface ChangePasswordPayload {
  current_password: string
  password: string
  password_confirmation: string
}

export const userPasswordApi = {
  update: (data: ChangePasswordPayload): Promise<{ message: string }> =>
    api.put<{ message: string }>('/api/user/password', data).then(d),
}
