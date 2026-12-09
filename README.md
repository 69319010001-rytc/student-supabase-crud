# Student Management App (Supabase CRUD)

Web application for managing student records (`public.student`) built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Supabase**.

## Features
- **Supabase Authentication**: Email/password login and sign-up required before accessing student records (protected by RLS policies).
- **Student CRUD**: Create, read, search, update, and delete student records (`sid`, `sname`, `phone`, `image`).
- **Supabase Storage**: Client-side image resize/compression (<= 800 KB JPEG) uploaded to the `student-images` Storage bucket.
- **Printable Student ID Card**: Landscape Blue & White student ID card preview and print support (`วิทยาลัยเทคนิคระยอง`).

## Setup
1. Copy `.env.example` to `.env.local` and fill in your Supabase URL and Publishable Key:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
   ```
2. Install dependencies and run the dev server:
   ```bash
   npm install
   npm run dev
   ```
