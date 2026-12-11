export type Visibility = "public" | "private";

export type Profile = {
  id: string;
  display_name: string | null;
  bio: string | null;
  is_premium: boolean;
  premium_since: string | null;
  created_at: string;
  updated_at: string;
};

export type Post = {
  id: string;
  author_id: string;
  title: string;
  excerpt: string;
  content: string;
  visibility: Visibility;
  created_at: string;
  updated_at: string;
};

export type PostWithAuthor = Post & {
  author: Pick<Profile, "display_name" | "is_premium"> | null;
};

export type PostSummary = Omit<Post, "content"> & {
  author?: Pick<Profile, "display_name" | "is_premium"> | null;
};

export type Payment = {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
};
