# ID Upload & Admin Dashboard Setup Instructions

## 🎯 What Was Added

1. **ID Upload Fields** - Mandatory front and back ID photo uploads in the application form
2. **ID Number Field** - Required ID number input
3. **Admin Dashboard** - Stylish portal accessible via star icon (⭐) in footer
4. **Duplicate Prevention** - System checks ID numbers before allowing submission
5. **Supabase Storage** - All IDs and application data stored securely

## 📋 Setup Steps

### Step 1: Run Supabase Migration

1. Go to your Supabase dashboard: https://jugsqzokpyyfwiectxyg.supabase.co
2. Click "SQL Editor" in the left sidebar
3. Click "New Query"
4. Copy the entire contents of `supabase-migration.sql`
5. Paste into the query editor
6. Click "Run" to execute

This creates:
- `applicants` table with all required columns
- `applicant-ids` storage bucket for photos
- Security policies for public access

### Step 2: Deploy to Vercel

The code is ready to push. Just commit and push:

```bash
git add .
git commit -m "Add ID upload and admin dashboard"
git push origin master
```

Vercel will automatically deploy.

### Step 3: Access Admin Dashboard

1. Visit your site (e.g., `yoursite.vercel.app`)
2. Scroll to the footer
3. Click the **golden star icon** (⭐)
4. You'll see all applications with:
   - Applicant details
   - ID numbers
   - View/Download buttons for front and back IDs
   - Mark as Used/Unused buttons

## ✨ Features

### Application Form
- **ID Number** - Required field, checked for duplicates
- **Front ID Photo** - Upload button with preview
- **Back ID Photo** - Upload button with preview
- **Validation** - Cannot proceed without both photos uploaded
- **Clear Photos** - System enforces clear, readable uploads

### Admin Dashboard
- **Stats Overview** - Total, Used, Unused counts
- **Filter Options** - View All, Used only, or Unused only
- **Photo Viewer** - Click "Front" or "Back" to view full-size
- **Download** - Click "↓ Front" or "↓ Back" to download
- **Mark Status** - Toggle between Used/Unused
- **Search** - Filter by name, ID number, or position
- **Modern UI** - Gradient backgrounds, smooth animations

### Security
- Duplicate prevention (ID number uniqueness)
- Photos stored securely in Supabase Storage
- Public URLs for easy access
- No empty records - validation ensures all data present

## 🔧 Supabase Credentials (Already Configured)

```
URL: https://jugsqzokpyyfwiectxyg.supabase.co
Anon Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Service Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

✅ Already hardcoded in `src/lib/supabase.ts`

## 📸 How It Works

### For Applicants:
1. Fill in personal details
2. Enter ID number
3. Upload clear front ID photo
4. Upload clear back ID photo
5. System checks for duplicates
6. If unique, application is saved
7. Photos stored permanently

### For Admin:
1. Click star in footer
2. See all applications
3. View any ID photo (front/back)
4. Download for offline review
5. Mark as "Used" when processed
6. Filter by status

## 🚀 Testing Locally

```bash
npm install
npm run dev
```

Visit `http://localhost:5173` and test the flow.

## ⚠️ Important Notes

1. **Run SQL migration first** - App won't work without the database table
2. **Storage bucket** - Created automatically by migration
3. **Photo formats** - Accepts JPG, PNG, WebP, HEIC
4. **File size** - Max 10MB per photo (Supabase free tier)
5. **Admin access** - No password (add auth if needed)

## 🎨 Customization

### Change Admin Portal Color Scheme
Edit `src/routes/admin-portal.tsx`:
- Line 115: `from-indigo-600 to-purple-600` (header gradient)
- Line 171: `bg-indigo-600` (active filter button)

### Change Star Icon Color
Edit `src/routes/index.tsx`:
- Line 288: `from-amber-400 to-orange-500` (star background)

## 📊 Database Schema

```sql
applicants
├── id (UUID, primary key)
├── id_number (TEXT, unique)
├── full_name (TEXT)
├── phone (TEXT)
├── email (TEXT, nullable)
├── supermarket (TEXT)
├── position (TEXT)
├── id_front_url (TEXT)
├── id_back_url (TEXT)
├── is_used (BOOLEAN, default false)
└── created_at (TIMESTAMPTZ)
```

## 🐛 Troubleshooting

**"Failed to upload ID"**
- Check Supabase SQL migration ran successfully
- Verify storage bucket `applicant-ids` exists
- Check browser console for detailed error

**"This ID number already exists"**
- Duplicate detected - ID number must be unique
- Check admin dashboard for existing entry

**"Empty ID fields in dashboard"**
- Photos failed to upload
- Check Supabase storage bucket permissions
- Verify URL generation in `src/lib/idStorage.ts`

**Star icon not visible**
- Clear browser cache
- Check `src/routes/index.tsx` footer section
- Inspect element to verify HTML rendered

## ✅ Success Checklist

- [ ] SQL migration executed in Supabase
- [ ] Code pushed to GitHub
- [ ] Vercel deployed successfully
- [ ] Star icon visible in footer
- [ ] Admin dashboard loads
- [ ] Can submit test application with IDs
- [ ] IDs visible in admin dashboard
- [ ] Can view/download photos
- [ ] Can mark as used/unused

---

**Need help?** Check the Supabase dashboard logs and browser console for error messages.
