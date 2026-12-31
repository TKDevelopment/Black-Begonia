import { Injectable } from '@angular/core';
import { v4 as uuidv4 } from 'uuid';
import { Lead } from '../../models/lead';
import { SupabaseService } from '../clients/supabase.service';
import { CreateGeneralLeadInput } from '../../models/create-general-lead-input';
import { CreateWeddingLeadInput } from '../../models/create-wedding-lead-input';
import { normalizeLeadSource } from '../../leads/lead-source-catalog';
import {
  normalizeFloralServiceEventType,
  resolveFloralServiceDatabaseValue,
} from '../../floral-services/floral-service-catalog';
import { normalizeDateOnly } from '../../utils/date-only';

/** Only the id is known to the caller: public visitors may insert leads, not read them. */
export type CreatedLead = Pick<Lead, 'lead_id'>;

@Injectable({
  providedIn: 'root',
})
export class LeadRepositoryService {
  constructor(private supabaseService: SupabaseService) {}

  private readonly leadSelect = `
    lead_id,
    service_type,
    event_type,
    first_name,
    last_name,
    partner_first_name,
    partner_last_name,
    email,
    phone,
    preferred_contact_method,
    event_date,
    ceremony_venue_name,
    ceremony_venue_city,
    ceremony_venue_state,
    ceremony_venue_address,
    ceremony_venue_zipcode,
    ceremony_start_time,
    reception_venue_name,
    reception_venue_city,
    reception_venue_state,
    reception_venue_address,
    reception_venue_zipcode,
    reception_start_time,
    event_start_time,
    budget_range,
    guest_count,
    inquiry_message,
    source,
    status,
    assigned_user_id,
    decline_reason,
    converted_project_id,
    converted_primary_contact_id,
    converted_at,
    declined_at,
    last_contacted_at,
    created_at,
    updated_at,
    consultation_completed_at,
    consultation_scheduled_at,
    planner_name,
    planner_phone,
    planner_email
  `;

  async getLeads(): Promise<Lead[]> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('leads')
      .select(this.leadSelect)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[LeadRepositoryService] getLeads error:', error);
      return [];
    }

    return (data ?? []) as Lead[];
  }

  async getLeadById(leadId: string): Promise<Lead | null> {
    const { data, error } = await this.supabaseService.getClient()
      .from('leads')
      .select(this.leadSelect)
      .eq('lead_id', leadId)
      .single();

    if (error) {
      console.error('[LeadRepositoryService] getLeadById error:', error);
      return null;
    }

    return data as Lead;
  }

  async createGeneralLead(payload: CreateGeneralLeadInput): Promise<CreatedLead> {
    const normalizedPayload = {
      service_type: this.normalizeServiceType(payload.service_type, 'general'),
      event_type: 'general',
      first_name: payload.first_name.trim(),
      last_name: payload.last_name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone?.trim() || null,
      preferred_contact_method: payload.preferred_contact_method || null,
      event_date: normalizeDateOnly(payload.event_date),
      inquiry_message: payload.inquiry_message?.trim() || null,
      source: normalizeLeadSource(payload.source),
    };

    return this.insertLead(normalizedPayload, 'createGeneralLead');
  }

  async createWeddingLead(payload: CreateWeddingLeadInput): Promise<CreatedLead> {
    const normalizedPayload = {
      service_type: this.normalizeServiceType(payload.service_type, 'wedding'),
      event_type: 'wedding',
      first_name: payload.first_name.trim(),
      last_name: payload.last_name.trim(),
      partner_first_name: payload.partner_first_name?.trim() || null,
      partner_last_name: payload.partner_last_name?.trim() || null,
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone?.trim() || null,
      preferred_contact_method: payload.preferred_contact_method || null,
      event_date: normalizeDateOnly(payload.event_date),
      ceremony_venue_name: payload.ceremony_venue_name?.trim() || null,
      ceremony_venue_city: payload.ceremony_venue_city?.trim() || null,
      ceremony_venue_state: payload.ceremony_venue_state?.trim() || null,
      ceremony_venue_address: payload.ceremony_venue_address?.trim() || null,
      ceremony_venue_zipcode: payload.ceremony_venue_zipcode?.trim() || null,
      ceremony_start_time: payload.ceremony_start_time || null,
      reception_venue_name: payload.reception_venue_name?.trim() || null,
      reception_venue_city: payload.reception_venue_city?.trim() || null,
      reception_venue_state: payload.reception_venue_state?.trim() || null,
      reception_venue_address: payload.reception_venue_address?.trim() || null,
      reception_venue_zipcode: payload.reception_venue_zipcode?.trim() || null,
      reception_start_time: payload.reception_start_time || null,
      event_start_time: payload.event_start_time || null,
      budget_range: payload.budget_range?.trim() || null,
      guest_count:
        payload.guest_count === null ||
        payload.guest_count === undefined ||
        Number.isNaN(payload.guest_count)
          ? null
          : payload.guest_count,
      inquiry_message: payload.inquiry_message?.trim() || null,
      planner_name: payload.planner_name?.trim() || null,
      planner_phone: payload.planner_phone?.trim() || null,
      planner_email: payload.planner_email?.trim() || null,
      source: normalizeLeadSource(payload.source),
    };

    return this.insertLead(normalizedPayload, 'createWeddingLead');
  }

  /**
   * Generates the id here and inserts without .select(): returning the row would
   * require anonymous SELECT access to every lead.
   */
  private async insertLead(
    payload: Record<string, unknown>,
    operation: string
  ): Promise<CreatedLead> {
    const lead_id = uuidv4();
    const { error } = await this.supabaseService
      .getClient()
      .from('leads')
      .insert({ lead_id, ...payload });

    if (error) {
      console.error(`[LeadRepositoryService] ${operation} error:`, error);
      throw error;
    }

    return { lead_id };
  }

  async updateLead(
    leadId: string,
    updates: Partial<Lead>
  ): Promise<Lead> {
    const payload = {
      ...updates,
      ...(updates.service_type !== undefined
        ? {
            service_type: this.normalizeServiceType(
              updates.service_type,
              updates.event_type
            ),
          }
        : {}),
      ...(updates.source !== undefined
        ? { source: normalizeLeadSource(updates.source) }
        : {}),
      ...(updates.event_date !== undefined
        ? { event_date: normalizeDateOnly(updates.event_date) }
        : {}),
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await this.supabaseService
      .getClient()
      .from('leads')
      .update(payload)
      .eq('lead_id', leadId)
      .select(this.leadSelect)
      .single();

    if (error) {
      console.error('[LeadRepositoryService] updateLead error:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      throw error;
    }

    return data as Lead;
  }

  private normalizeServiceType(
    serviceType: string,
    eventType?: string | null
  ): string {
    return (
      resolveFloralServiceDatabaseValue(
        serviceType,
        normalizeFloralServiceEventType(eventType)
      ) ?? serviceType.trim()
    );
  }

  async deleteLead(leadId: string): Promise<void> {
    const { error } = await this.supabaseService
      .getClient()
      .from('leads')
      .delete()
      .eq('lead_id', leadId);

    if (error) {
      console.error('[LeadRepositoryService] deleteLead error:', error);
      throw error;
    }
  }
}
