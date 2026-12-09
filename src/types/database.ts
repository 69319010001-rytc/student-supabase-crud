export type Student = {
  sid: number;
  sname: string | null;
  phone: string | null;
  image: string | null;
  created_at: string;
};

export type StudentInsert = {
  sid: number;
  sname?: string | null;
  phone?: string | null;
  image?: string | null;
  created_at?: string;
};

export type StudentUpdate = {
  sid?: number;
  sname?: string | null;
  phone?: string | null;
  image?: string | null;
  created_at?: string;
};

export type StudentFormValues = {
  sid: number;
  sname: string;
  phone: string;
  imageFile: Blob | null;
  removeImage: boolean;
};

export type Database = {
  public: {
    Tables: {
      student: {
        Row: Student;
        Insert: StudentInsert;
        Update: StudentUpdate;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
