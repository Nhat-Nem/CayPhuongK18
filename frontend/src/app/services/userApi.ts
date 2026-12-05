import { apiRequest } from "./api"

/** User fields returned by GET /api/v1/user/staff-directory. */
export type StaffDirectoryUser = {
  id: string | number
  username?: string | null
  full_name?: string | null
  role?: "ADMIN" | "STAFF" | string
  is_activate?: boolean
}

/** Loads the backend's role-appropriate staff directory. */
export async function getStaffDirectory() {
  return apiRequest<StaffDirectoryUser[]>("/api/v1/user/staff-directory")
}
