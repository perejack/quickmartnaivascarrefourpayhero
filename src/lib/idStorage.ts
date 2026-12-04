import { supabase } from "./supabase";

export interface ApplicationRecord {
  id: string;
  id_number: string;
  full_name: string;
  phone: string;
  email?: string;
  supermarket: string;
  position: string;
  id_front_url: string;
  id_back_url: string;
  is_used: boolean;
  created_at: string;
}

export async function uploadIDPhoto(file: File, idNumber: string, side: "front" | "back"): Promise<string> {
  const fileExt = file.name.split(".").pop();
  const fileName = `${idNumber}_${side}_${Date.now()}.${fileExt}`;
  const filePath = `id-photos/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from("applicant-ids")
    .upload(filePath, file, { upsert: false });

  if (uploadError) {
    throw new Error(`Failed to upload ${side} ID: ${uploadError.message}`);
  }

  const { data: urlData } = supabase.storage
    .from("applicant-ids")
    .getPublicUrl(filePath);

  return urlData.publicUrl;
}

export async function checkDuplicateID(idNumber: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("applicants")
    .select("id")
    .eq("id_number", idNumber)
    .single();

  if (error && error.code !== "PGRST116") {
    // PGRST116 = no rows returned (not a duplicate)
    throw error;
  }

  return !!data;
}

export async function saveApplication(payload: {
  idNumber: string;
  fullName: string;
  phone: string;
  email?: string;
  supermarket: string;
  position: string;
  idFrontUrl: string;
  idBackUrl: string;
}): Promise<void> {
  const { error } = await supabase.from("applicants").insert({
    id_number: payload.idNumber,
    full_name: payload.fullName,
    phone: payload.phone,
    email: payload.email || null,
    supermarket: payload.supermarket,
    position: payload.position,
    id_front_url: payload.idFrontUrl,
    id_back_url: payload.idBackUrl,
    is_used: false,
  });

  if (error) {
    throw new Error(`Failed to save application: ${error.message}`);
  }
}

export async function getAllApplications(): Promise<ApplicationRecord[]> {
  const { data, error } = await supabase
    .from("applicants")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch applications: ${error.message}`);
  }

  return data || [];
}

export async function markAsUsed(id: string, isUsed: boolean): Promise<void> {
  const { error } = await supabase
    .from("applicants")
    .update({ is_used: isUsed })
    .eq("id", id);

  if (error) {
    throw new Error(`Failed to update application: ${error.message}`);
  }
}
