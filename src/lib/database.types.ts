
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activities": {
                  Row: {
                    "approved_count": number,"beginner_friendly": boolean,"capacity": number,"category": Database["public"]['Enums']["activity_category"],"club_id": string | null,"cover_path": string | null,"created_at": string,"description": string,"ends_at": string,"hidden_reason": string | null,"id": string,"is_demo": boolean,"is_hidden": boolean,"languages": (string)[],"location": string,"organizer_id": string,"requires_university_approval": boolean,"starts_at": string,"status": Database["public"]['Enums']["activity_status"],"title": string,"university_approval": Database["public"]['Enums']["university_approval"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_count"?: number,"beginner_friendly"?: boolean,"capacity": number,"category": Database["public"]['Enums']["activity_category"],"club_id"?: string | null,"cover_path"?: string | null,"created_at"?: string,"description": string,"ends_at": string,"hidden_reason"?: string | null,"id"?: string,"is_demo"?: boolean,"is_hidden"?: boolean,"languages": (string)[],"location": string,"organizer_id": string,"requires_university_approval"?: boolean,"starts_at": string,"status"?: Database["public"]['Enums']["activity_status"],"title": string,"university_approval"?: Database["public"]['Enums']["university_approval"],"updated_at"?: string
                  }
                  Update: {
                    "approved_count"?: number,"beginner_friendly"?: boolean,"capacity"?: number,"category"?: Database["public"]['Enums']["activity_category"],"club_id"?: string | null,"cover_path"?: string | null,"created_at"?: string,"description"?: string,"ends_at"?: string,"hidden_reason"?: string | null,"id"?: string,"is_demo"?: boolean,"is_hidden"?: boolean,"languages"?: (string)[],"location"?: string,"organizer_id"?: string,"requires_university_approval"?: boolean,"starts_at"?: string,"status"?: Database["public"]['Enums']["activity_status"],"title"?: string,"university_approval"?: Database["public"]['Enums']["university_approval"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activities_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activities_organizer_id_fkey"
      columns: ["organizer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"activity_join_requests": {
                  Row: {
                    "activity_id": string,"created_at": string,"decided_at": string | null,"decided_by": string | null,"id": string,"looking_for_buddy": boolean,"message": string | null,"status": Database["public"]['Enums']["join_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": string,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"id"?: string,"looking_for_buddy"?: boolean,"message"?: string | null,"status"?: Database["public"]['Enums']["join_status"],"user_id": string
                  }
                  Update: {
                    "activity_id"?: string,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"id"?: string,"looking_for_buddy"?: boolean,"message"?: string | null,"status"?: Database["public"]['Enums']["join_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_join_requests_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_join_requests_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_join_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id": string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"buddy_matches": {
                  Row: {
                    "activity_id": string | null,"created_at": string,"user_a": string,"user_b": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id"?: string | null,"created_at"?: string,"user_a": string,"user_b": string
                  }
                  Update: {
                    "activity_id"?: string | null,"created_at"?: string,"user_a"?: string,"user_b"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "buddy_matches_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "buddy_matches_user_a_fkey"
      columns: ["user_a"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "buddy_matches_user_b_fkey"
      columns: ["user_b"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"buddy_requests": {
                  Row: {
                    "activity_id": string | null,"created_at": string,"from_user": string,"id": string,"message": string | null,"responded_at": string | null,"status": Database["public"]['Enums']["buddy_status"],"to_user": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id"?: string | null,"created_at"?: string,"from_user": string,"id"?: string,"message"?: string | null,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["buddy_status"],"to_user": string
                  }
                  Update: {
                    "activity_id"?: string | null,"created_at"?: string,"from_user"?: string,"id"?: string,"message"?: string | null,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["buddy_status"],"to_user"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "buddy_requests_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "buddy_requests_from_user_fkey"
      columns: ["from_user"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "buddy_requests_to_user_fkey"
      columns: ["to_user"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"chat_groups": {
                  Row: {
                    "activity_id": string,"created_at": string,"id": string,"moderated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": string,"created_at"?: string,"id"?: string,"moderated_at"?: string | null
                  }
                  Update: {
                    "activity_id"?: string,"created_at"?: string,"id"?: string,"moderated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_groups_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: true
      referencedRelation: "activities"
      referencedColumns: ["id"]
    }
                  ]
                },"chat_members": {
                  Row: {
                    "group_id": string,"joined_at": string,"last_read_at": string | null,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "group_id": string,"joined_at"?: string,"last_read_at"?: string | null,"role"?: string,"user_id": string
                  }
                  Update: {
                    "group_id"?: string,"joined_at"?: string,"last_read_at"?: string | null,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_members_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "chat_groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chat_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"clubs": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"is_official": boolean,"name": string,"source_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_official"?: boolean,"name": string,"source_url"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_official"?: boolean,"name"?: string,"source_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"comfort_prefs": {
                  Row: {
                    "availability": (string)[],"beginner_friendly_only": boolean,"categories": (Database["public"]['Enums']["activity_category"])[],"discoverable": boolean,"group_size": Database["public"]['Enums']["group_size_pref"],"languages": (string)[],"mbti": string | null,"pref_changes": number,"pref_window": string,"share_mbti": boolean,"share_zodiac": boolean,"updated_at": string,"user_id": string,"zodiac": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "availability"?: (string)[],"beginner_friendly_only"?: boolean,"categories"?: (Database["public"]['Enums']["activity_category"])[],"discoverable"?: boolean,"group_size"?: Database["public"]['Enums']["group_size_pref"],"languages"?: (string)[],"mbti"?: string | null,"pref_changes"?: number,"pref_window"?: string,"share_mbti"?: boolean,"share_zodiac"?: boolean,"updated_at"?: string,"user_id": string,"zodiac"?: string | null
                  }
                  Update: {
                    "availability"?: (string)[],"beginner_friendly_only"?: boolean,"categories"?: (Database["public"]['Enums']["activity_category"])[],"discoverable"?: boolean,"group_size"?: Database["public"]['Enums']["group_size_pref"],"languages"?: (string)[],"mbti"?: string | null,"pref_changes"?: number,"pref_window"?: string,"share_mbti"?: boolean,"share_zodiac"?: boolean,"updated_at"?: string,"user_id"?: string,"zodiac"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "comfort_prefs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"message_attachments": {
                  Row: {
                    "created_at": string,"file_name": string,"group_id": string,"id": string,"message_id": number,"mime_type": string,"size_bytes": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"file_name": string,"group_id": string,"id"?: string,"message_id": number,"mime_type": string,"size_bytes": number,"storage_path": string
                  }
                  Update: {
                    "created_at"?: string,"file_name"?: string,"group_id"?: string,"id"?: string,"message_id"?: number,"mime_type"?: string,"size_bytes"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_attachments_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "chat_groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_attachments_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"created_at": string,"group_id": string,"has_attachment": boolean,"id": number,"is_hidden": boolean,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"created_at"?: string,"group_id": string,"has_attachment"?: boolean,"id"?: never,"is_hidden"?: boolean,"sender_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"group_id"?: string,"has_attachment"?: boolean,"id"?: never,"is_hidden"?: boolean,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "chat_groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_audit": {
                  Row: {
                    "action": string,"created_at": string,"id": number,"moderator_id": string,"note": string | null,"target_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"id"?: never,"moderator_id": string,"note"?: string | null,"target_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"id"?: never,"moderator_id"?: string,"note"?: string | null,"target_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_audit_moderator_id_fkey"
      columns: ["moderator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "activity_id": string | null,"actor_id": string | null,"created_at": string,"data": NonNullable<Json>,"id": string,"read_at": string | null,"type": Database["public"]['Enums']["notification_type"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id"?: string | null,"actor_id"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"read_at"?: string | null,"type": Database["public"]['Enums']["notification_type"],"user_id": string
                  }
                  Update: {
                    "activity_id"?: string | null,"actor_id"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"read_at"?: string | null,"type"?: Database["public"]['Enums']["notification_type"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organizers": {
                  Row: {
                    "club_id": string | null,"created_at": string,"title": string | null,"user_id": string,"verification_requested_at": string | null,"verified": boolean,"verified_at": string | null,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "club_id"?: string | null,"created_at"?: string,"title"?: string | null,"user_id": string,"verification_requested_at"?: string | null,"verified"?: boolean,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Update: {
                    "club_id"?: string | null,"created_at"?: string,"title"?: string | null,"user_id"?: string,"verification_requested_at"?: string | null,"verified"?: boolean,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "organizers_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organizers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organizers_verified_by_fkey"
      columns: ["verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"participations": {
                  Row: {
                    "activity_id": string,"joined_at": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": string,"joined_at"?: string,"role"?: string,"user_id": string
                  }
                  Update: {
                    "activity_id"?: string,"joined_at"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "participations_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "participations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"private_identity": {
                  Row: {
                    "student_id": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "student_id"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "student_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "private_identity_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "academic_year": number | null,"avatar_path": string | null,"bio": string | null,"created_at": string,"display_name": string,"faculty": string | null,"id": string,"identity_verified": boolean,"is_demo": boolean,"major": string | null,"member_type": Database["public"]['Enums']["member_type"],"onboarded": boolean,"ui_language": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year"?: number | null,"avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name": string,"faculty"?: string | null,"id": string,"identity_verified"?: boolean,"is_demo"?: boolean,"major"?: string | null,"member_type"?: Database["public"]['Enums']["member_type"],"onboarded"?: boolean,"ui_language"?: string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year"?: number | null,"avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name"?: string,"faculty"?: string | null,"id"?: string,"identity_verified"?: boolean,"is_demo"?: boolean,"major"?: string | null,"member_type"?: Database["public"]['Enums']["member_type"],"onboarded"?: boolean,"ui_language"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"details": string | null,"id": string,"reason": string,"reporter_id": string,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": Database["public"]['Enums']["report_status"],"target_id": string,"target_type": Database["public"]['Enums']["report_target"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: string | null,"id"?: string,"reason": string,"reporter_id": string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["report_status"],"target_id": string,"target_type": Database["public"]['Enums']["report_target"]
                  }
                  Update: {
                    "created_at"?: string,"details"?: string | null,"id"?: string,"reason"?: string,"reporter_id"?: string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["report_status"],"target_id"?: string,"target_type"?: Database["public"]['Enums']["report_target"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_roles": {
                  Row: {
                    "created_at": string,"granted_by": string | null,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted_by"?: string | null,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted_by"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_roles_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "_notify":
{ Args: { "p_activity": string,"p_actor": string,"p_data"?: Json,"p_type": Database["public"]['Enums']["notification_type"],"p_user": string }; Returns: undefined
                           },
"_people_cards":
{ Args: { "p_ids": (string)[] }; Returns: {
              "academic_year": number,"avatar_path": string,"bio": string,"display_name": string,"faculty": string,"id": string,"identity_verified": boolean,"is_demo": boolean,"major": string,"mbti": string,"member_type": Database["public"]['Enums']["member_type"],"rank_key": number,"same_faculty": boolean,"same_group_size": boolean,"score": number,"shared_activities": number,"shared_availability": (string)[],"shared_categories": (Database["public"]['Enums']["activity_category"])[],"shared_languages": (string)[],"zodiac": string
            }[]
                           },
"_remove_member":
{ Args: { "p_activity": string,"p_new_status": Database["public"]['Enums']["join_status"],"p_user": string }; Returns: undefined
                           },
"_require_moderator":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"_require_user":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"_shares_buddy_activity":
{ Args: { "p_activity"?: string,"p_user": string }; Returns: boolean
                           },
"activity_buddies":
{ Args: { "p_activity": string }; Returns: {
              "academic_year": number,"avatar_path": string,"bio": string,"display_name": string,"faculty": string,"id": string,"identity_verified": boolean,"is_demo": boolean,"is_going": boolean,"major": string,"mbti": string,"member_type": Database["public"]['Enums']["member_type"],"same_faculty": boolean,"same_group_size": boolean,"score": number,"shared_activities": number,"shared_availability": (string)[],"shared_categories": (Database["public"]['Enums']["activity_category"])[],"shared_languages": (string)[],"zodiac": string
            }[]
                           },
"can_read_attachment":
{ Args: { "p_path": string }; Returns: boolean
                           },
"can_use_club":
{ Args: { "p_club": string }; Returns: boolean
                           },
"cancel_activity":
{ Args: { "p_activity": string,"p_reason"?: string }; Returns: undefined
                           },
"cancel_buddy_request":
{ Args: { "p_request": string }; Returns: undefined
                           },
"has_role":
{ Args: { "r": Database["public"]['Enums']["app_role"],"uid": string }; Returns: boolean
                           },
"is_activity_member":
{ Args: { "aid": string }; Returns: boolean
                           },
"is_activity_organizer":
{ Args: { "aid": string }; Returns: boolean
                           },
"is_api_caller":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_blocked_between":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"is_chat_member":
{ Args: { "gid": string }; Returns: boolean
                           },
"is_moderator":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"leave_activity":
{ Args: { "p_activity": string }; Returns: undefined
                           },
"mark_chat_read":
{ Args: { "p_group": string }; Returns: undefined
                           },
"mark_notifications_read":
{ Args: { "p_ids"?: (string)[] }; Returns: undefined
                           },
"mod_get_message":
{ Args: { "p_message": number }; Returns: {
              "activity_title": string,"body": string,"created_at": string,"id": number,"is_hidden": boolean,"sender_id": string,"sender_name": string
            }[]
                           },
"mod_hide_message":
{ Args: { "p_hidden"?: boolean,"p_message": number }; Returns: undefined
                           },
"mod_resolve_report":
{ Args: { "p_note"?: string,"p_report": string,"p_status": Database["public"]['Enums']["report_status"] }; Returns: undefined
                           },
"mod_reveal_student_id":
{ Args: { "p_reason": string,"p_user": string }; Returns: string
                           },
"mod_set_activity_hidden":
{ Args: { "p_activity": string,"p_hidden": boolean,"p_reason"?: string }; Returns: undefined
                           },
"mod_set_identity_verified":
{ Args: { "p_user": string,"p_verified": boolean }; Returns: undefined
                           },
"mod_set_organizer_verified":
{ Args: { "p_club"?: string,"p_title"?: string,"p_user": string,"p_verified": boolean }; Returns: undefined
                           },
"mod_set_university_approval":
{ Args: { "p_activity": string,"p_status": Database["public"]['Enums']["university_approval"] }; Returns: undefined
                           },
"my_buddies_going":
{ Args: Record<PropertyKey, never>; Returns: {
              "activity_id": string,"buddy_count": number
            }[]
                           },
"my_chats":
{ Args: Record<PropertyKey, never>; Returns: {
              "activity_id": string,"category": Database["public"]['Enums']["activity_category"],"group_id": string,"last_at": string,"last_body": string,"last_sender": string,"member_count": number,"starts_at": string,"status": Database["public"]['Enums']["activity_status"],"title": string,"unread": number
            }[]
                           },
"people_cards":
{ Args: { "p_ids": (string)[] }; Returns: {
              "academic_year": number,"avatar_path": string,"bio": string,"display_name": string,"faculty": string,"id": string,"identity_verified": boolean,"is_demo": boolean,"major": string,"mbti": string,"member_type": Database["public"]['Enums']["member_type"],"same_faculty": boolean,"same_group_size": boolean,"score": number,"shared_activities": number,"shared_availability": (string)[],"shared_categories": (Database["public"]['Enums']["activity_category"])[],"shared_languages": (string)[],"zodiac": string
            }[]
                           },
"remove_buddy":
{ Args: { "p_other": string }; Returns: undefined
                           },
"remove_participant":
{ Args: { "p_activity": string,"p_user": string }; Returns: undefined
                           },
"request_organizer_verification":
{ Args: { "p_title": string }; Returns: undefined
                           },
"request_to_join":
{ Args: { "p_activity": string,"p_looking_for_buddy"?: boolean,"p_message"?: string }; Returns: {
              "activity_id": string,
"created_at": string,
"decided_at": string | null,
"decided_by": string | null,
"id": string,
"looking_for_buddy": boolean,
"message": string | null,
"status": Database["public"]['Enums']["join_status"],
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "activity_join_requests"
        isOneToOne: true
        isSetofReturn: false
      } },
"respond_buddy_request":
{ Args: { "p_accept": boolean,"p_request": string }; Returns: Json
                           },
"respond_join_request":
{ Args: { "p_approve": boolean,"p_request": string }; Returns: {
              "activity_id": string,
"created_at": string,
"decided_at": string | null,
"decided_by": string | null,
"id": string,
"looking_for_buddy": boolean,
"message": string | null,
"status": Database["public"]['Enums']["join_status"],
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "activity_join_requests"
        isOneToOne: true
        isSetofReturn: false
      } },
"send_attachment":
{ Args: { "p_body"?: string,"p_group": string,"p_mime": string,"p_name": string,"p_path": string,"p_size": number }; Returns: number
                           },
"send_buddy_request":
{ Args: { "p_activity"?: string,"p_message"?: string,"p_to": string }; Returns: Json
                           },
"suggest_buddies":
{ Args: { "p_limit"?: number }; Returns: {
              "academic_year": number,"avatar_path": string,"bio": string,"display_name": string,"faculty": string,"id": string,"identity_verified": boolean,"is_demo": boolean,"major": string,"mbti": string,"member_type": Database["public"]['Enums']["member_type"],"same_faculty": boolean,"same_group_size": boolean,"score": number,"shared_activities": number,"shared_availability": (string)[],"shared_categories": (Database["public"]['Enums']["activity_category"])[],"shared_languages": (string)[],"zodiac": string
            }[]
                           },
"try_uuid":
{ Args: { "p": string }; Returns: string
                           }
          }
          Enums: {
            "activity_category": "sports"|"gaming"|"music"|"social"|"food"|"education"|"language_exchange"|"creative"|"volunteering"|"campus_life","activity_status": "published"|"cancelled"|"completed","app_role": "moderator"|"admin","buddy_status": "pending"|"accepted"|"declined"|"cancelled","group_size_pref": "small"|"medium"|"large"|"any","join_status": "pending"|"approved"|"rejected"|"withdrawn"|"removed","member_type": "student"|"teacher"|"staff","notification_type": "join_request_submitted"|"join_request_received"|"join_request_approved"|"join_request_rejected"|"buddy_request_received"|"buddy_match"|"activity_updated"|"activity_cancelled"|"participant_removed"|"organizer_verified"|"university_approval_changed","report_status": "open"|"resolved"|"dismissed","report_target": "user"|"activity"|"message","university_approval": "not_required"|"pending"|"approved"|"rejected"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "activity_category": ["sports", "gaming", "music", "social", "food", "education", "language_exchange", "creative", "volunteering", "campus_life"],"activity_status": ["published", "cancelled", "completed"],"app_role": ["moderator", "admin"],"buddy_status": ["pending", "accepted", "declined", "cancelled"],"group_size_pref": ["small", "medium", "large", "any"],"join_status": ["pending", "approved", "rejected", "withdrawn", "removed"],"member_type": ["student", "teacher", "staff"],"notification_type": ["join_request_submitted", "join_request_received", "join_request_approved", "join_request_rejected", "buddy_request_received", "buddy_match", "activity_updated", "activity_cancelled", "participant_removed", "organizer_verified", "university_approval_changed"],"report_status": ["open", "resolved", "dismissed"],"report_target": ["user", "activity", "message"],"university_approval": ["not_required", "pending", "approved", "rejected"]
          }
        }
} as const
