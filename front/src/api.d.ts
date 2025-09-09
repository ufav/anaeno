// Описание типов данных для ответов API
export interface UserResponse {
  id: string;
  username: string;
  email: string;
  role: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  created_by_user_id: string;
}
