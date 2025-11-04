export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Event {
  id: number;
  title: string;
  start_time: string;
  end_time: string;
  status: 'BUSY' | 'SWAPPABLE' | 'SWAP_PENDING';
  user_id: number;
  owner_name?: string;
  owner_email?: string;
}

export interface SwapRequest {
  id: number;
  requester_id: number;
  receiver_id: number;
  requester_slot_id: number;
  receiver_slot_id: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  created_at: string;
  requester_slot_title: string;
  requester_start: string;
  requester_end: string;
  receiver_slot_title: string;
  receiver_start: string;
  receiver_end: string;
  requester_name?: string;
  receiver_name?: string;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
}