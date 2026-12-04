# Application Form Integration Guide

## Add ID Upload Fields to Application Form

Follow these steps to integrate ID number and photo uploads into `src/routes/apply/$supermarket/index.tsx`

### Step 1: Add Imports (Top of File)

```typescript
import { IDUpload } from "@/components/IDUpload";
import { uploadIDPhoto, checkDuplicateID, saveApplication } from "@/lib/idStorage";
import { supabase } from "@/lib/supabase";
```

### Step 2: Add State Variables (After existing useState declarations, around line 100)

```typescript
const [idNumber, setIdNumber] = useState("");
const [idFrontFile, setIdFrontFile] = useState<File | null>(null);
const [idBackFile, setIdBackFile] = useState<File | null>(null);
const [checkingDuplicate, setCheckingDuplicate] = useState(false);
```

### Step 3: Update canProceed Function (Around line 230)

Add ID validation to step 1:

```typescript
const canProceed = () => {
  switch (step) {
    case 0: return !!selectedPosition;
    case 1: return !!(
      fullName &&
      phone &&
      whatsappNumber &&
      location &&
      startTime &&
      willingToTrain &&
      idNumber &&
      idNumber.length >= 6 &&
      idFrontFile &&
      idBackFile &&
      (!email.trim() || emailValidation.valid)
    );
    case 2: return !!(workType && interviewMode && employmentType && salary && education && experience);
    // ... rest of cases
  }
};
```

### Step 4: Add ID Upload UI (In Step 1 section, after existing fields around line 550)

Find this section in the STEP 1 JSX:
```typescript
{/* STEP 1: Personal Info */}
{step === 1 && (
  <motion.div key="s1" {...pageVariants} transition={{ duration: 0.4 }}>
    // ... existing fields ...
    <div className="space-y-5 bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
```

Add these new fields AFTER the "Willing to undergo training?" field and BEFORE the closing `</div>`:

```typescript
                {/* ID Number Field */}
                <div>
                  <label className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-1.5 block">
                    <User className="h-4 w-4" style={{ color: brand.color }} />
                    ID Number <span style={{ color: brand.color }}>*</span>
                  </label>
                  <input
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    placeholder="Enter your National ID number"
                    type="text"
                    className="w-full rounded-xl border-2 bg-white px-4 py-3.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none transition-all"
                    style={{
                      borderColor: idNumber ? brand.color : "#E5E7EB",
                      boxShadow: idNumber ? `0 0 0 3px ${brand.color}10` : "none",
                    }}
                    onBlur={async () => {
                      if (idNumber && idNumber.length >= 6) {
                        setCheckingDuplicate(true);
                        try {
                          const isDuplicate = await checkDuplicateID(idNumber);
                          if (isDuplicate) {
                            toast.error("This ID number has already been used. Please contact support if this is an error.");
                            setIdNumber("");
                          }
                        } catch (error) {
                          console.error("Duplicate check failed:", error);
                        } finally {
                          setCheckingDuplicate(false);
                        }
                      }
                    }}
                  />
                  {checkingDuplicate && (
                    <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Checking ID number...
                    </p>
                  )}
                </div>

                {/* ID Front Upload */}
                <IDUpload
                  label="ID Card Front Photo"
                  file={idFrontFile}
                  onFileSelect={setIdFrontFile}
                  brandColor={brand.color}
                />

                {/* ID Back Upload */}
                <IDUpload
                  label="ID Card Back Photo"
                  file={idBackFile}
                  onFileSelect={setIdBackFile}
                  brandColor={brand.color}
                />

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <p className="text-sm text-blue-900">
                    <strong>📸 Photo Requirements:</strong>
                    <br />
                    • Clear and readable ID photos required
                    <br />
                    • Upload both front and back sides
                    <br />
                    • Ensure all text is visible
                    <br />
                    • No duplicates allowed
                  </p>
                </div>
```

### Step 5: Add Upload Logic Before Payment (Around line 240 in nextStep function)

Modify the `nextStep` function to upload IDs before moving to step 2:

```typescript
const nextStep = async () => {
  if (!canProceed()) return;

  if (step === 0 && selectedPosition) {
    trackTikTokAddToCart({
      contentId: `${supermarket}_${selectedPosition}`,
      contentName: `${brand.name} ${selectedPosition} application`,
      value: brand.processingFee,
      currency: "KES",
    });
  }

  if (step === 1) {
    // Upload IDs and save to Supabase
    try {
      toast.loading("Uploading ID photos...");

      // Check duplicate one more time
      const isDuplicate = await checkDuplicateID(idNumber);
      if (isDuplicate) {
        toast.error("This ID number has already been used");
        return;
      }

      // Upload both photos
      const frontUrl = await uploadIDPhoto(idFrontFile!, idNumber, "front");
      const backUrl = await uploadIDPhoto(idBackFile!, idNumber, "back");

      // Save application to database
      await saveApplication({
        idNumber,
        fullName,
        phone,
        email: email || undefined,
        supermarket: brand.name,
        position: selectedPosition,
        idFrontUrl: frontUrl,
        idBackUrl: backUrl,
      });

      toast.dismiss();
      toast.success("ID photos uploaded successfully!");

      trackTikTokIdentify({ email: email || undefined, phone: phone || undefined });
      trackTikTokCompleteRegistration({
        contentId: `${supermarket}_application`,
        contentName: `${brand.name} job application`,
        value: brand.processingFee,
        currency: "KES",
      });
    } catch (error) {
      toast.dismiss();
      toast.error(error instanceof Error ? error.message : "Failed to upload IDs. Please try again.");
      return; // Don't proceed if upload fails
    }
  }

  if (step === 6) {
    if (paymentStatus === "completed") { goToConfirmation(); return; }
    await handlePayment();
    return;
  }

  setStep((s) => s + 1);
  setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
};
```

### Step 6: Update Progress Labels (Optional)

Change step labels to reflect ID upload:

```typescript
const stepLabels = ["Select Position", "Personal Info & ID", "Your Preferences", "Review & Submit"];
```

## Testing Checklist

1. ✅ ID number field appears in Step 1
2. ✅ Front and back ID upload buttons appear
3. ✅ Can select image files
4. ✅ Preview shows after upload
5. ✅ Cannot proceed without all fields filled
6. ✅ Duplicate ID number is rejected
7. ✅ Photos upload to Supabase
8. ✅ Application saved to database
9. ✅ Admin dashboard shows the application
10. ✅ Can view/download IDs from admin portal

## Common Issues

**"Cannot find module '@/components/IDUpload'"**
- Make sure you created `src/components/IDUpload.tsx`

**"uploadIDPhoto is not a function"**
- Verify `src/lib/idStorage.ts` exists and exports are correct

**Upload fails silently**
- Check Supabase SQL migration ran successfully
- Verify storage bucket `applicant-ids` exists and has public access
- Check browser console for errors

**Photos don't appear in admin dashboard**
- Ensure URLs are being saved correctly
- Check Supabase storage bucket is public
- Verify `getPublicUrl` is working

## Next Steps

After integration:
1. Test the full flow locally
2. Push to GitHub
3. Vercel will auto-deploy
4. Test on live site
5. Access admin dashboard via star icon
