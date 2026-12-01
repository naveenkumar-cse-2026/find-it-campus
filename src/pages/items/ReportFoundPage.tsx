import { useEffect, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  Calendar,
  FileText,
  ImagePlus,
  Lock,
  MapPin,
  Palette,
  Tag,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  createFoundItem,
  fetchCampusLocations,
  fetchCategories,
} from '../../services/itemsService';
import type { CampusLocation, Category } from '../../types/database';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { PageTransition } from '../../components/ui/PageTransition';

interface PhotoPreview {
  file: File;
  url: string;
}

const MAX_PHOTOS = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function ReportFoundPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [itemName, setItemName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [itemColor, setItemColor] = useState('');
  const [foundDate, setFoundDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [locationId, setLocationId] = useState('');
  const [storageLocation, setStorageLocation] = useState('');
  const [finderDetails, setFinderDetails] = useState('');
  const [hiddenIdentifyingDetails, setHiddenIdentifyingDetails] = useState('');
  const [photos, setPhotos] = useState<PhotoPreview[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadMetadata = async () => {
      setMetaLoading(true);
      setMetaError(null);
      try {
        const [cats, locs] = await Promise.all([
          fetchCategories(),
          fetchCampusLocations(),
        ]);
        if (!active) return;
        setCategories(cats);
        setLocations(locs);
      } catch (err) {
        if (!active) return;
        setMetaError(
          err instanceof Error ? err.message : 'Failed to load form options.'
        );
      } finally {
        if (active) setMetaLoading(false);
      }
    };

    void loadMetadata();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [photos]);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    setErrorMsg(null);
    const incoming = Array.from(fileList);
    const valid: PhotoPreview[] = [];

    for (const file of incoming) {
      if (!file.type.startsWith('image/')) {
        setErrorMsg('Only image files (JPEG, PNG, WebP, GIF) are allowed.');
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        setErrorMsg(`${file.name} exceeds the 5MB file size limit.`);
        continue;
      }
      if (photos.length + valid.length >= MAX_PHOTOS) {
        setErrorMsg(`You can upload up to ${MAX_PHOTOS} photographs.`);
        break;
      }
      valid.push({ file, url: URL.createObjectURL(file) });
    }

    if (valid.length > 0) {
      setPhotos((prev) => [...prev, ...valid]);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const validate = (): string | null => {
    if (itemName.trim().length < 2) {
      return 'Please enter the found item name (at least 2 characters).';
    }
    if (!categoryId) {
      return 'Please select an item category.';
    }
    if (!foundDate) {
      return 'Please select the date the item was found.';
    }
    if (!locationId) {
      return 'Please select the campus location where the item was found.';
    }
    if (description.trim().length < 10) {
      return 'Please provide a brief public description (at least 10 characters).';
    }
    return null;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      setErrorMsg('You must be signed in to report a found item.');
      return;
    }

    const validationError = validate();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createFoundItem({
        userId: user.id,
        itemName: itemName.trim(),
        categoryId,
        description: description.trim(),
        itemColor: itemColor.trim() || undefined,
        foundDate,
        locationId,
        storageLocation: storageLocation.trim() || undefined,
        finderDetails: finderDetails.trim() || undefined,
        hiddenIdentifyingDetails: hiddenIdentifyingDetails.trim() || undefined,
        photos: photos.map((p) => p.file),
      });

      toast.success(
        `Found item logged! Reference code: ${created.report_code}`,
        { title: 'Found Report Submitted' }
      );
      const target =
        profile?.role === 'staff' || profile?.role === 'admin'
          ? '/staff'
          : '/student';
      navigate(target);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to submit found item report.';
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const backPath =
    profile?.role === 'staff' || profile?.role === 'admin' ? '/staff' : '/student';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#061020]">
      <Navbar />
      <main className="campus-grid-bg flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <PageTransition className="mx-auto max-w-3xl">
          <div className="mb-6">
            <Link
              to={backPath}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-[#0A192F] dark:text-slate-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Dashboard
            </Link>
            <h1 className="font-display mt-2 text-2xl font-bold text-[#0A192F] sm:text-3xl dark:text-white">
              Report a Found Item
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Log an item you found on campus so its rightful owner can verify and claim it.
            </p>
          </div>

          {metaError && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{metaError}</span>
            </div>
          )}

          <Card padding="lg" className="shadow-md">
            {errorMsg && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="found-item-name"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Item Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Tag className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="found-item-name"
                      type="text"
                      required
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      placeholder="e.g., Black Leather Wallet, Silver AirPods Case"
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="found-category"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="found-category"
                    required
                    disabled={metaLoading}
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 disabled:opacity-60 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                  >
                    <option value="">
                      {metaLoading ? 'Loading categories...' : 'Select a category'}
                    </option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="found-color"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Item Color
                  </label>
                  <div className="relative">
                    <Palette className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="found-color"
                      type="text"
                      value={itemColor}
                      onChange={(e) => setItemColor(e.target.value)}
                      placeholder="e.g., Black, Silver"
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="found-date"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Found Date <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="found-date"
                      type="date"
                      required
                      max={new Date().toISOString().split('T')[0]}
                      value={foundDate}
                      onChange={(e) => setFoundDate(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm text-slate-900 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="found-location"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Found Campus Location <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                      id="found-location"
                      required
                      disabled={metaLoading}
                      value={locationId}
                      onChange={(e) => setLocationId(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm text-slate-900 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 disabled:opacity-60 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    >
                      <option value="">
                        {metaLoading ? 'Loading locations...' : 'Select a location'}
                      </option>
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name}
                          {loc.building_code ? ` (${loc.building_code})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="found-storage"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Current Storage Location
                  </label>
                  <div className="relative">
                    <Archive className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="found-storage"
                      type="text"
                      value={storageLocation}
                      onChange={(e) => setStorageLocation(e.target.value)}
                      placeholder="e.g., Security Desk / Central Library Desk"
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="found-finder"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Finder Details
                  </label>
                  <div className="relative">
                    <UserCheck className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="found-finder"
                      type="text"
                      value={finderDetails}
                      onChange={(e) => setFinderDetails(e.target.value)}
                      placeholder="Name or desk contact (optional)"
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="found-description"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Public Description <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <FileText className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-slate-400" />
                  <textarea
                    id="found-description"
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="General description visible in the public found gallery (avoid revealing secret verification details here)..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200/90 bg-amber-50/70 p-4 dark:border-amber-500/30 dark:bg-amber-950/25">
                <div className="mb-2 flex items-center gap-2">
                  <Lock className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  <label
                    htmlFor="found-hidden-details"
                    className="text-sm font-semibold text-amber-900 dark:text-amber-200"
                  >
                    Hidden Identifying Details (Private — Claim Verification Only)
                  </label>
                </div>
                <p className="mb-2.5 text-xs text-amber-800 dark:text-amber-300/90">
                  These details are never shown publicly. Staff use them to verify the true owner during claim review.
                </p>
                <textarea
                  id="found-hidden-details"
                  rows={2}
                  value={hiddenIdentifyingDetails}
                  onChange={(e) => setHiddenIdentifyingDetails(e.target.value)}
                  placeholder="e.g., Contents inside wallet, engraved initials, serial number, wallpaper..."
                  className="w-full rounded-xl border border-amber-300/80 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-amber-500/40 dark:bg-[#0A192F] dark:text-white"
                />
              </div>

              {/* Photo Upload */}
              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Item Photographs (Up to {MAX_PHOTOS})
                </span>
                <label
                  htmlFor="found-photos"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-7 text-center transition-colors ${
                    isDragging
                      ? 'border-[#3B82F6] bg-[#DBEAFE]/40 dark:bg-[#1E3A5F]/40'
                      : 'border-slate-300 bg-slate-50/70 hover:border-[#3B82F6]/60 dark:border-[#1E3A5F] dark:bg-[#0A192F]/50'
                  }`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DBEAFE] text-[#3B82F6] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                    {isDragging ? (
                      <Upload className="h-5 w-5" />
                    ) : (
                      <ImagePlus className="h-5 w-5" />
                    )}
                  </div>
                  <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                    Drag &amp; drop photos here, or{' '}
                    <span className="text-[#3B82F6] dark:text-[#60A5FA]">
                      browse files
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    JPEG, PNG, WebP, or GIF up to 5MB each
                  </p>
                  <input
                    id="found-photos"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>

                {photos.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {photos.map((photo, index) => (
                      <div
                        key={photo.url}
                        className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[#1E3A5F] dark:bg-[#0A192F]"
                      >
                        <img
                          src={photo.url}
                          alt={`Found item preview ${index + 1}`}
                          className="h-24 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(index)}
                          aria-label={`Remove photo ${index + 1}`}
                          className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white transition hover:bg-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end dark:border-[#1E3A5F]">
                <Link
                  to={backPath}
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-slate-200 dark:hover:bg-[#1E3A5F]"
                >
                  Cancel
                </Link>
                <Button
                  type="submit"
                  size="lg"
                  loading={submitting}
                  disabled={metaLoading}
                >
                  Submit Found Item Report
                </Button>
              </div>
            </form>
          </Card>
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}

export default ReportFoundPage;
