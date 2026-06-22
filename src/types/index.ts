// ─────────────────────────────────────────────────────────────
// Database entity types (mirrors Supabase schema)
// ─────────────────────────────────────────────────────────────

export type UserRole = 'student' | 'contributor' | 'admin'
export type ResourceCategory = 'notes' | 'textbook' | 'past_paper' | 'summary'
export type FileType = 'pdf' | 'epub'

export interface Profile {
  id: string
  username: string | null
  full_name: string | null
  avatar_url: string | null
  role: UserRole
  bio: string | null
  university: string | null
  created_at: string
  updated_at: string
}

export interface Resource {
  id: string
  title: string
  description: string | null
  file_path: string
  file_size: number | null
  file_type: FileType | null
  cover_url: string | null
  category: ResourceCategory
  subject: string | null
  course_code: string | null
  department: string | null
  university: string | null
  tags: string[]
  download_count: number
  view_count: number
  uploader_id: string
  is_approved: boolean
  created_at: string
  updated_at: string
  // Joined fields
  profiles?: Profile
  resource_ratings?: ResourceRating
}

export interface ResourceRating {
  resource_id: string
  avg_score: number
  rating_count: number
}

export interface Rating {
  id: string
  resource_id: string
  user_id: string
  score: number
  review: string | null
  created_at: string
  updated_at: string
  profiles?: Profile
}

export interface DownloadLog {
  id: string
  resource_id: string
  user_id: string | null
  downloaded_at: string
}

export interface Bookmark {
  id: string
  user_id: string
  resource_id: string
  created_at: string
  resources?: Resource
}

// ─────────────────────────────────────────────────────────────
// Form / UI types
// ─────────────────────────────────────────────────────────────

export interface UploadFormData {
  title: string
  description: string
  category: ResourceCategory
  subject: string
  course_code: string
  department: string
  university: string
  tags: string
}

export interface SearchFilters {
  query: string
  category: ResourceCategory | 'all'
  department: string
  university: string
  course_code: string
}

// ─────────────────────────────────────────────────────────────
// Supabase Database generic type (for typed client)
// ─────────────────────────────────────────────────────────────

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Omit<Profile, 'created_at' | 'updated_at'>
        Update: Partial<Omit<Profile, 'id' | 'created_at'>>
      }
      resources: {
        Row: Resource
        Insert: Omit<Resource, 'id' | 'created_at' | 'updated_at' | 'download_count' | 'view_count' | 'profiles' | 'resource_ratings'>
        Update: Partial<Omit<Resource, 'id' | 'created_at' | 'uploader_id'>>
      }
      ratings: {
        Row: Rating
        Insert: Omit<Rating, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Pick<Rating, 'score' | 'review'>>
      }
      bookmarks: {
        Row: Bookmark
        Insert: Omit<Bookmark, 'id' | 'created_at'>
        Update: never
      }
      download_logs: {
        Row: DownloadLog
        Insert: Omit<DownloadLog, 'id' | 'downloaded_at'>
        Update: never
      }
    }
    Views: {
      resource_ratings: {
        Row: ResourceRating
      }
    }
    Functions: {}
    Enums: {}
  }
}
