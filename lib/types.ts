export type FileStatus = "queued" | "processing" | "done" | "partial" | "error";
export type PageStatus = "pending" | "processing" | "done" | "error";

export interface FileRow {
  id: string;
  original_name: string;
  page_count: number;
  status: FileStatus;
  total_voters: number;
  pages_done: number;
  pages_error: number;
  model: string;
  error: string | null;
  created_at: number;
  updated_at: number;
}

export interface Voter {
  serial_no: string;
  voter_id: string;
  name_hi: string;
  name_en: string;
  relation_type: string;
  relative_name_hi: string;
  relative_name_en: string;
  house_no: string;
  age: string;
  gender: string;
  page?: number;
  religion?: string;
  religion_conf?: string;
}

export const VOTER_COLUMNS = [
  "page",
  "serial_no",
  "voter_id",
  "name_hi",
  "name_en",
  "relation_type",
  "relative_name_hi",
  "relative_name_en",
  "house_no",
  "age",
  "gender",
  "religion",
] as const;
