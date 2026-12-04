/**
 * Script to integrate ID upload fields into the application form
 * Run with: node integrate-id-fields.js
 */

const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src/routes/apply/$supermarket/index.tsx');

// Read the file
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add imports
const importsToAdd = `import { IDUpload } from "@/components/IDUpload";
import { uploadIDPhoto, checkDuplicateID, saveApplication } from "@/lib/idStorage";
`;

// Add after the existing imports (after the last import line)
const lastImportIndex = content.lastIndexOf('import ');
const endOfLastImport = content.indexOf(';', lastImportIndex) + 1;
content = content.slice(0, endOfLastImport) + '\n' + importsToAdd + content.slice(endOfLastImport);

// 2. Add state variables (after const [processingStage...)
const stateToAdd = `  const [idNumber, setIdNumber] = useState("");
  const [idFrontFile, setIdFrontFile] = useState<File | null>(null);
  const [idBackFile, setIdBackFile] = useState<File | null>(null);
  const [checkingDuplicate, setCheckingDuplicate] = useState(false);
`;

const processingStageIndex = content.indexOf('const [processingStage');
const endOfProcessingStage = content.indexOf(';', processingStageIndex) + 1;
content = content.slice(0, endOfProcessingStage) + '\n' + stateToAdd + content.slice(endOfProcessingStage);

// 3. Update canProceed function
const oldCanProceed = `case 1: return !!(fullName && phone && whatsappNumber && location && startTime && willingToTrain && (!email.trim() || emailValidation.valid));`;
const newCanProceed = `case 1: return !!(fullName && phone && whatsappNumber && location && startTime && willingToTrain && idNumber && idNumber.length >= 6 && idFrontFile && idBackFile && (!email.trim() || emailValidation.valid));`;
content = content.replace(oldCanProceed, newCanProceed);

// 4. Add ID fields UI - find the willingToTrain field and add after it
const willingToTrainEnd = content.indexOf('</select>\n                </div>\n              </div>');
if (willingToTrainEnd > 0) {
  const idFieldsHTML = `</select>
                </div>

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
                      boxShadow: idNumber ? \`0 0 0 3px \${brand.color}10\` : "none",
                    }}
                    onBlur={async () => {
                      if (idNumber && idNumber.length >= 6) {
                        setCheckingDuplicate(true);
                        try {
                          const isDuplicate = await checkDuplicateID(idNumber);
                          if (isDuplicate) {
                            toast.error("This ID number has already been used. Please contact support.");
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
              </div>`;
  
  content = content.replace(
    '</select>\n                </div>\n              </div>',
    idFieldsHTML
  );
}

// 5. Update nextStep function to add upload logic
const step1Check = `if (step === 1) {
    trackTikTokIdentify`;

const uploadLogic = `if (step === 1) {
    // Upload IDs and save to Supabase
    try {
      toast.loading("Uploading ID photos...");

      // Check duplicate one more time
      const isDuplicate = await checkDuplicateID(idNumber);
      if (isDuplicate) {
        toast.dismiss();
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
    } catch (error) {
      toast.dismiss();
      toast.error(error instanceof Error ? error.message : "Failed to upload IDs. Please try again.");
      return; // Don't proceed if upload fails
    }

    trackTikTokIdentify`;

content = content.replace(step1Check, uploadLogic);

// Write back
fs.writeFileSync(filePath, content, 'utf8');

console.log('✅ Successfully integrated ID upload fields!');
console.log('📝 Updated file:', filePath);
console.log('');
console.log('Next steps:');
console.log('1. Run: npm run dev');
console.log('2. Test the application form');
console.log('3. Run Supabase migration (see SETUP-INSTRUCTIONS.md)');
console.log('4. Push to GitHub');
